<template>
  <div
    class="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line shadow-card md:[grid-template-columns:repeat(var(--n),minmax(0,1fr))]"
    :style="{ '--n': items.length }"
  >
    <div
      v-for="(item, i) in items"
      :key="item.label"
      class="bg-surface px-4 py-4 md:px-6"
      :class="items.length % 2 === 1 && i === items.length - 1 ? 'col-span-2 md:col-span-1' : ''"
    >
      <div class="text-[12px] text-muted">{{ item.label }}</div>
      <!-- 수는 700 굵기의 본문색. 0도 흐리게 하지 않고 미확인(–)만 faint로 둔다. -->
      <div class="mt-1 text-[36px] font-bold leading-10 tracking-[-0.02em] tabular-nums"
           :class="item.value === '–' ? 'text-faint' : 'text-ink'">
        {{ item.value }}<span v-if="item.suffix" class="ml-1 text-[14px] font-normal text-muted">{{ item.suffix }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  items: { type: Array, required: true }
});
</script>
