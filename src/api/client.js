import { apiUrl } from '../config/env'

const ACCESS_KEY = 'accessToken'
const REFRESH_KEY = 'refreshToken'
const USER_ID_KEY = 'userId'
const AUTH_USER_KEY = 'authUser'

export const getAccessToken = () => localStorage.getItem(ACCESS_KEY)

export const saveAuthSession = (authData) => {
  localStorage.setItem(ACCESS_KEY, authData.accessToken)
  localStorage.setItem(REFRESH_KEY, authData.refreshToken)
  if (authData.user) {
    localStorage.setItem(USER_ID_KEY, String(authData.user.id))
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(authData.user))
  }
}

export const clearAuthSession = () => {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
  localStorage.removeItem(USER_ID_KEY)
  localStorage.removeItem(AUTH_USER_KEY)
}

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(AUTH_USER_KEY) || 'null')
  } catch {
    return null
  }
}

const parseBody = async (response) => {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

const rawFetch = (path, options, withAuth) => {
  const token = getAccessToken()
  return fetch(apiUrl(path), {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true',
      ...(withAuth && token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  })
}

let refreshing = null

// refresh token으로 새 토큰을 받는다. 동시에 여러 요청이 401이어도 한 번만 호출한다.
const refreshSession = () => {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = localStorage.getItem(REFRESH_KEY)
      if (!refreshToken) throw new Error('저장된 refresh token이 없습니다.')
      const response = await rawFetch(
        '/api/v1/auth/reissue',
        { method: 'POST', body: JSON.stringify({ refreshToken }) },
        false
      )
      const body = await parseBody(response)
      if (!response.ok || body?.success === false || !body?.data?.accessToken) {
        throw new Error('세션이 만료되었습니다.')
      }
      const data = body.data
      localStorage.setItem(ACCESS_KEY, data.accessToken)
      if (data.refreshToken) localStorage.setItem(REFRESH_KEY, data.refreshToken)
      if (data.user) {
        localStorage.setItem(USER_ID_KEY, String(data.user.id))
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data.user))
      }
    })().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

const toError = (response, body) => {
  const error = new Error(body?.message || `요청 실패 (${response.status})`)
  error.status = response.status
  error.code = body?.code
  error.data = body?.data
  return error
}

/**
 * 백엔드 공통 봉투({success, code, message, data})를 풀어 data를 돌려준다.
 * 401이면 reissue를 한 번 시도한 뒤 재요청하고, 그래도 실패하면 로그아웃 처리 후 /login으로 보낸다.
 * options.auth === false 이면 토큰 없이 호출하고 재시도도 하지 않는다.
 */
export const apiRequest = async (path, options = {}) => {
  const { auth = true, asBlob = false, ...fetchOptions } = options
  let response = await rawFetch(path, fetchOptions, auth)

  if (response.status === 401 && auth && localStorage.getItem(REFRESH_KEY)) {
    try {
      await refreshSession()
      response = await rawFetch(path, fetchOptions, auth)
    } catch {
      clearAuthSession()
      window.location.assign('/login')
      throw new Error('세션이 만료되었습니다. 다시 로그인해주세요.')
    }
  }

  if (asBlob && response.ok) return response.blob()

  const body = await parseBody(response)
  const isApiFailure = body && typeof body === 'object' && body.success === false
  if (!response.ok || isApiFailure) throw toError(response, body)

  if (body && typeof body === 'object' && 'data' in body) return body.data
  return body
}

export const apiGet = (path) => apiRequest(path, { method: 'GET' })
export const apiPost = (path, payload, options = {}) =>
  apiRequest(path, {
    method: 'POST',
    body: payload === undefined ? undefined : JSON.stringify(payload),
    ...options
  })
export const apiPut = (path, payload) =>
  apiRequest(path, { method: 'PUT', body: JSON.stringify(payload) })

/**
 * multipart 업로드(진행률 지원). fetch는 업로드 진행률을 주지 않아 XHR을 쓴다.
 * Content-Type은 직접 지정하지 않는다(브라우저가 boundary를 붙인다). 401이면 재발급 후 한 번만 재시도한다.
 * 성공하면 봉투를 푼 data를, 실패하면 apiRequest와 같은 모양의 Error를 던진다.
 */
export const apiUpload = async (path, formData, { onProgress } = {}) => {
  const send = () =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', apiUrl(path))
      xhr.setRequestHeader('ngrok-skip-browser-warning', 'true')
      const token = getAccessToken()
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress?.(event.loaded / event.total)
      }
      xhr.onerror = () => reject(new Error('네트워크 오류로 업로드하지 못했습니다.'))
      xhr.ontimeout = () => reject(new Error('업로드 시간이 초과되었습니다.'))
      xhr.onload = () => {
        let body = null
        if (xhr.responseText) {
          try {
            body = JSON.parse(xhr.responseText)
          } catch {
            body = xhr.responseText
          }
        }
        resolve({ status: xhr.status, ok: xhr.status >= 200 && xhr.status < 300, body })
      }
      xhr.send(formData)
    })

  let result = await send()
  if (result.status === 401 && localStorage.getItem(REFRESH_KEY)) {
    try {
      await refreshSession()
    } catch {
      clearAuthSession()
      window.location.assign('/login')
      throw new Error('세션이 만료되었습니다. 다시 로그인해주세요.')
    }
    onProgress?.(0)
    result = await send()
  }

  const { body } = result
  const isApiFailure = body && typeof body === 'object' && body.success === false
  if (!result.ok || isApiFailure) throw toError({ status: result.status }, typeof body === 'object' ? body : null)
  if (body && typeof body === 'object' && 'data' in body) return body.data
  return body
}

/**
 * presigned URL 등으로 바이트를 PUT한다(진행률·취소 지원). Authorization은 붙이지 않는다(R2 서명이 깨진다).
 * upload = { url, method, headers }. headers는 그대로 붙인다. signal이 abort되면 AbortError를 던진다.
 */
export const putFile = (upload, blob, { onProgress, signal } = {}) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const url = resolveMediaUrl(upload.url)
    xhr.open(upload.method || 'PUT', url)
    const headers = upload.headers || {}
    Object.entries(headers).forEach(([key, value]) => xhr.setRequestHeader(key, value))
    // 스토리지(R2) 직접 URL에는 붙이지 않는다. backend(ngrok) 경로일 때만 경고 페이지를 건너뛰되,
    // 서버가 이미 headers에 넣어 줬다면 다시 넣지 않는다(XHR은 같은 헤더를 "true, true"로 합친다).
    const hasNgrokHeader = Object.keys(headers).some((key) => key.toLowerCase() === 'ngrok-skip-browser-warning')
    if (isBackendUrl(url) && !hasNgrokHeader) xhr.setRequestHeader('ngrok-skip-browser-warning', 'true')
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total)
    }
    // retryable: 네트워크 단절·시간 초과는 업로드 매니저가 자동으로 다시 시도한다.
    xhr.onerror = () => reject(Object.assign(new Error('네트워크 오류로 업로드하지 못했습니다.'), { retryable: true }))
    xhr.ontimeout = () => reject(Object.assign(new Error('업로드 시간이 초과되었습니다.'), { retryable: true }))
    xhr.onabort = () => reject(Object.assign(new Error('업로드를 취소했습니다.'), { name: 'AbortError' }))
    xhr.onload = () => {
      // 멀티파트는 각 파트 응답의 ETag가 complete에 필요하다(R2 CORS ExposeHeaders에 ETag가 있어야 읽힌다).
      if (xhr.status >= 200 && xhr.status < 300) resolve({ etag: xhr.getResponseHeader('ETag') })
      else {
        // backend가 막은 경우(MEDIA001~004 등)에는 서버 메시지를 그대로 보여 준다. R2의 XML 오류 본문은 무시한다.
        let serverMessage = ''
        try {
          serverMessage = JSON.parse(xhr.responseText)?.message || ''
        } catch {
          // JSON이 아닌 본문
        }
        reject(Object.assign(new Error(serverMessage || `업로드 실패 (${xhr.status})`), { status: xhr.status }))
      }
    }
    if (signal) {
      if (signal.aborted) return reject(Object.assign(new Error('업로드를 취소했습니다.'), { name: 'AbortError' }))
      signal.addEventListener('abort', () => xhr.abort(), { once: true })
    }
    xhr.send(blob)
  })

/**
 * 영상 URL을 브라우저가 쓸 수 있는 주소로 만든다. local 모드의 URL은 "/api/media/local/{token}" 같은 상대 경로라
 * API 베이스를 붙이고(프론트 출처로 가면 안 된다), R2 같은 절대 URL은 그대로 둔다.
 */
export const resolveMediaUrl = (url) => (typeof url === 'string' && url.startsWith('/') && !url.startsWith('//') ? apiUrl(url) : url)

const isBackendUrl = (url) => {
  try {
    const target = new URL(url, window.location.origin)
    const base = new URL(apiUrl('/'), window.location.origin)
    return target.origin === base.origin
  } catch {
    return false
  }
}

/** backend(ngrok) 경로의 영상을 받아 Blob으로 돌려준다. ngrok 경고 페이지를 건너뛰는 헤더와(backend 경로면) 토큰을 붙인다. */
export const fetchBlob = async (rawUrl) => {
  const url = resolveMediaUrl(rawUrl)
  const token = getAccessToken()
  const response = await fetch(url, {
    headers: {
      'ngrok-skip-browser-warning': 'true',
      ...(token && isBackendUrl(url) ? { Authorization: `Bearer ${token}` } : {})
    }
  })
  if (!response.ok) {
    // 서버의 오류 메시지(MEDIA001~004 등)가 있으면 그대로 보여 준다
    const body = await response.json().catch(() => null)
    throw Object.assign(new Error(body?.message || `영상을 불러오지 못했습니다. (${response.status})`), { status: response.status, code: body?.code })
  }
  return response.blob()
}
