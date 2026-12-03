import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeLoginId, validateLoginId } from '../src/composables/loginId.js'

test('아이디: 허용 문자·길이 안이면 통과하고 이메일 형태도 유효하다', () => {
  for (const id of ['abc', 'user_01', 'a.b-c+d', 'user@example.com', 'A'.repeat(100)]) assert.equal(validateLoginId(id), '', id)
})

test('아이디: 공백·길이·허용 문자 밖은 거절한다', () => {
  assert.notEqual(validateLoginId(''), '')
  assert.notEqual(validateLoginId('ab'), '')
  assert.notEqual(validateLoginId('A'.repeat(101)), '')
  assert.match(validateLoginId('a b c'), /공백/)
  assert.notEqual(validateLoginId('홍길동1'), '')
  assert.notEqual(validateLoginId('a#b'), '')
})

test('아이디: 앞뒤 공백은 잘라내고 검사한다', () => {
  assert.equal(normalizeLoginId('  abc  '), 'abc')
  assert.equal(validateLoginId('  abc  '), '')
})
