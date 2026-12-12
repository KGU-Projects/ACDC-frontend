import { reactive } from 'vue'
import { deleteDocument, fetchDocuments, fetchMyScenarios, putDocument } from '../api/studio'
import { getStoredUser } from '../api/auth'

const empty = () => ({ profiles: [], tasks: [], samples: [], edits: [], topics: [], scenarios: [] })

// 화면을 옮겨 다녀도 생성 중인 작업과 알림이 유지되도록 모듈 전역에 둔다
export const studio = reactive({ ...empty(), owner: null, loading: false, loadError: '', notice: '', error: '', busy: {} })

const clone = (value) => JSON.parse(JSON.stringify(value))

export async function loadStudio() {
  const owner = getStoredUser()?.id ?? null
  if (studio.owner !== owner) Object.assign(studio, empty(), { owner, notice: '', error: '', busy: {} })
  studio.loading = true
  studio.loadError = ''
  try {
    const [docs, scenarios] = await Promise.all([fetchDocuments(), fetchMyScenarios()])
    Object.assign(studio, docs, { scenarios })
  } catch (error) {
    studio.loadError = error.message || '설계실 데이터를 불러오지 못했습니다.'
  } finally {
    studio.loading = false
  }
}

// 같은 문서의 저장은 차례대로 보낸다(늦게 보낸 이전 내용이 덮어쓰지 않게)
const queues = new Map()

/** 문서를 저장한다. 목록에 있던 객체를 그대로 고쳐 저장하면 그 객체를 유지한다(열린 편집 화면이 같은 것을 본다). */
export function saveDoc(kind, doc) {
  doc.updatedAt = new Date().toISOString()
  const saved = clone(doc)
  const index = studio[kind].findIndex((d) => d.id === saved.id)
  if (index < 0) studio[kind].push(saved)
  else if (studio[kind][index] !== doc) studio[kind][index] = saved
  const current = studio[kind].find((d) => d.id === saved.id)

  const key = `${kind}/${saved.id}`
  const request = (queues.get(key) || Promise.resolve()).catch(() => {}).then(() => putDocument(kind, saved.id, saved))
  queues.set(key, request)
  return request.then(() => current)
}

export async function removeDoc(kind, id) {
  await deleteDocument(kind, id)
  studio[kind] = studio[kind].filter((d) => d.id !== id)
}

export async function reloadScenarios() {
  studio.scenarios = await fetchMyScenarios()
}

/** 오래 걸리는 작업 하나. 같은 key는 겹쳐 실행하지 않고, 실패 메시지는 화면 위에 보여 준다. */
export async function run(key, work) {
  if (studio.busy[key]) return false
  studio.busy[key] = true
  studio.error = ''
  try {
    await work()
    return true
  } catch (error) {
    studio.error = error.message || '처리하지 못했습니다.'
    return false
  } finally {
    delete studio.busy[key]
  }
}

export const note = (message) => {
  studio.notice = message
}

export function download(data, filename) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
