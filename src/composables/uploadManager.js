import { reactive } from 'vue'

/**
 * 컴포넌트 수명주기 밖에서 도는 업로드 매니저. 페이지를 이동해도 업로드는 계속되고,
 * 취소는 사용자가 취소를 눌렀을 때만 일어난다. API·타이머·브라우저 이벤트는 deps로 주입받아 단위 테스트할 수 있다.
 *
 * 작업 상태(status): preparing → uploading → finishing → done
 *   uploading 중 일시 오류: retrying(대기) → 다시 uploading. 재시도 한도를 넘으면 failed. 사용자가 취소하면 canceled.
 */

export const RETRY_LIMIT = 3
const BACKOFF_BASE_MS = 1000
const URL_TTL_MS = 60 * 60 * 1000 // presigned URL 유효 시간(60분)
const EXPIRY_MARGIN_MS = 30 * 1000
const ACTIVE = new Set(['preparing', 'uploading', 'retrying', 'finishing'])

export const isActive = (task) => ACTIVE.has(task.status)

const isAbort = (error) => error?.name === 'AbortError'
// 네트워크 오류·시간 초과·5xx만 다시 시도한다. 4xx(권한·검증)나 세션 만료는 같은 요청을 반복해도 소용없다.
const isRetryable = (error) => Boolean(error?.retryable) || error instanceof TypeError || (typeof error?.status === 'number' && error.status >= 500)

export const PART_CONCURRENCY = 3
const URL_BATCH = 20

const defaultIsReady = () => typeof document === 'undefined' || (!document.hidden && navigator.onLine !== false)

const defaultWaitForResume = () =>
  new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return resolve()
    const ready = defaultIsReady
    if (ready()) return resolve()
    const check = () => {
      if (!ready()) return
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
      resolve()
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
  })

const unloadHandler = (event) => {
  event.preventDefault()
  event.returnValue = ''
}
const defaultGuard = {
  add: () => typeof window !== 'undefined' && window.addEventListener('beforeunload', unloadHandler),
  remove: () => typeof window !== 'undefined' && window.removeEventListener('beforeunload', unloadHandler)
}

/**
 * deps:
 *  - lecture: { create(payload) → {lecture, upload}, complete(id, parts?), remove(id), listParts(id), getPartUrls(id, nums) }
 *  - recording: { requestUpload(sessionId, {contentType, sizeBytes}) → upload, complete(sessionId, parts?), listParts(sessionId), getPartUrls(sessionId, nums) }
 *  - putFile(upload, blob, {onProgress, signal}) → { etag }
 *  - sleep(ms), waitForResume(), isReady(), now(), guard: {add, remove}, autoDismissMs
 * upload.multipart = { uploadId, partSize, partCount }이면 파트로 나눠 올리고(3개 동시), null이면 단일 PUT이다.
 */
export function createUploadManager(deps) {
  const {
    lecture,
    recording,
    putFile,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    waitForResume = defaultWaitForResume,
    isReady = defaultIsReady,
    now = () => Date.now(),
    guard = defaultGuard,
    autoDismissMs = 6000
  } = deps

  const state = reactive({ items: [], tick: 0 })
  const controllers = new Map() // id -> AbortController
  const payloads = new Map() // id -> { blob, ... } 반응형 밖에 둔다(큰 Blob을 프록시로 감싸지 않는다)
  let seq = 0
  let guarded = false

  const syncGuard = () => {
    const any = state.items.some(isActive)
    if (any && !guarded) {
      guard.add()
      guarded = true
    } else if (!any && guarded) {
      guard.remove()
      guarded = false
    }
  }

  const find = (id) => state.items.find((t) => t.id === id)
  const findByKey = (key) => state.items.find((t) => t.key === key)
  const set = (task, patch) => {
    Object.assign(task, patch)
    syncGuard()
  }
  const terminal = (task, patch) => {
    set(task, patch)
    state.tick += 1
    if (task.status === 'done' && autoDismissMs > 0) setTimeout(() => dismiss(task.id), autoDismissMs)
  }

  const dismiss = (id) => {
    const task = find(id)
    if (!task || isActive(task)) return
    state.items.splice(state.items.indexOf(task), 1)
    payloads.delete(id)
    controllers.delete(id)
  }

  // MEDIA005(저장 공간 부족)는 다시 시도해도 소용없다. 녹화는 "영상 없이 계속"으로 안내하고, 강의는 서버 메시지를 그대로 보여 준다.
  const fail = (task, error, fallback) => {
    const noSpace = error?.code === 'MEDIA005'
    const message = noSpace && task.kind === 'recording' ? '저장 공간이 부족해 영상을 올릴 수 없습니다. "영상 없이 계속"으로 진행해 주세요.' : error?.message || fallback
    terminal(task, { status: 'failed', error: message, code: noSpace ? 'MEDIA005' : '' })
  }

  // 한 단계를 한도까지 재시도하며 실행한다. 재시도 전에 탭이 숨겨졌거나 오프라인이면 복귀를 기다린다.
  const withRetry = async (task, signal, step) => {
    let attempt = 0
    for (;;) {
      try {
        return await step(attempt)
      } catch (error) {
        if (isAbort(error) || signal.aborted) throw error
        if (!isRetryable(error) || attempt >= RETRY_LIMIT) throw error
        attempt += 1
        set(task, { status: 'retrying', attempt, error: '' })
        await sleep(BACKOFF_BASE_MS * 2 ** (attempt - 1))
        await waitForResume()
        if (signal.aborted) throw Object.assign(new Error('업로드를 취소했습니다.'), { name: 'AbortError' })
      }
    }
  }

  const putWithProgress = (task, signal, upload, blob) => {
    set(task, { status: 'uploading', progress: 0 })
    return putFile(upload, blob, { onProgress: (ratio) => (task.progress = ratio), signal })
  }

  // ---- 멀티파트: blob.slice로 나눠 3개씩 올린다. 파트 단위로 재시도하고, 오프라인·백그라운드 탭이면 복귀를 기다린다(실패로 치지 않는다).
  // api = { listParts(), getPartUrls(nums) }. data.parts(Map)에 끝난 파트를 쌓아 두어 재시도·수동 재시작 때 남은 파트만 올린다.
  const runMultipart = async (task, signal, data, blob, mp, api) => {
    const { partSize, partCount } = mp
    const sizeOf = (n) => Math.min(partSize, blob.size - (n - 1) * partSize)
    data.parts = data.parts || new Map() // partNumber -> etag
    if (data.resumed) {
      // 재시도·재시작: 서버에 이미 올라간 파트를 확인해 건너뛴다
      const listed = await api.listParts()
      for (const p of listed || []) if (p.size === sizeOf(p.partNumber) && p.etag) data.parts.set(p.partNumber, p.etag)
    }
    data.resumed = true
    const loaded = new Map() // 진행 중 파트의 전송 바이트
    const report = () => {
      let sum = 0
      for (const n of data.parts.keys()) sum += sizeOf(n)
      for (const v of loaded.values()) sum += v
      task.progress = Math.min(1, sum / blob.size)
    }
    report()
    const pending = []
    for (let n = 1; n <= partCount; n += 1) if (!data.parts.has(n)) pending.push(n)

    const urls = new Map() // n -> { url, at }
    const inflight = new Map() // n -> Promise
    const fresh = (n) => urls.has(n) && now() - urls.get(n).at < URL_TTL_MS - EXPIRY_MARGIN_MS
    const ensureUrl = (n) => {
      if (fresh(n)) return Promise.resolve(urls.get(n).url)
      if (!inflight.has(n)) {
        const batch = [n, ...pending.filter((x) => x > n && !fresh(x) && !inflight.has(x))].slice(0, URL_BATCH)
        const request = api.getPartUrls(batch).then((list) => {
          const at = now()
          for (const item of list || []) urls.set(item.partNumber, { url: item.url, at })
        })
        for (const x of batch) inflight.set(x, request)
        request.finally(() => batch.forEach((x) => inflight.delete(x)))
      }
      return inflight.get(n).then(() => {
        if (!urls.has(n)) throw new Error('파트 업로드 주소를 받지 못했습니다.')
        return urls.get(n).url
      })
    }

    const uploadPart = async (n) => {
      const body = blob.slice((n - 1) * partSize, (n - 1) * partSize + sizeOf(n)) // type을 주지 않아 Content-Type이 붙지 않는다
      let attempt = 0
      for (;;) {
        try {
          const url = await ensureUrl(n)
          const res = await putFile({ url, method: 'PUT', headers: {} }, body, {
            onProgress: (ratio) => {
              loaded.set(n, ratio * sizeOf(n))
              report()
            },
            signal
          })
          loaded.delete(n)
          if (!res?.etag) throw Object.assign(new Error('업로드 응답에서 ETag를 읽지 못했습니다. 스토리지 CORS 설정을 확인해 주세요.'), { fatal: true })
          data.parts.set(n, res.etag)
          report()
          return
        } catch (error) {
          loaded.delete(n)
          report()
          if (isAbort(error) || signal.aborted) throw error
          if (error.fatal) throw error
          const expired = error.status === 403
          if (expired) urls.delete(n) // 만료·거절된 URL은 새로 받는다
          if (!expired && !isRetryable(error)) throw error
          if (isReady()) {
            if (attempt >= RETRY_LIMIT) throw error
            attempt += 1
            set(task, { status: 'retrying', attempt, error: '', note: '' })
            await sleep(BACKOFF_BASE_MS * 2 ** (attempt - 1))
          } else {
            // 오프라인·백그라운드: 한도를 소모하지 않고 복귀를 기다린다
            set(task, { status: 'retrying', note: '연결이 돌아오면 이어서 올립니다.' })
          }
          await waitForResume()
          if (signal.aborted) throw Object.assign(new Error('업로드를 취소했습니다.'), { name: 'AbortError' })
          set(task, { status: 'uploading', note: '' })
        }
      }
    }

    set(task, { status: 'uploading' })
    let next = 0
    let failure = null
    const worker = async () => {
      while (!failure && next < pending.length) {
        const n = pending[next]
        next += 1
        try {
          await uploadPart(n)
        } catch (error) {
          failure = failure || error
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(PART_CONCURRENCY, pending.length) }, worker))
    if (failure) throw failure
    return [...data.parts.entries()].sort((a, b) => a[0] - b[0]).map(([partNumber, etag]) => ({ partNumber, etag }))
  }

  // ---- 강의: createLecture → putFile → completeLecture. 새 URL을 받을 API가 없어 같은 URL로만 재시도한다.
  const runLecture = async (task, signal) => {
    const { file, payload } = payloads.get(task.id)
    try {
      if (!task.lectureId) {
        set(task, { status: 'preparing', progress: 0, error: '' })
        const res = await lecture.create(payload)
        const upload = res.upload
        payloads.get(task.id).upload = upload
        payloads.get(task.id).expiresAt = upload.expiresAt ? new Date(upload.expiresAt).getTime() : now() + URL_TTL_MS
        set(task, { lectureId: res.lecture.id })
      }
      const data = payloads.get(task.id)
      const mp = data.upload.multipart
      if (!data.uploaded) {
        if (mp) {
          const api = { listParts: () => lecture.listParts(task.lectureId), getPartUrls: (nums) => lecture.getPartUrls(task.lectureId, nums) }
          data.completedParts = await runMultipart(task, signal, data, file, mp, api)
        } else {
          await withRetry(task, signal, () => {
            if (now() > data.expiresAt - EXPIRY_MARGIN_MS) {
              throw Object.assign(new Error('업로드 주소가 만료되었습니다. 취소한 뒤 다시 올려 주세요.'), { expired: true })
            }
            return putWithProgress(task, signal, data.upload, file)
          })
        }
        data.uploaded = true
      }
      set(task, { status: 'finishing', progress: 1 })
      await withRetry(task, signal, () => lecture.complete(task.lectureId, data.completedParts))
      payloads.delete(task.id)
      terminal(task, { status: 'done' })
    } catch (error) {
      if (isAbort(error)) {
        // 취소: 미완료 강의를 정리한다(실패해도 목록에서 삭제할 수 있다)
        if (task.lectureId) await Promise.resolve(lecture.remove(task.lectureId)).catch(() => {})
        payloads.delete(task.id)
        terminal(task, { status: 'canceled', error: '' })
      } else fail(task, error, '업로드하지 못했습니다. 목록의 미완료 항목은 삭제할 수 있습니다.')
    }
  }

  // ---- 녹화: upload-url → PUT → complete. 재시도마다 upload-url을 새로 받는다.
  const runRecording = async (task, signal) => {
    const { blob, contentType } = payloads.get(task.id)
    try {
      const data = payloads.get(task.id)
      if (!data.uploaded) {
        // 단일 PUT은 재시도마다 upload-url을 새로 받는다. 멀티파트는 uploadId를 유지해 남은 파트만 올린다.
        await withRetry(task, signal, async () => {
          if (!data.upload?.multipart) {
            set(task, { status: 'preparing', progress: 0 })
            data.upload = await recording.requestUpload(task.sessionId, { contentType, sizeBytes: blob.size })
          }
          const mp = data.upload.multipart
          if (mp) {
            const api = { listParts: () => recording.listParts(task.sessionId), getPartUrls: (nums) => recording.getPartUrls(task.sessionId, nums) }
            data.completedParts = await runMultipart(task, signal, data, blob, mp, api)
          } else {
            await putWithProgress(task, signal, data.upload, blob)
          }
        })
        data.uploaded = true
      }
      set(task, { status: 'finishing', progress: 1 })
      await withRetry(task, signal, () => recording.complete(task.sessionId, data.completedParts))
      payloads.delete(task.id)
      terminal(task, { status: 'done' })
    } catch (error) {
      if (isAbort(error)) {
        payloads.delete(task.id)
        terminal(task, { status: 'canceled', error: '' })
      } else fail(task, error, '영상을 업로드하지 못했습니다.')
    }
  }

  const run = (task) => {
    const controller = new AbortController()
    controllers.set(task.id, controller)
    const runner = task.kind === 'lecture' ? runLecture : runRecording
    task.promise = runner(task, controller.signal).finally(() => controllers.delete(task.id))
    return task.promise
  }

  const add = (fields, data) => {
    const task = reactive({ id: ++seq, status: 'preparing', progress: 0, attempt: 0, error: '', ...fields })
    state.items.push(task)
    payloads.set(task.id, data)
    syncGuard()
    return find(task.id)
  }

  /** 강의 업로드를 시작한다. 같은 항목이 이미 있으면 새로 만들지 않는다. */
  const startLecture = ({ title, description, file, contentType }) => {
    const payload = {
      title: title.trim(),
      ...(description?.trim() ? { description: description.trim() } : {}),
      fileName: file.name,
      contentType,
      sizeBytes: file.size
    }
    const task = add({ kind: 'lecture', key: `lecture:${++seq}`, label: payload.title, lectureId: null }, { file, payload })
    run(task)
    return task
  }

  /** 세션 녹화 업로드를 시작한다. 같은 세션의 진행 중·실패 작업이 있으면 그것을 돌려준다. */
  const startRecording = (sessionId, blob, filename) => {
    const key = `recording:${sessionId}`
    const existing = findByKey(key)
    if (existing && existing.status !== 'done' && existing.status !== 'canceled') return existing
    if (existing) dismiss(existing.id)
    const contentType = blob.type || (filename?.endsWith('.mp4') ? 'video/mp4' : 'video/webm')
    const task = add({ kind: 'recording', key, sessionId, label: '면담 영상' }, { blob, contentType })
    run(task)
    return task
  }

  /** 실패한 작업을 다시 시작한다(끝난 단계는 건너뛴다). */
  const retry = (id) => {
    const task = find(id)
    if (!task || task.status !== 'failed') return
    set(task, { error: '', attempt: 0, status: 'preparing' })
    run(task)
  }

  /** 사용자가 취소한다. 진행 중이면 중단하고, 실패 상태면 정리만 한다. */
  const cancel = async (id) => {
    const task = find(id)
    if (!task) return
    const controller = controllers.get(id)
    if (controller && isActive(task)) {
      controller.abort()
      await task.promise
      return
    }
    if (task.status === 'failed') {
      if (task.kind === 'lecture' && task.lectureId) await Promise.resolve(lecture.remove(task.lectureId)).catch(() => {})
      terminal(task, { status: 'canceled', error: '' })
    }
  }

  return { state, startLecture, startRecording, retry, cancel, dismiss, find, findByKey }
}
