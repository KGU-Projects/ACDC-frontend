import { apiGet, apiPost, apiPut, apiRequest, putFile } from './client'

export const listScenarios = () => apiGet('/api/scenarios')

export const createSession = ({ scenarioId, participantName, timeLimitMinutes, mode }) =>
  apiPost('/api/sessions', { scenarioId, participantName, timeLimitMinutes, mode })

export const listSessions = () => apiGet('/api/sessions')
export const getSession = (id) => apiGet(`/api/sessions/${id}`)
export const saveAnswer = (id, text) => apiPut(`/api/sessions/${id}/answer`, { text })
// inputMode: 'VOICE'(음성 인식 결과를 고치지 않고 전송) | 'TEXT'(직접 입력하거나 고친 경우)
export const sendTurn = (id, text, inputMode = 'TEXT') =>
  apiPost(`/api/sessions/${id}/turns`, { text, inputMode })
export const getSpeech = (id, text) => apiPost(`/api/sessions/${id}/speech`, { text }, { asBlob: true })
export const sendEmotion = (id, payload) => apiPost(`/api/sessions/${id}/emotions`, payload)
export const sendAudioFeatures = (id, samples) =>
  apiPost(`/api/sessions/${id}/audio-features`, { samples })
// 녹화본을 이어서 올리면 recordingExpected: true, 프론트가 잰 값(끄덕임·기울임)이 있으면 frontendFeatures를 함께 보낸다.
// 둘 다 없으면 body 없이 보낸다.
export const submitSession = (id, { recordingExpected = false, frontendFeatures = null } = {}) => {
  const hasFeatures = frontendFeatures && Object.keys(frontendFeatures).length > 0
  const body = recordingExpected || hasFeatures ? { recordingExpected } : undefined
  if (body && hasFeatures) body.frontendFeatures = frontendFeatures
  return apiPost(`/api/sessions/${id}/submit`, body)
}
// 영상 없이 계속하기로 했음을 알려, 서버가 업로드 대기 없이 바로 채점하게 한다.
export const deleteRecording = (id) => apiRequest(`/api/sessions/${id}/recording`, { method: 'DELETE' })
// 녹화본 업로드: 업로드 URL 발급 → 브라우저가 스토리지로 직접 PUT(진행률) → 완료 통보.
// 서버가 인증하는 호출(발급·완료)과 달리 PUT에는 Authorization을 붙이지 않는다.
export const uploadRecording = async (id, blob, filename, onProgress) => {
  const contentType = blob.type || (filename.endsWith('.mp4') ? 'video/mp4' : 'video/webm')
  const upload = await apiPost(`/api/sessions/${id}/recording/upload-url`, { contentType, sizeBytes: blob.size })
  await putFile(upload, blob, { onProgress })
  return apiPost(`/api/sessions/${id}/recording/complete`, {})
}
// 업로드 매니저용: 업로드 주소 발급과 완료 통보를 따로 부른다. 멀티파트면 upload.multipart = { uploadId, partSize, partCount }.
export const requestRecordingUpload = (id, { contentType, sizeBytes }) => apiPost(`/api/sessions/${id}/recording/upload-url`, { contentType, sizeBytes })
export const completeRecording = (id, parts) => apiPost(`/api/sessions/${id}/recording/complete`, parts ? { parts } : {})
export const listRecordingParts = (id) => apiGet(`/api/sessions/${id}/recording/parts`)
export const getRecordingPartUrls = (id, partNumbers) => apiPost(`/api/sessions/${id}/recording/parts`, { partNumbers })
// 분석이 끝난 녹화 영상 파일 삭제(분석 결과·점수는 유지). 응답은 recordingAvailable=false인 세션이다.
export const deleteRecordingMedia = (id) => apiRequest(`/api/sessions/${id}/recording/media`, { method: 'DELETE' })
// 재생·다운로드용 URL. { url, expiresAt, contentType, sizeBytes, fileName, direct }
export const getRecordingUrl = (id, download = false) =>
  apiGet(`/api/sessions/${id}/recording/url?download=${download}`)

// 강의 영상
export const listLectures = () => apiGet('/api/lectures')
export const getLecture = (id) => apiGet(`/api/lectures/${id}`)
export const getLectureUrl = (id, download = false) => apiGet(`/api/lectures/${id}/url?download=${download}`)
export const listAdminLectures = () => apiGet('/api/admin/lectures')
export const createLecture = (payload) => apiPost('/api/admin/lectures', payload)
export const completeLecture = (id, parts) => apiPost(`/api/admin/lectures/${id}/complete`, parts ? { parts } : {})
export const listLectureParts = (id) => apiGet(`/api/admin/lectures/${id}/parts`)
export const getLecturePartUrls = (id, partNumbers) => apiPost(`/api/admin/lectures/${id}/parts`, { partNumbers })
export const updateLecture = (id, payload) => apiPut(`/api/admin/lectures/${id}`, payload)
export const deleteLecture = (id) => apiRequest(`/api/admin/lectures/${id}`, { method: 'DELETE' })
export const pauseSession = (id) => apiPost(`/api/sessions/${id}/pause`)
export const resumeSession = (id) => apiPost(`/api/sessions/${id}/resume`)
export const listReviewSessions = () => apiGet('/api/sessions/review')
export const confirmEvaluations = (id, items) => apiPut(`/api/sessions/${id}/evaluations`, items)
export const requeueSession = (id) => apiPost(`/api/sessions/${id}/requeue`)
export const setResultRelease = (scenarioId, releaseAt) =>
  apiPut(`/api/scenarios/${scenarioId}/result-release`, { releaseAt })
export const startPrep = (id) => apiPost(`/api/sessions/${id}/prep/start`)
export const startCall = (id) => apiPost(`/api/sessions/${id}/call/start`)

// FT 과제 등록
export const generateScenarios = (payload) => apiPost('/api/admin/scenarios/generate', payload)
export const createAdminScenario = (payload) => apiPost('/api/admin/scenarios', payload)
export const listAdminScenarios = () => apiGet('/api/admin/scenarios')
export const getAdminScenario = (id) => apiGet(`/api/admin/scenarios/${id}`)
export const generateRubric = (id, payload) => apiPost(`/api/admin/scenarios/${id}/rubric/generate`, payload)
export const updateAdminScenario = (id, payload) => apiPut(`/api/admin/scenarios/${id}`, payload)
// 평가 프롬프트(FT): prompt의 구조는 AI 서버가 정하고 화면은 그대로 주고받는다.
export const generateEvaluationPrompt = (id, payload) => apiPost(`/api/admin/scenarios/${id}/evaluation-prompt/generate`, payload)
export const listEvaluationPrompts = (id) => apiGet(`/api/admin/scenarios/${id}/evaluation-prompts`)
export const saveEvaluationPrompt = (id, payload) => apiPost(`/api/admin/scenarios/${id}/evaluation-prompts`, payload)
export const setEvaluationPromptActive = (id, promptId, active) =>
  apiPut(`/api/admin/scenarios/${id}/evaluation-prompts/${promptId}/active`, { active })

// 강의 챗봇
export const getLectureChatStatus = () => apiGet('/api/lectures/chat/status')
export const askLectureChat = (payload) => apiPost('/api/lectures/chat', payload)
export const requestTranscript = (id) => apiPost(`/api/admin/lectures/${id}/transcript`)
