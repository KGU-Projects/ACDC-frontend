<template>
  <div class="min-w-0 space-y-4">
    <form class="rounded-card border border-line bg-surface p-5 shadow-card" @submit.prevent="makeSpec">
      <div class="grid gap-3 sm:grid-cols-2">
        <label><span class="field-label">기관 프로파일</span>
          <select v-model="task.profileId" class="field-input" @change="save"><option v-for="p in studio.profiles" :key="p.id" :value="p.id">{{ p.name }}</option></select>
        </label>
        <label><span class="field-label">과제 제목</span><input v-model="task.title" class="field-input" placeholder="비워 두면 명세에서 정합니다" @change="save" /></label>
        <label class="sm:col-span-2"><span class="field-label">주제</span><input v-model="task.request.topic" class="field-input" @change="save" /></label>
        <label><span class="field-label">대상 직급</span><input v-model="task.request.grade" class="field-input" @change="save" /></label>
        <label><span class="field-label">난도</span>
          <select v-model="task.request.difficulty" class="field-input" @change="save"><option>쉬움</option><option>보통</option><option>어려움</option></select>
        </label>
        <label><span class="field-label">작성 시간(분)</span><input v-model.number="task.request.minutes" type="number" min="10" max="600" class="field-input" @change="save" /></label>
        <label class="sm:col-span-2"><span class="field-label">추가 요구</span><textarea v-model="task.request.note" rows="3" class="field-input h-auto py-2" @change="save"></textarea></label>
      </div>
      <p class="field-hint">지금은 서류함 과제만 만듭니다.</p>
      <div class="mt-4 flex flex-wrap justify-end gap-2 border-t border-rule pt-4">
        <button type="button" class="btn-2 h-11 px-4 text-[14px] md:h-9" @click="emit('duplicate', task)">복제</button>
        <button type="button" class="btn-2 h-11 px-4 text-[14px] md:h-9" @click="remove">삭제</button>
        <button type="submit" class="h-11 rounded-control bg-primary px-5 text-[14px] font-medium text-onPrimary hover:bg-primaryHover disabled:opacity-50 md:h-9" :disabled="studio.busy[key('spec')]">{{ studio.busy[key('spec')] ? '설계 중… (1분 안팎)' : task.spec ? '설계명세 다시 만들기' : '설계명세 만들기' }}</button>
      </div>
    </form>

    <template v-if="task.spec">
      <section class="rounded-card border border-line bg-surface p-5 shadow-card">
        <h3 class="text-[16px] font-semibold text-ink">설계명세</h3>
        <p class="mt-2 text-[14px] text-ink">{{ sit.org }} · {{ sit.role }} · {{ sit.date }}</p>
        <p class="mt-1 text-[14px] text-muted">{{ sit.why_now }}</p>
        <div class="mt-3 overflow-x-auto">
          <table class="w-full text-[13px]">
            <thead><tr class="text-left text-muted"><th class="py-1 pr-3 font-medium">안건</th><th class="py-1 pr-3 font-medium">요약</th><th class="py-1 font-medium">기한</th></tr></thead>
            <tbody>
              <tr v-for="q in task.spec.problems || []" :key="q.id" class="border-t border-rule align-top">
                <td class="py-1 pr-3">{{ q.id }}. {{ q.title }}<span v-if="q.irreversible" class="text-warning"> · 불가역</span><span v-if="q.distractor" class="text-muted"> · 저순위</span></td>
                <td class="py-1 pr-3">{{ q.summary }}</td>
                <td class="py-1">{{ q.deadline }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul class="mt-3 space-y-1 text-[13px]">
          <li v-for="(s, i) in task.spec.stakeholders || []" :key="i"><span class="font-medium">{{ s.name }}</span> — {{ s.demand }}</li>
        </ul>
      </section>

      <MaterialsSection :task="task" :profile="profile" @save="save" />
      <ChecksSection :task="task" :profile="profile" />
      <ExportSection :task="task" :profile="profile" @save="save" />
      <RegisterSection :task="task" :profile="profile" @save="save" />
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import MaterialsSection from './MaterialsSection.vue';
import ChecksSection from './ChecksSection.vue';
import ExportSection from './ExportSection.vue';
import RegisterSection from './RegisterSection.vue';
import { generate } from '../../api/studio';
import { note, reloadScenarios, removeDoc, run, saveDoc, studio } from '../../composables/useStudio';
import { applySpec, specInput } from '../../studio/workflow';

const props = defineProps({ taskId: { type: String, required: true } });
const emit = defineEmits(['duplicate']);
const router = useRouter();

// 목록의 객체를 그대로 고친다. 생성 중에 다른 과제로 옮겨도 결과가 같은 객체에 남는다
const task = computed(() => studio.tasks.find((t) => t.id === props.taskId));
const profile = computed(() => studio.profiles.find((p) => p.id === task.value.profileId) || studio.profiles[0]);
const sit = computed(() => task.value.spec?.situation || {});
const key = (name) => `${name}:${props.taskId}`;

const save = () => saveDoc('tasks', task.value).catch((error) => {
  studio.error = error.message || '저장하지 못했습니다.';
});

const makeSpec = () => {
  if (!task.value.request.topic.trim()) {
    studio.error = '주제를 입력해 주세요.';
    return;
  }
  if ((task.value.materials || []).some((m) => m.body) && !window.confirm('설계명세를 다시 만들면 작성한 자료 본문이 사라집니다. 계속할까요?')) return;
  const target = task.value;
  run(key('spec'), async () => {
    const spec = await generate('spec', specInput(studio.samples, target, profile.value));
    applySpec(target, spec);
    await saveDoc('tasks', target);
    note('설계명세를 만들었습니다.');
  });
};

const remove = () => {
  if (!window.confirm('과제를 지울까요? 등록한 과제도 목록에서 사라집니다.')) return;
  run(key('remove'), async () => {
    router.replace({ query: { tab: 'tasks' } });
    await removeDoc('tasks', props.taskId);
    await reloadScenarios();
  });
};
</script>
