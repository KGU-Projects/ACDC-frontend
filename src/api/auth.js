import { BACKEND_BASE_URL } from '../config/env'
import {
  apiGet,
  apiPost,
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  saveAuthSession
} from './client'

export { clearAuthSession, getStoredUser, saveAuthSession }

// 화면에서는 "아이디"(loginId)로 받는다. 요청 본문의 필드명은 아직 `email`로 보낸다:
// 백엔드가 loginId를 받기 전 배포와도 호환되고, 새 백엔드는 @JsonAlias("email")로 둘 다 받는다.
// 백엔드 병합·배포가 끝나면 아래 두 곳의 `email: loginId`를 `loginId`로 바꾸면 된다.
export const signup = ({ loginId, name, password }) =>
  apiPost('/api/v1/auth/signup', { email: loginId, name, password }, { auth: false })

export const login = ({ loginId, password }) =>
  apiPost('/api/v1/auth/login', { email: loginId, password }, { auth: false })

export const exchangeOAuthCode = (code) =>
  apiPost('/api/v1/auth/oauth/token', { code }, { auth: false })

export const logout = async () => {
  const refreshToken = localStorage.getItem('refreshToken')
  try {
    if (getAccessToken() && refreshToken) await apiPost('/api/v1/auth/logout', { refreshToken })
  } catch {
    // 서버 로그아웃 실패와 무관하게 로컬 세션은 지운다
  } finally {
    clearAuthSession()
  }
}

export const getMe = () => apiGet('/api/v1/auth/me')

// 로그인을 시작한 프론트 Origin을 함께 보내, 백엔드가 로그인 후 같은 프론트로 되돌려 보내게 한다.
export const getGoogleOAuthUrl = () => {
  const path = '/api/oauth2/authorization/google'
  const query = `?frontend=${encodeURIComponent(window.location.origin)}`
  if (BACKEND_BASE_URL && BACKEND_BASE_URL !== '/') {
    return new URL(path, `${BACKEND_BASE_URL}/`).toString() + query
  }
  return path + query
}
