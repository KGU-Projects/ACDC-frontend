<template>
  <!-- 버튼이 화면 아래쪽에 있어도 보이도록 오른쪽 위에 고정한다 -->
  <Teleport to="body">
    <div class="pointer-events-none fixed right-4 top-20 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      <div v-if="studio.error" role="alert" class="toast border-warning bg-warningBg text-warning">
        <p class="min-w-0 flex-1">{{ studio.error }}</p>
        <button type="button" class="toast-close" aria-label="알림 닫기" @click="studio.error = ''"><AppIcon name="close" :size="14" /></button>
      </div>
      <div v-if="studio.notice" role="status" class="toast border-line bg-surface text-ink">
        <p class="min-w-0 flex-1">{{ studio.notice }}</p>
        <button type="button" class="toast-close" aria-label="알림 닫기" @click="studio.notice = ''"><AppIcon name="close" :size="14" /></button>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, watch } from 'vue';
import AppIcon from '../ui/AppIcon.vue';
import { studio } from '../../composables/useStudio';

// 안내는 잠시 뒤 사라지고, 오류는 읽고 닫을 때까지 남긴다
let timer = null;
watch(
  () => studio.notice,
  (notice) => {
    clearTimeout(timer);
    if (notice) timer = setTimeout(() => { studio.notice = ''; }, 4000);
  },
  { immediate: true }
);
onBeforeUnmount(() => clearTimeout(timer));
</script>

<style scoped>
.toast {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 8px 10px 14px;
  border-width: 1px;
  border-radius: 8px;
  box-shadow: var(--shadow-modal);
  font-size: 14px;
  pointer-events: auto;
}
.toast-close {
  display: flex;
  height: 24px;
  width: 24px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
}
</style>
