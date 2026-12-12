<template>
  <!-- 상세 화면에는 옆자리 패널이 있어, 목록 화면에서만 쓰는 떠 있는 버튼 -->
  <Teleport to="body">
    <div v-if="chat.open" class="fixed inset-0 z-50 p-2 sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[min(640px,calc(100vh-6rem))] sm:w-[400px] sm:p-0" @keydown.esc="chat.open = false">
      <LectureChatPanel class="chat-pop !shadow-modal" closable @close="chat.open = false" @jump="chat.open = false" />
    </div>
    <button v-else type="button" class="fixed right-4 z-30 flex h-14 items-center gap-2.5 rounded-full bg-primary pl-4 pr-5 text-[14px] font-semibold text-onPrimary shadow-modal hover:bg-primaryHover" :class="raised ? 'bottom-44' : 'bottom-4'" @click="chat.open = true">
      <AppIcon name="chat" :size="20" />
      강의에 질문하기
    </button>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import LectureChatPanel from './LectureChatPanel.vue';
import { chat } from '../../composables/useLectureChat';
import { useUploads } from '../../composables/useUploads';

// 업로드 진행 카드(오른쪽 아래)를 가리지 않는다
const uploads = useUploads();
const raised = computed(() => uploads.state.items.length > 0);
</script>

<style scoped>
.chat-pop { animation: pop 0.18s ease-out; transform-origin: bottom right; }
@keyframes pop {
  from { opacity: 0; transform: scale(0.96) translateY(8px); }
}
@media (prefers-reduced-motion: reduce) {
  .chat-pop { animation: none; }
}
</style>
