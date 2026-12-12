<template>
  <section class="flex h-full min-h-0 flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card" aria-label="강의 챗봇">
    <header class="flex shrink-0 items-center gap-3 bg-navy px-4 py-3 text-onNavy">
      <span class="flex h-9 w-9 items-center justify-center rounded-full bg-navyBtnBg text-navyBtnFg" aria-hidden="true"><AppIcon name="chat" :size="18" /></span>
      <div class="min-w-0 flex-1">
        <h2 class="text-[14px] font-semibold leading-tight">강의 도우미</h2>
        <p class="text-[12px] text-onNavyMuted">{{ coverage }}</p>
      </div>
      <button v-if="chat.messages.length" type="button" class="head-btn" aria-label="새 대화" title="새 대화" @click="resetChat"><AppIcon name="refresh" :size="16" /></button>
      <button v-if="closable" type="button" class="head-btn" aria-label="챗봇 닫기" @click="$emit('close')"><AppIcon name="close" :size="16" /></button>
    </header>

    <div ref="scroller" class="relative min-h-0 flex-1 space-y-4 overflow-y-auto bg-ground px-3 py-4" role="log" aria-live="polite">
      <div v-if="!chat.messages.length" class="px-1">
        <template v-if="ready">
          <p class="text-[16px] font-semibold leading-snug text-ink">강의에서 궁금한 것을<br />물어보세요</p>
          <p class="mt-1.5 text-[12px] leading-5 text-muted">강의에 있는 내용은 어느 강의 몇 분 부근인지 알려 드리고, 없는 내용은 일반 지식이라고 표시합니다.</p>
          <ul class="mt-4 space-y-2">
            <li v-for="q in suggestions" :key="q">
              <button type="button" class="w-full rounded-control border border-line bg-surface px-3 py-2 text-left text-[14px] text-ink hover:border-accentLine hover:bg-accentTint" @click="send(q)">{{ q }}</button>
            </li>
          </ul>
        </template>
        <template v-else>
          <p class="text-[14px] leading-6 text-ink">아직 강의 자막이 준비되지 않아 답할 수 없습니다.</p>
          <RouterLink v-if="isFt" to="/admin/lectures" class="link-text mt-2 inline-block text-[14px]">강의 관리에서 자막 만들기</RouterLink>
        </template>
      </div>

      <template v-for="(m, i) in chat.messages" :key="i">
        <div v-if="m.role === 'user'" class="flex justify-end" data-msg>
          <p class="max-w-[85%] whitespace-pre-wrap break-words rounded-[14px] rounded-br-[4px] bg-primary px-3.5 py-2 text-[14px] leading-6 text-onPrimary">{{ m.text }}</p>
        </div>

        <div v-else-if="m.role === 'assistant'" class="space-y-2" data-msg>
          <div v-if="m.lectureAnswer" class="rounded-[14px] rounded-tl-[4px] border border-line bg-surface px-3.5 py-3 shadow-card">
            <p class="whitespace-pre-wrap break-words text-[14px] leading-6 text-ink">{{ m.lectureAnswer }}</p>
            <ul class="mt-3 space-y-1.5" aria-label="근거 강의">
              <li v-for="s in m.sources" :key="`${s.lectureId}-${s.startSec}`"><SourceTimeline :source="s" @jump="$emit('jump')" /></li>
            </ul>
          </div>
          <div v-if="m.generalAnswer" class="rounded-[14px] rounded-tl-[4px] border border-dashed border-dash px-3.5 py-3">
            <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-5 text-muted">
              <span class="rounded-chip bg-warningBg px-1.5 font-semibold text-warning">일반 지식</span>
              {{ generalNotice(m) }}
            </p>
            <p class="mt-2 whitespace-pre-wrap break-words text-[14px] leading-6 text-ink">{{ m.generalAnswer }}</p>
          </div>
        </div>

        <div v-else class="rounded-control bg-warningBg px-3 py-2 text-[14px] text-warning" role="alert" data-msg>
          <p>{{ m.text }}</p>
          <button type="button" class="mt-1 font-medium underline underline-offset-2" :disabled="chat.sending" @click="send(m.question)">다시 보내기</button>
        </div>
      </template>

      <div v-if="chat.sending" class="flex w-fit items-center gap-1.5 rounded-[14px] rounded-tl-[4px] border border-line bg-surface px-4 py-3.5" role="status" aria-label="답변을 만드는 중">
        <span class="typing"></span><span class="typing"></span><span class="typing"></span>
      </div>
    </div>

    <form class="flex shrink-0 items-end gap-2 border-t border-line bg-surface p-3" @submit.prevent="send(draft)">
      <label class="sr-only" :for="inputId">강의에 대한 질문</label>
      <textarea :id="inputId" ref="input" v-model="draft" rows="1" maxlength="500" :disabled="!ready" :placeholder="ready ? '질문을 입력하세요' : '자막 준비 중'"
        class="max-h-28 min-h-[40px] flex-1 resize-none rounded-[20px] border border-control bg-surface px-4 py-2 text-[14px] leading-6 text-ink focus-visible:border-accent disabled:bg-ground"
        @keydown.enter="onEnter" @input="grow"></textarea>
      <button type="submit" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-onPrimary hover:bg-primaryHover disabled:opacity-40" aria-label="보내기" :disabled="!ready || chat.sending || !draft.trim()"><AppIcon name="send" :size="17" /></button>
    </form>
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue';
import { RouterLink } from 'vue-router';
import AppIcon from '../ui/AppIcon.vue';
import SourceTimeline from './SourceTimeline.vue';
import { getStoredUser } from '../../api/auth';
import { chat, loadChat, resetChat, sendQuestion } from '../../composables/useLectureChat';

const props = defineProps({
  lectureId: { type: Number, default: null },
  closable: { type: Boolean, default: false }
});
defineEmits(['close', 'jump']);

const inputId = useId();
const draft = ref('');
const input = ref(null);
const scroller = ref(null);
const isFt = getStoredUser()?.role === 'FT';

const ready = computed(() => !chat.status || chat.status.ready > 0);
const coverage = computed(() => (chat.status ? `강의 ${chat.status.total}개 중 ${chat.status.ready}개의 자막으로 답합니다` : '강의 내용으로 답합니다'));
// 자막이 일부 강의에만 있으면 "강의에 없다"고 단정하지 않는다
const partial = computed(() => Boolean(chat.status && chat.status.ready < chat.status.total));
const generalNotice = (message) => {
  if (partial.value) return message.lectureAnswer ? '아래 내용은 자막이 준비된 강의에서 찾지 못했습니다.' : '자막이 준비된 강의에서는 찾지 못했습니다.';
  return message.lectureAnswer ? '아래 내용은 강의에 없습니다.' : '강의에서는 다루지 않은 내용으로 보입니다.';
};
const suggestions = computed(() => [
  props.lectureId ? '이 강의의 핵심만 정리해 주세요' : '역량평가와 역량개발교육은 어떻게 다른가요?',
  'BEI는 어떻게 진행하나요?',
  '퍼실리테이터는 어떤 역할을 하나요?'
]);

const grow = () => {
  const el = input.value;
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight + 2}px`;
};

const send = async (text) => {
  if (!ready.value || chat.sending || !text.trim()) return;
  if (text === draft.value) {
    draft.value = '';
    nextTick(grow);
  }
  await sendQuestion(text, props.lectureId);
};

// 한글 조합 중의 Enter는 글자 확정이라 보내지 않는다
const onEnter = (event) => {
  if (event.shiftKey || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  send(draft.value);
};

// 새 답은 첫 줄부터 읽을 수 있게 그 머리로, 내 질문은 맨 아래로 맞춘다
const follow = async () => {
  await nextTick();
  const box = scroller.value;
  if (!box) return;
  const items = box.querySelectorAll('[data-msg]');
  const last = items[items.length - 1];
  const isAnswer = chat.messages.at(-1)?.role === 'assistant';
  box.scrollTop = isAnswer && last && !chat.sending ? last.offsetTop - 12 : box.scrollHeight;
};
watch(() => [chat.messages.length, chat.sending], follow);

onMounted(() => {
  loadChat();
  follow();
});
</script>

<style scoped>
.head-btn {
  display: flex;
  height: 32px;
  width: 32px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
}
.head-btn:hover { background: rgba(255, 255, 255, 0.14); }
.typing {
  height: 6px;
  width: 6px;
  border-radius: 9999px;
  background: var(--accent);
  animation: typing 1.1s ease-in-out infinite;
}
.typing:nth-child(2) { animation-delay: 0.15s; }
.typing:nth-child(3) { animation-delay: 0.3s; }
@keyframes typing {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
  30% { transform: translateY(-4px); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .typing { animation: none; }
}
</style>
