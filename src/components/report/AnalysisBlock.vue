<template>
  <div class="space-y-5">
    <section v-for="g in groups" :key="g.key">
      <h4 class="mb-2 text-[14px] font-semibold" :class="g.tone"><span aria-hidden="true">{{ g.mark }}</span> {{ g.label }}</h4>
      <ul class="space-y-3">
        <li v-for="(item, i) in g.items" :key="i" class="rounded-control bg-ground px-4 py-3">
          <p class="text-[14px] font-semibold leading-6 text-ink">{{ item.point }}</p>
          <dl class="mt-1.5 grid gap-x-3 gap-y-1.5 text-[14px] leading-6 sm:grid-cols-[72px_minmax(0,1fr)]">
            <template v-if="item.quote">
              <dt class="text-muted">내 답안</dt>
              <dd class="whitespace-pre-wrap border-l-2 border-line pl-3 text-ink">“{{ item.quote }}”</dd>
            </template>
            <template v-if="item.why">
              <dt class="text-muted">{{ g.why }}</dt>
              <dd class="text-ink">{{ item.why }}</dd>
            </template>
            <template v-if="item.how">
              <dt class="text-muted">이렇게</dt>
              <dd class="text-ink">{{ item.how }}</dd>
            </template>
            <template v-if="item.example">
              <dt class="text-muted">예시</dt>
              <dd class="whitespace-pre-wrap rounded-control border border-dashed border-dash bg-surface px-3 py-1.5 text-ink">{{ item.example }}</dd>
            </template>
          </dl>
        </li>
      </ul>
    </section>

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
    { key: 'strengths', label: '강점', mark: '＋', tone: 'text-positive', why: '왜 강점' },
    { key: 'improvements', label: '보완할 점', mark: '△', tone: 'text-warning', why: '왜 부족' }
  ]
    .map((g) => ({ ...g, items: props.analysis[g.key] }))
    .filter((g) => g.items.length)
);
</script>
