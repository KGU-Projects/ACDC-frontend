// 결과 리포트의 계산(표시 전용). 점수는 FT 확정값이 있으면 그것, 없으면 AI 점수를 쓴다.
export const shownScore = (evaluation) => Number(evaluation?.finalScore ?? evaluation?.aiScore) || 0

// 최고점 역량과 최저점 역량. 점수가 모두 같거나 역량이 하나면 가를 수 없어 null이다.
export const summarize = (evaluations) => {
  const scored = (evaluations || []).map((e) => ({ name: e.competency, score: shownScore(e) }))
  if (scored.length < 2) return null
  const max = Math.max(...scored.map((s) => s.score))
  const min = Math.min(...scored.map((s) => s.score))
  if (max === min) return null
  return {
    strong: scored.filter((s) => s.score === max).map((s) => s.name),
    weak: scored.filter((s) => s.score === min).map((s) => s.name)
  }
}

// 레이더 꼭짓점. 첫 값이 12시 방향이고 시계 방향으로 돈다.
export const radarPoints = (values, radius, center, max = 5) =>
  values.map((value, i) => {
    const angle = (Math.PI * 2 * i) / values.length - Math.PI / 2
    const r = (radius * Math.max(0, Math.min(max, value))) / max
    return { x: center.x + r * Math.cos(angle), y: center.y + r * Math.sin(angle) }
  })

export const COVERAGE = {
  SPECIFIC: { mark: '●', label: '구체적으로 드러남', tone: 'text-accent' },
  MENTIONED: { mark: '◐', label: '언급에 그침', tone: 'text-warning' },
  NONE: { mark: '○', label: '드러나지 않음', tone: 'text-muted' }
}

const list = (value) => (Array.isArray(value) ? value.filter((v) => typeof v === 'string' && v) : [])

// 저장된 analysis를 화면이 믿을 수 있는 모양으로 만든다. 보여 줄 것이 없으면 null.
export const readAnalysis = (analysis) => {
  if (!analysis || typeof analysis !== 'object') return null
  const result = {
    strengths: list(analysis.strengths),
    improvements: list(analysis.improvements),
    suggestions: list(analysis.suggestions),
    elements: (Array.isArray(analysis.elements) ? analysis.elements : [])
      .filter((e) => e && e.name)
      .map((e) => ({ name: e.name, coverage: COVERAGE[e.coverage] ? e.coverage : 'NONE', comment: e.comment || '' }))
  }
  return Object.values(result).some((v) => v.length) ? result : null
}
