<template>
  <section class="rounded-card border border-line bg-surface p-5 shadow-card">
    <h3 class="text-[16px] font-semibold text-ink">설계 검증</h3>
    <ul class="mt-3 space-y-2">
      <li v-for="(f, i) in findings" :key="i" class="flex gap-2 text-[14px]">
        <StatusPill class="h-fit shrink-0" :tone="TONE[f.level]" :label="LABEL[f.level]" />
        <div class="min-w-0"><div class="font-medium text-ink">{{ f.title }}</div><div class="text-[13px] text-muted">{{ f.detail }}</div></div>
      </li>
    </ul>

    <div class="mt-4 border-t border-rule pt-3">
      <button type="button" class="btn-2 h-11 px-4 text-[14px] md:h-9" :disabled="studio.busy.numbers" @click="checkNumbers">{{ studio.busy.numbers ? '대조 중…' : '수치 정합성 검사' }}</button>
      <p v-if="numbers && !numbers.length" class="mt-2 text-[13px] text-positive">자료 간 어긋나는 수치를 찾지 못했습니다.</p>
      <ul v-else-if="numbers" class="mt-2 space-y-1 text-[13px]">
        <li v-for="(x, i) in numbers" :key="i"><span class="font-medium text-warning">{{ x.issue }}</span> — {{ x.detail }}<template v-if="x.where"> ({{ x.where }})</template></li>
      </ul>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import StatusPill from '../ui/StatusPill.vue';
import { generate } from '../../api/studio';
import { run, studio } from '../../composables/useStudio';
import { runChecks } from '../../studio/checks';
import { numbersInput } from '../../studio/workflow';

const props = defineProps({ task: { type: Object, required: true }, profile: { type: Object, required: true } });

const TONE = { ok: 'positive', warn: 'warning', crit: 'negative' };
const LABEL = { ok: '통과', warn: '확인', crit: '수정' };
const findings = computed(() => runChecks(props.task, props.profile));
const numbers = ref(null);

const checkNumbers = () => run('numbers', async () => {
  const input = numbersInput(props.task);
  if (!input.materials) throw new Error('자료 본문을 먼저 작성해 주세요.');
  numbers.value = await generate('check-numbers', input);
});
</script>
