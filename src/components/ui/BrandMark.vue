<template>
  <span class="inline-flex items-center" :class="s.gap">
    <svg :width="s.icon" :height="s.icon" viewBox="0 0 64 64" fill="none" aria-hidden="true" class="shrink-0">
      <defs>
        <mask :id="maskId" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect width="64" height="64" fill="#fff" />
          <circle cx="64" cy="64" r="46" fill="#000" />
          <path d="M0 0H64V64H56L0 8Z" fill="#000" />
        </mask>
      </defs>
      <circle cx="32" cy="14" r="14" fill="var(--logo-light, #1d5fbf)" />
      <circle cx="32" cy="32" r="32" fill="var(--logo-dark, #0e2a5a)" :mask="`url(#${maskId})`" />
      <path d="M64 22A42 42 0 0 0 22 64H34A30 30 0 0 1 64 34Z" fill="var(--logo-light, #1d5fbf)" />
      <circle cx="53" cy="53" r="11" fill="var(--logo-dark, #0e2a5a)" />
    </svg>
    <span class="inline-flex flex-col leading-none">
      <span class="font-extrabold tracking-[0.04em] text-ink" :class="s.word">AC<span class="mx-[0.04em] text-[color:var(--logo-light)]">/</span>DC</span>
      <span class="text-muted" :class="s.sub">역량평가 포털</span>
    </span>
  </span>
</template>

<script setup>
import { computed, useId } from 'vue';

// size: sm(시험 상단 바·모바일), md(앱 상단 바), lg(로그인·가입)
const props = defineProps({
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) }
});
const SIZES = {
  sm: { icon: 24, gap: 'gap-1.5', word: 'text-[16px]', sub: 'mt-0.5 text-[12px]' },
  md: { icon: 40, gap: 'gap-2.5', word: 'text-[20px]', sub: 'mt-1 text-[12px]' },
  lg: { icon: 60, gap: 'gap-3.5', word: 'text-[28px]', sub: 'mt-1.5 text-[14px]' }
};
const s = computed(() => SIZES[props.size]);
// 한 페이지에 여러 번 인라인되어도 mask id가 겹치지 않게 인스턴스마다 고유 id를 쓴다.
const maskId = `brand-mask-${useId()}`;
</script>
