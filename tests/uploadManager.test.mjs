import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createUploadManager, RETRY_LIMIT } from '../src/composables/uploadManager.js'

const netError = () => Object.assign(new Error('네트워크 오류'), { retryable: true })
const blobOf = (size) => new Blob([new Uint8Array(size)])
const abortError = () => Object.assign(new Error('취소'), { name: 'AbortError' })

// 테스트용 의존성. putFile은 호출을 기록하고, script(call)로 성공·실패를 정한다.
const setup = (overrides = {}) => {
  const log = { sleeps: [], puts: [], completes: [], removed: [], created: 0, guard: [], urlRequests: [], listed: 0 }
  const deps = {
    sleep: async (ms) => log.sleeps.push(ms),
    waitForResume: async () => {},
    isReady: () => true,
    autoDismissMs: 0,
    guard: { add: () => log.guard.push('add'), remove: () => log.guard.push('remove') },
    lecture: {
      create: async () => {
        log.created += 1
        return { lecture: { id: 7 }, upload: { url: 'https://r2/x', method: 'PUT', headers: {} } }
      },
      complete: async (id, parts) => log.completes.push({ id, parts }),
      remove: async (id) => log.removed.push(id),
      listParts: async () => [],
      getPartUrls: async (id, nums) => {
        log.urlRequests.push(nums)
        return nums.map((n) => ({ partNumber: n, url: `https://r2/part/${n}` }))
      }
    },
    recording: {
      requestUpload: async () => {
        log.urlRequests.push('upload-url')
        return { url: 'https://r2/rec', method: 'PUT', headers: {} }
      },
      complete: async (id, parts) => log.completes.push({ id, parts }),
      listParts: async () => [],
      getPartUrls: async (id, nums) => nums.map((n) => ({ partNumber: n, url: `https://r2/rpart/${n}` }))
    },
    putFile: async (upload, blob) => {
      log.puts.push({ url: upload.url, size: blob.size })
      return { etag: `"e${log.puts.length}"` }
    },
    ...overrides
  }
  return { m: createUploadManager(deps), log, deps }
}

const lectureInput = (size = 100) => ({ title: ' 강의 ', description: '', file: Object.assign(blobOf(size), { name: 'a.mp4' }), contentType: 'video/mp4' })

test('강의 업로드: 호출자(페이지)가 사라져도 끝까지 올리고 complete를 호출한다', async () => {
  const { m, log } = setup()
  const task = m.startLecture(lectureInput())
  // 페이지가 unmount돼도 취소하는 코드가 없다: 아무것도 하지 않고 기다린다
  await task.promise
  assert.equal(task.status, 'done')
  assert.deepEqual(log.completes, [{ id: 7, parts: undefined }])
  assert.deepEqual(log.removed, [])
  assert.deepEqual(log.guard, ['add', 'remove'])
})

test('네트워크 오류는 지수 백오프로 재시도해 성공한다', async () => {
  let calls = 0
  const { m, log } = setup({
    putFile: async () => {
      calls += 1
      if (calls <= 2) throw netError()
      return { etag: 'x' }
    }
  })
  const task = m.startLecture(lectureInput())
  await task.promise
  assert.equal(task.status, 'done')
  assert.equal(calls, 3)
  assert.deepEqual(log.sleeps, [1000, 2000])
  assert.equal(log.created, 1) // 강의는 한 번만 만든다
})

test('재시도 전에 waitForResume(탭 복귀·online)를 기다린다', async () => {
  let resumed = 0
  let calls = 0
  const { m } = setup({
    waitForResume: async () => {
      resumed += 1
    },
    putFile: async () => {
      calls += 1
      if (calls === 1) throw netError()
      return { etag: 'x' }
    }
  })
  const task = m.startLecture(lectureInput())
  await task.promise
  assert.equal(resumed, 1)
})

test('한도를 넘으면 failed가 되고, 다시 시도하면 끝난 단계는 건너뛴다', async () => {
  let fail = true
  const { m, log } = setup({
    putFile: async () => {
      if (fail) throw netError()
      return { etag: 'x' }
    }
  })
  const task = m.startLecture(lectureInput())
  await task.promise
  assert.equal(task.status, 'failed')
  assert.equal(log.sleeps.length, RETRY_LIMIT)
  assert.deepEqual(log.guard, ['add', 'remove']) // 실패하면 경고는 해제된다
  fail = false
  m.retry(task.id)
  await task.promise
  assert.equal(task.status, 'done')
  assert.equal(log.created, 1)
})

test('4xx는 재시도하지 않고 서버 메시지로 실패한다', async () => {
  const { m, log } = setup({
    putFile: async () => {
      throw Object.assign(new Error('허용되지 않는 형식'), { status: 400 })
    }
  })
  const task = m.startLecture(lectureInput())
  await task.promise
  assert.equal(task.status, 'failed')
  assert.equal(task.error, '허용되지 않는 형식')
  assert.deepEqual(log.sleeps, [])
})

test('만료가 가까운 URL은 재시도하지 않고 실패로 표시한다', async () => {
  let t = 0
  let calls = 0
  const { m } = setup({
    now: () => t,
    putFile: async () => {
      calls += 1
      t += 61 * 60 * 1000
      throw netError()
    }
  })
  const task = m.startLecture(lectureInput())
  await task.promise
  assert.equal(task.status, 'failed')
  assert.match(task.error, /만료/)
  assert.equal(calls, 1)
})

test('취소하면 중단하고 미완료 강의를 삭제한다', async () => {
  const { m, log } = setup({
    putFile: (upload, blob, { signal }) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(abortError())))
  })
  const task = m.startLecture(lectureInput())
  await new Promise((r) => setTimeout(r, 0))
  await m.cancel(task.id)
  assert.equal(task.status, 'canceled')
  assert.deepEqual(log.removed, [7])
  assert.deepEqual(log.completes, [])
  assert.deepEqual(log.guard, ['add', 'remove'])
})

test('녹화(단일 PUT): 재시도마다 upload-url을 다시 받고 complete까지 호출한다', async () => {
  let calls = 0
  const { m, log } = setup({
    putFile: async () => {
      calls += 1
      if (calls === 1) throw netError()
      return { etag: 'x' }
    }
  })
  const task = m.startRecording(11, blobOf(50), 'a.webm')
  await task.promise
  assert.equal(task.status, 'done')
  assert.deepEqual(log.urlRequests, ['upload-url', 'upload-url'])
  assert.deepEqual(log.completes, [{ id: 11, parts: undefined }])
})

test('같은 세션의 진행 중 녹화 업로드는 중복 시작되지 않는다', async () => {
  const { m } = setup()
  const a = m.startRecording(11, blobOf(10), 'a.webm')
  const b = m.startRecording(11, blobOf(10), 'a.webm')
  assert.equal(a.id, b.id)
  await a.promise
})

// ---- 멀티파트
const multipart = { uploadId: 'U', partSize: 10, partCount: 5 }
const mpDeps = (extra = {}) => {
  const state = { active: 0, maxActive: 0 }
  return {
    state,
    deps: {
      lecture: {
        create: async () => ({ lecture: { id: 7 }, upload: { url: 'x', multipart } }),
        complete: async () => {},
        remove: async () => {},
        listParts: async () => [],
        getPartUrls: async (id, nums) => nums.map((n) => ({ partNumber: n, url: `p${n}` }))
      },
      putFile: async (upload, blob) => {
        state.active += 1
        state.maxActive = Math.max(state.maxActive, state.active)
        await new Promise((r) => setTimeout(r, 1))
        state.active -= 1
        return { etag: `"${upload.url}"` }
      },
      ...extra
    }
  }
}

test('멀티파트: 3개씩 동시에 올리고 ETag를 모아 complete에 보낸다', async () => {
  const completes = []
  const { deps, state } = mpDeps()
  deps.lecture.complete = async (id, parts) => completes.push(parts)
  const { m } = setup(deps)
  const task = m.startLecture(lectureInput(45)) // 10바이트 파트 5개(마지막은 5바이트)
  await task.promise
  assert.equal(task.status, 'done')
  assert.equal(state.maxActive, 3)
  assert.deepEqual(completes[0], [1, 2, 3, 4, 5].map((n) => ({ partNumber: n, etag: `"p${n}"` })))
  assert.equal(task.progress, 1)
})

test('멀티파트: 실패한 파트만 재시도하고 이미 끝난 파트는 다시 올리지 않는다', async () => {
  const puts = []
  let failed = false
  const { deps } = mpDeps({
    putFile: async (upload, blob) => {
      puts.push(upload.url)
      if (upload.url === 'p3' && !failed) {
        failed = true
        throw netError()
      }
      return { etag: `"${upload.url}"` }
    }
  })
  const { m, log } = setup(deps)
  const task = m.startLecture(lectureInput(45))
  await task.promise
  assert.equal(task.status, 'done')
  assert.equal(puts.filter((u) => u === 'p3').length, 2)
  assert.equal(puts.filter((u) => u === 'p1').length, 1)
  assert.equal(log.sleeps.length, 1)
})

test('멀티파트: 오프라인이면 한도를 소모하지 않고 복귀를 기다린 뒤 재개한다', async () => {
  let online = false
  let waits = 0
  let calls = 0
  const { deps } = mpDeps({
    putFile: async (upload) => {
      calls += 1
      if (!online) throw netError() // 오프라인인 동안은 한도보다 많이 실패해도
      return { etag: `"${upload.url}"` }
    }
  })
  deps.lecture.create = async () => ({ lecture: { id: 7 }, upload: { url: 'x', multipart: { ...multipart, partCount: 1 } } })
  const { m } = setup({
    ...deps,
    isReady: () => online,
    waitForResume: async () => {
      waits += 1
      if (waits >= RETRY_LIMIT + 2) online = true
    }
  })
  const task = m.startLecture(lectureInput(10)) // 파트 1개
  await task.promise
  assert.equal(task.status, 'done') // 오프라인 대기는 실패로 치지 않는다
  assert.equal(calls, RETRY_LIMIT + 3)
})

test('멀티파트: 403이면 그 파트의 URL을 새로 발급받는다', async () => {
  const issued = []
  let first = true
  const { deps } = mpDeps({
    putFile: async (upload) => {
      if (upload.url === 'p1' && first) {
        first = false
        throw Object.assign(new Error('forbidden'), { status: 403 })
      }
      return { etag: `"${upload.url}"` }
    }
  })
  deps.lecture.getPartUrls = async (id, nums) => {
    issued.push(nums)
    return nums.map((n) => ({ partNumber: n, url: `p${n}` }))
  }
  deps.lecture.create = async () => ({ lecture: { id: 7 }, upload: { url: 'x', multipart: { ...multipart, partCount: 1 } } })
  const { m } = setup(deps)
  const task = m.startLecture(lectureInput(10))
  await task.promise
  assert.equal(task.status, 'done')
  assert.equal(issued.length, 2)
})

test('멀티파트: 수동 다시 시도는 GET parts로 올라간 파트를 건너뛴다', async () => {
  const puts = []
  let mode = 'fail'
  const { deps } = mpDeps({
    putFile: async (upload) => {
      puts.push(upload.url)
      if (mode === 'fail' && upload.url === 'p5') throw Object.assign(new Error('bad'), { status: 400 })
      return { etag: `"${upload.url}"` }
    }
  })
  const completes = []
  deps.lecture.complete = async (id, parts) => completes.push(parts)
  deps.lecture.listParts = async () => [1, 2, 3, 4].map((n) => ({ partNumber: n, etag: `"p${n}"`, size: 10 }))
  const { m } = setup(deps)
  const task = m.startLecture(lectureInput(50))
  await task.promise
  assert.equal(task.status, 'failed')
  mode = 'ok'
  puts.length = 0
  m.retry(task.id)
  await task.promise
  assert.equal(task.status, 'done')
  assert.deepEqual(puts, ['p5']) // 남은 파트만
  assert.equal(completes[0].length, 5)
})

test('녹화 멀티파트: upload-url은 한 번만 받고 파트 URL로 올린다', async () => {
  const urls = []
  const { deps } = mpDeps()
  deps.recording = {
    requestUpload: async () => {
      urls.push('upload-url')
      return { url: 'x', multipart: { ...multipart, partCount: 2 } }
    },
    complete: async (id, parts) => urls.push(parts.length),
    listParts: async () => [],
    getPartUrls: async (id, nums) => nums.map((n) => ({ partNumber: n, url: `r${n}` }))
  }
  const { m } = setup(deps)
  const task = m.startRecording(3, blobOf(20), 'a.webm')
  await task.promise
  assert.equal(task.status, 'done')
  assert.deepEqual(urls, ['upload-url', 2])
})

test('MEDIA005(저장 공간 부족): 재시도 없이 실패하고 녹화는 영상 없이 계속 안내를 낸다', async () => {
  const { m, log } = setup({
    putFile: async () => {
      throw Object.assign(new Error('저장 공간이 부족합니다.'), { status: 413, code: 'MEDIA005' })
    }
  })
  const rec = m.startRecording(5, blobOf(10), 'a.webm')
  await rec.promise
  assert.equal(rec.status, 'failed')
  assert.equal(rec.code, 'MEDIA005')
  assert.match(rec.error, /영상 없이 계속/)
  assert.deepEqual(log.sleeps, [])
  const lec = m.startLecture(lectureInput())
  await lec.promise
  assert.equal(lec.error, '저장 공간이 부족합니다.') // 강의는 서버 메시지 그대로
})
