import { onBeforeUnmount, ref } from 'vue'
import { getSpeech } from '../api/acdc'

/**
 * 상대역 대사를 서버가 만든 음성으로 읽는다. speaking은 입 모양에 쓴다.
 * 음성을 받지 못하거나 재생이 막히면 글자 수에 비례한 시간만 입을 움직인다(면담은 글자로 이어진다).
 */
export function useCounterpartVoice(sessionId) {
  const speaking = ref(false)
  let audio = null
  let url = null
  let timer = null
  let turn = 0

  const stop = () => {
    turn += 1
    clearTimeout(timer)
    audio?.pause()
    audio = null
    if (url) URL.revokeObjectURL(url)
    url = null
    speaking.value = false
  }

  const speak = async (text) => {
    stop()
    if (!text) return
    const current = turn
    try {
      const blob = await getSpeech(sessionId, text)
      if (current !== turn) return
      url = URL.createObjectURL(blob)
      audio = new Audio(url)
      const finish = () => current === turn && stop() // 앞선 음성의 늦은 신호가 새 음성을 끊지 않게 한다
      audio.onended = finish
      audio.onerror = finish
      await audio.play()
      if (current !== turn) return
      speaking.value = true
      // 끝났다는 신호가 오지 않아도 입이 계속 움직이지 않게 한다
      if (Number.isFinite(audio.duration)) timer = setTimeout(stop, (audio.duration + 3) * 1000)
    } catch {
      if (current !== turn) return
      speaking.value = true
      timer = setTimeout(stop, Math.max(1200, text.length * 60))
    }
  }

  onBeforeUnmount(stop)

  return { speaking, speak, stop }
}
