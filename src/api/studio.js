import { apiGet, apiPost, apiPut, apiRequest } from './client'

export const fetchDocuments = () => apiGet('/api/studio/documents')
export const putDocument = (kind, id, body) => apiPut(`/api/studio/documents/${kind}/${id}`, body)
export const deleteDocument = (kind, id) => apiRequest(`/api/studio/documents/${kind}/${id}`, { method: 'DELETE' })
export const generate = (feature, input) => apiPost(`/api/studio/ai/${feature}`, { input })

export const fetchMyScenarios = () => apiGet('/api/studio/scenarios')
export const registerScenario = (payload) => apiPost('/api/studio/scenarios', payload)
export const setPublished = (id, published) => apiPut(`/api/studio/scenarios/${id}/published`, { published })
export const deleteScenario = (id) => apiRequest(`/api/studio/scenarios/${id}`, { method: 'DELETE' })

export const fetchUserScenarios = () => apiGet('/api/admin/user-scenarios')
export const unpublishUserScenario = (id) => apiPut(`/api/admin/user-scenarios/${id}/unpublish`, {})
