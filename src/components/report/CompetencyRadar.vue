<template>
  <svg :viewBox="`0 0 ${W} ${H}`" class="mx-auto block w-full max-w-[420px]" role="img" :aria-label="summary">
    <polygon v-for="n in 5" :key="n" :points="ring(n)" fill="none" stroke="var(--line)" stroke-width="1" />
    <line v-for="(p, i) in outer" :key="`axis-${i}`" :x1="CENTER.x" :y1="CENTER.y" :x2="p.x" :y2="p.y" stroke="var(--line)" stroke-width="1" />
    <polygon :points="join(points)" fill="var(--accent)" fill-opacity="0.16" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" />
    <circle v-for="(p, i) in points" :key="`dot-${i}`" :cx="p.x" :cy="p.y" r="4" fill="var(--accent)" stroke="var(--surface)" stroke-width="2">
      <title>{{ items[i].name }} {{ items[i].score }}점</title>
    </circle>
    <text v-for="(p, i) in labels" :key="`label-${i}`" :x="p.x" :y="p.y" :text-anchor="p.anchor" dominant-baseline="middle" class="fill-ink text-[12px]">
      {{ items[i].name }} <tspan class="font-semibold tabular-nums">{{ items[i].score }}</tspan>
    </text>
  </svg>
</template>

<script setup>
import { computed } from 'vue';
import { radarPoints } from '../../composables/report';

// items: [{ name, score }] 3개 이상
const props = defineProps({ items: { type: Array, required: true } });

const W = 420;
const H = 280;
const RADIUS = 96;
const CENTER = { x: W / 2, y: H / 2 };

const join = (list) => list.map((p) => `${p.x},${p.y}`).join(' ');
const full = computed(() => props.items.map(() => 5));
const outer = computed(() => radarPoints(full.value, RADIUS, CENTER));
const ring = (n) => join(radarPoints(props.items.map(() => n), RADIUS, CENTER));
const points = computed(() => radarPoints(props.items.map((i) => i.score), RADIUS, CENTER));
const labels = computed(() =>
  radarPoints(full.value, RADIUS + 18, CENTER).map((p) => ({
    ...p,
    anchor: Math.abs(p.x - CENTER.x) < 8 ? 'middle' : p.x > CENTER.x ? 'start' : 'end'
  }))
);
const summary = computed(() => `역량별 점수: ${props.items.map((i) => `${i.name} ${i.score}점`).join(', ')} (5점 만점)`);
</script>
