<template>
  <div class="space-y-4">
    <div v-if="groups.length" class="grid gap-3 lg:grid-cols-3">
      <div v-for="g in groups" :key="g.key" class="rounded-control bg-ground px-3 py-3">
        <h4 class="text-[14px] font-semibold" :class="g.tone"><span aria-hidden="true">{{ g.mark }}</span> {{ g.label }}</h4>
        <ul class="mt-1.5 list-disc space-y-1 pl-4 text-[14px] leading-6 text-ink">
          <li v-for="(item, i) in g.items" :key="i">{{ item }}</li>
        </ul>
      </div>
    </div>

    <div v-if="analysis.elements.length">
      <h4 class="mb-1.5 text-[14px] font-medium text-muted">하위요소</h4>
      <ul class="divide-y divide-rule">
        <li v-for="el in analysis.elements" :key="el.name" class="py-2 text-[14px] leading-6">
          <div class="flex flex-wrap items-baseline justify-between gap-x-3">
            <span class="font-medium text-ink">{{ el.name }}</span>
            <span class="text-[12px]" :class="COVERAGE[el.coverage].tone"><span aria-hidden="true">{{ COVERAGE[el.coverage].mark }}</span> {{ COVERAGE[el.coverage].label }}</span>
          </div>
          <p v-if="el.comment" class="text-muted">{{ el.comment }}</p>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { COVERAGE } from '../../composables/report';

// analysis: readAnalysis()가 만든 값
const props = defineProps({ analysis: { type: Object, required: true } });

const groups = computed(() =>
  [
    { key: 'strengths', label: '강점', mark: '＋', tone: 'text-positive' },
    { key: 'improvements', label: '보완점', mark: '△', tone: 'text-warning' },
    { key: 'suggestions', label: '개발 제안', mark: '→', tone: 'text-accentInk' }
  ]
    .map((g) => ({ ...g, items: props.analysis[g.key] }))
    .filter((g) => g.items.length)
);
</script>
