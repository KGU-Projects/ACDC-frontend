/** 근거 시각 표기. startSec은 2분 조각의 시작이라 "부근"으로 말한다. null이면 강의 전체(요약)다. */
export const timeLabel = (startSec) => {
  if (startSec === null || startSec === undefined) return '강의 전체'
  if (startSec < 60) return '시작 부분'
  const minutes = Math.floor(startSec / 60)
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}시간 ${minutes % 60}분 부근` : `${minutes}분 부근`
}

/** 타임라인 눈금 위치(%). 길이를 모르거나 강의 전체면 null. */
export const positionPercent = (startSec, durationSec) => {
  if (startSec === null || startSec === undefined || !durationSec) return null
  return Math.min(100, Math.max(0, (startSec / durationSec) * 100))
}

/** 상세 화면 주소. ?t=초면 그 시점으로 맞춘다. */
export const sourceRoute = ({ lectureId, startSec }) => ({
  path: `/lectures/${lectureId}`,
  query: startSec === null || startSec === undefined ? {} : { t: String(startSec) }
})

/** 서버에 보낼 최근 대화. 오류 알림과 답을 못 받은 질문은 뺀다. */
export const chatHistory = (messages) =>
  messages
    .filter((m, i) => m.role !== 'error' && !(m.role === 'user' && messages[i + 1]?.role !== 'assistant'))
    .slice(-4)
    .map((m) => ({
      role: m.role,
      text: (m.role === 'user' ? m.text : [m.lectureAnswer, m.generalAnswer].filter(Boolean).join('\n')).slice(0, 500)
    }))
