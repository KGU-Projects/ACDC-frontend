<template>
  <EmptyState v-if="!studio.profiles.length" message="먼저 기관 프로파일을 만들어 주세요." />
  <div v-else class="space-y-4">
    <form class="rounded-card border border-line bg-surface p-5 shadow-card" @submit.prevent="suggest">
      <div class="grid gap-3 sm:grid-cols-3">
        <label><span class="field-label">기관 프로파일</span>
          <select v-model="profileId" class="field-input"><option v-for="p in studio.profiles" :key="p.id" :value="p.id">{{ p.name }}</option></select>
        </label>
        <label><span class="field-label">대상 직급</span><input v-model="opt.grade" class="field-input" /></label>
        <label><span class="field-label">난도</span>
          <select v-model="opt.difficulty" class="field-input"><option>쉬움</option><option>보통</option><option>어려움</option></select>
        </label>
      </div>
      <label class="mt-3 block"><span class="field-label">소재 (선택)</span><textarea v-model="opt.source" rows="4" class="field-input h-auto py-2" placeholder="기사·업무계획 등을 붙여넣으면 거기에서 출발합니다."></textarea></label>
      <div class="mt-3 flex justify-end">
        <button type="submit" class="h-11 rounded-control bg-primary px-5 text-[14px] font-medium text-onPrimary hover:bg-primaryHover disabled:opacity-50 md:h-9" :disabled="studio.busy.topics">{{ studio.busy.topics ? '주제를 뽑는 중…' : '주제 제안받기' }}</button>
      </div>
    </form>

    <div class="grid gap-4 md:grid-cols-2">
      <article v-for="(c, i) in record?.candidates || []" :key="i" class="flex flex-col rounded-card border border-line bg-surface p-5 shadow-card">
        <h3 class="text-[16px] font-semibold text-ink">{{ c.topic }}</h3>
        <p class="mt-2 text-[14px] text-muted">{{ c.background }}</p>
        <p class="mt-2 text-[14px] text-ink">충돌: {{ c.conflict }}</p>
        <p class="mt-2 text-[12px] text-muted">{{ [c.difficulty, ...(c.competencies || [])].filter(Boolean).join(' · ') }}</p>
        <p v-if="c.caution" class="mt-1 text-[12px] text-warning">주의: {{ c.caution }}</p>
        <div class="mt-auto flex justify-end pt-3">
          <button type="button" class="btn-2 h-9 px-3 text-[13px]" @click="makeTask(c)">이 주제로 과제 만들기</button>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import EmptyState from '../ui/EmptyState.vue';
import { generate } from '../../api/studio';
import { run, saveDoc, studio } from '../../composables/useStudio';
import { blankTask } from '../../studio/models';
import { clip, nowISO } from '../../studio/util';
import { topicsInput } from '../../studio/workflow';

const router = useRouter();
const profileId = ref(studio.profiles[0]?.id || '');
const opt = reactive({ method: '서류함', grade: '', difficulty: '보통', source: '' });
const record = computed(() => studio.topics.find((t) => t.id === profileId.value));

const suggest = () => run('topics', async () => {
  const profile = studio.profiles.find((p) => p.id === profileId.value);
  const past = studio.tasks.filter((t) => t.profileId === profile.id).map((t) => t.title || t.request.topic);
  const result = await generate('topics', topicsInput(profile, opt, past));
  await saveDoc('topics', {
    id: profile.id, profileId: profile.id, method: opt.method, grade: opt.grade, difficulty: opt.difficulty,
    source: clip(opt.source, 8000), candidates: result.candidates, createdAt: nowISO()
  });
});

const makeTask = (candidate) => run('topic-task', async () => {
  const task = blankTask(profileId.value);
  Object.assign(task.request, {
    topic: candidate.topic, grade: record.value.grade, difficulty: record.value.difficulty,
    note: [candidate.background, candidate.conflict && `충돌 구조: ${candidate.conflict}`, candidate.materialIdeas?.length && `자료 아이디어: ${candidate.materialIdeas.join(', ')}`].filter(Boolean).join('\n')
  });
  await saveDoc('tasks', task);
  router.replace({ query: { tab: 'tasks', task: task.id } });
});
</script>
