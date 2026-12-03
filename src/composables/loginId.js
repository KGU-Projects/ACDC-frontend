// 로그인 아이디: 공백 없이 3~100자, 영문·숫자와 . _ @ + - 만 허용한다(이메일 형태도 그대로 유효).
// 앞뒤 공백은 붙여넣기 실수로 보고 잘라낸 뒤 검사한다.
const LOGIN_ID_PATTERN = /^[A-Za-z0-9._@+-]{3,100}$/

export const normalizeLoginId = (value) => String(value ?? '').trim()

/** 올바르면 빈 문자열, 아니면 사용자에게 보여 줄 오류 문구를 돌려준다. */
export const validateLoginId = (value) => {
  const id = normalizeLoginId(value)
  if (!id) return '아이디를 입력해주세요.'
  if (/\s/.test(id)) return '아이디에는 공백을 넣을 수 없습니다.'
  if (id.length < 3 || id.length > 100) return '아이디는 3~100자로 입력해주세요.'
  if (!LOGIN_ID_PATTERN.test(id)) return '아이디는 영문, 숫자와 . _ @ + - 만 사용할 수 있습니다.'
  return ''
}
