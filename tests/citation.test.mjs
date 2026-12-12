import assert from 'node:assert/strict'
import test from 'node:test'
import { chatHistory, positionPercent, sourceRoute, timeLabel } from '../src/lecture/citation.js'

test('근거 시각은 분 단위 부근으로 말한다', () => {
  assert.deepEqual([0, 59, 60, 720, 3600, 3900, null].map(timeLabel),
    ['시작 부분', '시작 부분', '1분 부근', '12분 부근', '1시간 0분 부근', '1시간 5분 부근', '강의 전체'])
})

test('눈금 위치는 길이를 알 때만 그린다', () => {
  assert.equal(positionPercent(60, 240), 25)
  assert.equal(positionPercent(600, 240), 100)
  assert.equal(positionPercent(null, 240), null)
  assert.equal(positionPercent(60, null), null)
})

test('근거 주소는 시각이 있을 때만 t를 붙인다', () => {
  assert.deepEqual(sourceRoute({ lectureId: 8, startSec: 0 }), { path: '/lectures/8', query: { t: '0' } })
  assert.deepEqual(sourceRoute({ lectureId: 8, startSec: null }), { path: '/lectures/8', query: {} })
})

test('이력은 답을 받은 대화의 최근 4개, 500자까지', () => {
  const messages = [
    { role: 'user', text: '하나' }, { role: 'assistant', lectureAnswer: 'a', generalAnswer: 'b' },
    { role: 'user', text: '실패한 질문' }, { role: 'error', text: '오류' },
    { role: 'user', text: '둘' }, { role: 'assistant', lectureAnswer: '', generalAnswer: '긴'.repeat(600) },
    { role: 'user', text: '셋' }, { role: 'assistant', lectureAnswer: 'c', generalAnswer: '' }
  ]
  const history = chatHistory(messages)
  assert.deepEqual(history.map((h) => h.role), ['user', 'assistant', 'user', 'assistant'])
  assert.equal(history[0].text, '둘')
  assert.equal(history[1].text.length, 500)
  assert.equal(chatHistory(messages.slice(0, 2))[1].text, 'a\nb')
})
