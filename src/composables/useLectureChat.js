import { reactive } from 'vue'
import { getLectureChatStatus, askLectureChat } from '../api/acdc'
import { getStoredUser } from '../api/auth'
import { chatHistory } from '../lecture/citation'

// 강의 탭의 화면(목록·상세)을 오가도 대화가 이어지도록 모듈 수준에 둔다. 새로고침하면 사라진다.
export const chat = reactive({ userId: null, messages: [], sending: false, status: null, open: false, jump: 0 })

export const resetChat = () => {
  chat.messages = []
  chat.sending = false
}

export const loadChat = async () => {
  const userId = getStoredUser()?.id ?? null
  if (chat.userId !== userId) {
    chat.userId = userId
    chat.status = null
    chat.open = false
    resetChat()
  }
  try {
    chat.status = await getLectureChatStatus()
  } catch {
    // 상태를 못 읽어도 질문은 보낼 수 있다. 준비가 안 됐으면 서버가 알려 준다.
  }
}

export const sendQuestion = async (text, lectureId) => {
  const question = text.trim()
  if (!question || chat.sending) return
  const history = chatHistory(chat.messages)
  const messages = chat.messages
  messages.push({ role: 'user', text: question })
  chat.sending = true
  try {
    const reply = await askLectureChat({ question, lectureId: lectureId ?? null, history })
    messages.push({ role: 'assistant', ...reply })
  } catch (error) {
    messages.push({ role: 'error', text: error.message || '답변을 받지 못했습니다.', question })
  } finally {
    // 새 대화를 누른 뒤 도착한 응답이 새 대화의 상태를 건드리지 않게 한다
    if (messages === chat.messages) chat.sending = false
  }
}
