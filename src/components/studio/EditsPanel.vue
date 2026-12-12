<template>
  <div class="space-y-4">
    <section class="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-5 shadow-card">
      <div>
        <h3 class="text-[16px] font-semibold text-ink">전체 데이터 백업</h3>
        <p class="field-hint">프로파일·과제·샘플·수정 이력·주제를 JSON 파일 하나로 내려받습니다.</p>
      </div>
      <button type="button" class="btn-2 h-11 px-4 text-[14px] md:h-9" @click="backup">내려받기</button>
    </section>

    <EmptyState v-if="!edits.length" message="기록된 수정이 없습니다. 과제의 자료를 편집해 저장하면 방향과 사유가 여기에 쌓입니다." />
    <template v-else>
      <section class="rounded-card border border-line bg-surface p-5 shadow-card">
        <h3 class="text-[16px] font-semibold text-ink">수정 방향별 횟수</h3>
        <ul class="mt-3 space-y-2">
          <li v-for="[tag, count] in byTag" :key="tag" class="grid grid-cols-[9rem_1fr_2rem] items-center gap-2 text-[13px]">
            <span>{{ tag }}</span>
            <span class="h-2 rounded-full bg-track"><span class="block h-2 rounded-full bg-accent" :style="{ width: `${(count / byTag[0][1]) * 100}%` }"></span></span>
            <span class="text-right tabular-nums">{{ count }}</span>
          </li>
        </ul>
      </section>
      <section class="rounded-card border border-line bg-surface p-5 shadow-card">
        <ul class="divide-y divide-rule">
          <li v-for="e in edits" :key="e.id" class="py-3">
            <div class="text-[14px] text-ink">{{ e.materialName }} · {{ e.direction }}</div>
            <div class="text-[12px] text-muted">{{ fmtDate(e.at) }} · {{ e.beforeChars }}자 → {{ e.afterChars }}자<template v-if="e.reason"> · {{ e.reason }}</template></div>
            <details class="mt-1">
              <summary class="cursor-pointer text-[13px] text-accentInk">변경 전·후</summary>
              <div class="mt-2 grid gap-3 md:grid-cols-2">
                <div><div class="text-[12px] text-muted">전</div><div class="whitespace-pre-wrap text-[13px]">{{ e.before }}</div></div>
                <div><div class="text-[12px] text-muted">후</div><div class="whitespace-pre-wrap text-[13px]">{{ e.after }}</div></div>
              </div>
            </details>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import EmptyState from '../ui/EmptyState.vue';
import { download, studio } from '../../composables/useStudio';
import { fmtDate } from '../../studio/util';

const edits = computed(() => [...studio.edits].sort((a, b) => String(b.at).localeCompare(String(a.at))));
const byTag = computed(() => {
  const counts = new Map();
  for (const e of studio.edits) for (const tag of String(e.direction).split(', ')) counts.set(tag, (counts.get(tag) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
});

const backup = () => {
  const { profiles, tasks, samples, edits: records, topics } = studio;
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  download(JSON.stringify({ profiles, tasks, samples, edits: records, topics }, null, 2), `과제설계실_백업_${stamp}.json`);
};
</script>
