<template>
  <div v-if="items.length" class="fixed bottom-4 right-4 z-40 w-[min(92vw,340px)] space-y-2" aria-live="polite">
    <div v-for="t in items" :key="t.id" class="rounded-card border border-line bg-surface p-3 shadow-sm">
      <div class="flex items-start justify-between gap-2">
        <p class="min-w-0 truncate text-[13px] font-medium text-ink">{{ t.kind === 'lecture' ? '강의' : '면담 영상' }} · {{ t.label }}</p>
        <button v-if="t.status === 'done' || t.status === 'canceled'" type="button" class="shrink-0 text-[12px] text-muted hover:text-ink" aria-label="닫기" @click="uploads.dismiss(t.id)">닫기</button>
      </div>
      <p class="mt-1 text-[12px]" :class="t.status === 'failed' ? 'text-negative' : 'text-muted'" :role="t.status === 'failed' ? 'alert' : undefined">{{ statusText(t) }}</p>
      <div v-if="active(t)" class="mt-2 h-1.5 overflow-hidden rounded-chip bg-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(t.progress * 100)" aria-label="업로드 진행률">
        <div class="h-full bg-accent transition-[width] duration-200" :style="{ width: `${Math.round(t.progress * 100)}%` }"></div>
      </div>
      <div v-if="active(t) || t.status === 'failed'" class="mt-2 flex gap-2">
        <button v-if="t.status === 'failed' && !t.code" type="button" class="h-8 rounded-control bg-primary px-3 text-[12px] font-medium text-white hover:bg-primaryHover" @click="uploads.retry(t.id)">다시 시도</button>
        <button type="button" class="h-8 rounded-control btn-2 px-3 text-[12px] font-medium text-ink" @click="uploads.cancel(t.id)">취소</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { isActive } from '../composables/uploadManager';
import { useUploads } from '../composables/useUploads';

// 어느 화면에 있든 진행 중인 업로드를 보여 주고, 실패하면 다시 시도·취소할 수 있게 한다.
const uploads = useUploads();
const items = computed(() => uploads.state.items);
const active = isActive;
const pct = (t) => `${Math.round(t.progress * 100)}%`;
const statusText = (t) => {
  switch (t.status) {
    case 'preparing': return '업로드 준비 중';
    case 'uploading': return `업로드 중 ${pct(t)} · 창을 닫지 마세요.`;
    case 'retrying': return t.note || `연결이 불안정해 다시 시도합니다 (${t.attempt}/3)`;
    case 'finishing': return '마무리 중';
    case 'done': return '업로드를 마쳤습니다.';
    case 'canceled': return '업로드를 취소했습니다.';
    default: return t.error || '업로드하지 못했습니다.';
  }
};
</script>
