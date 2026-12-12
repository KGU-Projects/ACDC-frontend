import test from 'node:test'
import assert from 'node:assert/strict'
import { radarPoints, readAnalysis, reasonOf, summarize } from '../src/composables/report.js'

const e = (competency, aiScore, finalScore = null) => ({ competency, aiScore, finalScore })

test('최고·최저 역량을 고르고 동점은 모두 담는다', () => {
  assert.deepEqual(summarize([e('가', 4), e('나', 2), e('다', 4)]), { strong: ['가', '다'], weak: ['나'] })
})

test('FT 확정 점수가 AI 점수보다 우선한다', () => {
  assert.deepEqual(summarize([e('가', 1, 5), e('나', 3)]), { strong: ['가'], weak: ['나'] })
})

test('모두 같거나 역량이 하나면 요약하지 않는다', () => {
  assert.equal(summarize([e('가', 3), e('나', 3)]), null)
  assert.equal(summarize([e('가', 3)]), null)
  assert.equal(summarize(undefined), null)
})

test('레이더 첫 꼭짓점은 12시, 반지름은 점수에 비례한다', () => {
  const [top, , bottom] = radarPoints([5, 1, 2.5, 9], 100, { x: 0, y: 0 })
  assert.ok(Math.abs(top.x) < 1e-9 && Math.abs(top.y + 100) < 1e-9)
  assert.ok(Math.abs(bottom.y - 50) < 1e-9)
})

test('analysis가 없거나 비었으면 null, 모르는 값은 정리한다', () => {
  assert.equal(readAnalysis(null), null)
  assert.equal(readAnalysis({ strengths: [] }), null)
  const a = readAnalysis({ strengths: [{ point: ' 좋음 ', why: '이유', quote: 3 }, { why: '항목 없음' }, '문자열'], elements: [{ name: '요소', coverage: '??' }, {}] })
  assert.deepEqual(a.strengths, [{ point: '좋음', quote: '', why: '이유', how: '', example: '' }])
  assert.deepEqual(a.elements, [{ name: '요소', coverage: 'NONE', comment: '' }])
})

test('요약에 붙일 이유는 해당 역량의 첫 항목이고 없으면 빈 문자열', () => {
  const evaluations = [{ competency: '가', analysis: { improvements: [{ point: '근거 부족' }, { point: '둘째' }] } }, { competency: '나' }]
  assert.equal(reasonOf(evaluations, '가', 'improvements'), '근거 부족')
  assert.equal(reasonOf(evaluations, '가', 'strengths'), '')
  assert.equal(reasonOf(evaluations, '나', 'improvements'), '')
})
