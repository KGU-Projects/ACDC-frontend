<template>
  <section class="rounded-card border border-line bg-surface p-5 shadow-card">
    <h3 class="text-[16px] font-semibold text-ink">평가 과제로 등록</h3>
    <p class="field-hint">등록하면 나만 볼 수 있는 상태로 시작합니다. 직접 풀어 본 뒤 공개할 수 있고, 만든 과제는 연습 모드로만 풉니다.</p>

    <fieldset class="mt-3">
      <legend class="field-label">해결과제 (답안을 써야 하는 단위)</legend>
      <div v-for="(item, i) in items" :key="i" class="mb-2 flex gap-2">
        <span class="w-6 shrink-0 pt-2 text-[14px] text-muted">{{ i + 1 }}</span>
        <input v-model="item.title" class="field-input" :aria-label="`해결과제 ${i + 1}`" />
        <button type="button" class="btn-2 h-10 shrink-0 px-3 text-[13px]" @click="items.splice(i, 1)">빼기</button>
      </div>
      <button type="button" class="btn-2 h-9 px-3 text-[13px]" @click="items.push({ title: '', problemIds: [] })">해결과제 추가</button>
    </fieldset>

    <p v-if="!ready" class="mt-3 text-[13px] text-warning">모든 자료의 본문을 작성해야 등록할 수 있습니다.</p>
    <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
      <button type="button" class="h-11 rounded-control bg-primary px-4 text-[14px] font-medium text-onPrimary hover:bg-primaryHover disabled:opacity-50 md:h-9" :disabled="!ready || studio.busy[key]" @click="register">
        {{ studio.busy[key] ? '채점 기준 만들고 등록 중…' : scenario ? '바뀐 내용으로 다시 등록' : '등록하기' }}
      </button>
      <template v-if="scenario">
        <button type="button" class="btn-2 h-11 px-4 text-[14px] md:h-9" :disabled="starting" @click="solve">직접 풀어 보기</button>
        <button type="button" class="btn-2 h-11 px-4 text-[14px] md:h-9" :disabled="studio.busy[key]" @click="toggle">{{ scenario.published ? '비공개로 전환' : '모두에게 공개' }}</button>
        <span class="text-[13px] text-muted">{{ scenario.published ? '공개 중' : '나만 보기' }} · {{ scenario.title }}</span>
      </template>
    </div>
    <p v-if="errorMessage" role="alert" class="mt-2 text-[13px] text-negative">{{ errorMessage }}</p>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { generate, registerScenario, setPublished } from '../../api/studio';
import { note, reloadScenarios, run, saveDoc, studio } from '../../composables/useStudio';
import { useSessions } from '../../composables/useSessions';
import { rubricInput, solutionTaskCandidates } from '../../studio/workflow';

const props = defineProps({ task: { type: Object, required: true }, profile: { type: Object, required: true } });
const { starting, errorMessage, start } = useSessions();

const items = ref(solutionTaskCandidates(props.task.spec).map((t) => ({ ...t })));
const key = computed(() => `register:${props.task.id}`);
const scenario = computed(() => studio.scenarios.find((s) => s.taskId === props.task.id));
const ready = computed(() => props.task.materials.length > 0 && props.task.materials.every((m) => m.body?.trim()));

const register = () => run(key.value, async () => {
  const solutionTasks = items.value.filter((t) => t.title.trim());
  if (!solutionTasks.length) throw new Error('해결과제를 하나 이상 적어 주세요.');
  if (!props.profile.competencies.length) throw new Error('프로파일의 역량 사전이 비어 있습니다.');
  await saveDoc('tasks', props.task);
  const rubric = await generate('rubric', rubricInput(props.task, props.profile, solutionTasks));
  await registerScenario({ taskId: props.task.id, rubric, solutionTasks });
  await reloadScenarios();
  note('등록했습니다.');
});

const toggle = () => {
  const next = !scenario.value.published;
  if (next && !window.confirm('다른 사용자도 이 과제를 풀 수 있게 됩니다. 공개할까요?')) return;
  run(key.value, async () => {
    await setPublished(scenario.value.id, next);
    await reloadScenarios();
  });
};

const solve = () => start({ id: scenario.value.id, type: 'IN_BASKET' }, 'PRACTICE');
</script>
