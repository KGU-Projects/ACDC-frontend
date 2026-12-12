<template>
  <div class="grid gap-4 lg:grid-cols-[240px_1fr]">
    <section class="space-y-2">
      <button type="button" class="btn-2 h-11 w-full px-3 text-[14px] md:h-9" @click="select(blankProfile())">새 프로파일</button>
      <button
        v-for="p in studio.profiles"
        :key="p.id"
        type="button"
        class="block w-full rounded-control border px-3 py-2 text-left text-[14px]"
        :class="draft?.id === p.id ? 'border-ink font-medium' : 'border-line hover:border-control'"
        @click="select(p)"
      >{{ p.name || '이름 없음' }}<span class="block text-[12px] text-muted">{{ p.orgType }}</span></button>
    </section>

    <EmptyState v-if="!draft" message="프로파일을 고르거나 새로 만들어 주세요. 한 번 등록하면 다음 과제에서 계속 씁니다." />
    <div v-else class="space-y-4">
      <form class="rounded-card border border-line bg-surface p-5 shadow-card" @submit.prevent="save">
        <div class="grid gap-3 sm:grid-cols-2">
          <label v-for="f in fields" :key="f.key">
            <span class="field-label">{{ f.label }}</span>
            <input v-model="draft[f.key]" class="field-input" />
          </label>
          <label>
            <span class="field-label">피드백 설계</span>
            <select v-model="draft.feedbackDesign" class="field-input">
              <option v-for="o in FEEDBACK_OPTS" :key="o">{{ o }}</option>
            </select>
          </label>
        </div>

        <label class="mt-3 block">
          <span class="field-label">역량 사전</span>
          <textarea v-model="compText" rows="8" class="field-input h-auto py-2 font-mono text-[13px]" placeholder="역량명 | 정의문&#10;  - 하위요소: 행동지표 / 행동지표"></textarea>
        </label>
        <p class="field-hint">한 줄에 역량 하나, 그 아래에 "- 하위요소: 지표 / 지표". 아래 목록에서 눌러 넣을 수 있습니다.</p>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <button v-for="c in COMP_LIBRARY" :key="c.name" type="button" class="rounded-full border border-line px-3 py-1 text-[12px] hover:border-control" @click="addComp(c)">+ {{ c.name }}</button>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" class="btn-2 h-11 px-3 text-[14px] md:h-9" :disabled="studio.busy.suggest" @click="suggest">{{ studio.busy.suggest ? '제안받는 중…' : '하위요소 제안받기' }}</button>
          <button type="button" class="btn-2 h-11 px-3 text-[14px] md:h-9" :disabled="studio.busy.tidy" @click="tidy">{{ studio.busy.tidy ? '정리 중…' : '붙여넣은 글 정리' }}</button>
        </div>

        <div class="mt-4 flex flex-wrap justify-end gap-2 border-t border-rule pt-4">
          <button v-if="saved" type="button" class="btn-2 h-11 px-4 text-[14px] md:h-9" @click="remove">삭제</button>
          <button type="submit" class="h-11 rounded-control bg-primary px-5 text-[14px] font-medium text-onPrimary hover:bg-primaryHover disabled:opacity-50 md:h-9" :disabled="studio.busy.profile">저장</button>
        </div>
      </form>

      <SampleSection v-if="saved" :profile-id="draft.id" />
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import EmptyState from '../ui/EmptyState.vue';
import SampleSection from './SampleSection.vue';
import { generate } from '../../api/studio';
import { note, removeDoc, run, saveDoc, studio } from '../../composables/useStudio';
import { COMP_LIBRARY, compsToText, libBlock, parseComps } from '../../studio/comps';
import { FEEDBACK_OPTS } from '../../studio/constants';
import { blankProfile } from '../../studio/models';

const fields = [
  { key: 'name', label: '기관명' }, { key: 'orgType', label: '기관 유형' }, { key: 'operator', label: '운영기관' },
  { key: 'competencyStructure', label: '역량 구조' }, { key: 'matrix', label: '역량 × 기법' }, { key: 'ratingScale', label: '평정 체계' },
  { key: 'participantLabel', label: '대상 호칭' }, { key: 'roleTitles', label: '직위 체계' }, { key: 'orgHierarchy', label: '조직 계통' },
  { key: 'methods', label: '기법·시간' }, { key: 'taskStructure', label: '과제 구조' }, { key: 'answerFormat', label: '답안 양식' },
  { key: 'ftGuideSections', label: 'FT 가이드 구성' }, { key: 'fictionRules', label: '가상 명명 규칙' }, { key: 'designTokens', label: '디자인' }
];

const draft = ref(null);
const compText = ref('');
const saved = computed(() => studio.profiles.some((p) => p.id === draft.value?.id));

function select(profile) {
  draft.value = JSON.parse(JSON.stringify(profile));
  compText.value = compsToText(draft.value.competencies);
  note('');
}

const addComp = (c) => {
  if (parseComps(compText.value).some((x) => x.name === c.name)) return;
  compText.value = [compText.value.trim(), libBlock(c)].filter(Boolean).join('\n');
};

const toComps = (list) => compsToText(list.map((c) => ({
  name: String(c.name || ''),
  definition: String(c.definition || ''),
  sub: (c.sub || []).map((x) => ({ name: String(x.name || ''), indicators: (x.indicators || []).map(String) }))
})));

const suggest = () => run('suggest', async () => {
  const comps = parseComps(compText.value);
  if (!comps.length) throw new Error('역량명을 먼저 넣어 주세요.');
  const result = await generate('comps-suggest', {
    orgType: draft.value.orgType, roleTitles: draft.value.roleTitles,
    names: comps.map((c) => (c.definition ? `${c.name} | ${c.definition}` : c.name)).join(', ')
  });
  const byName = new Map(result.map((c) => [c.name, c]));
  compText.value = toComps(comps.map((c) => {
    const got = byName.get(c.name);
    if (!got) return c;
    return { name: c.name, definition: c.definition || got.definition, sub: c.sub.length ? c.sub : got.sub };
  }));
});

const tidy = () => run('tidy', async () => {
  const raw = compText.value.trim();
  if (!raw) throw new Error('먼저 역량사전 내용을 붙여넣어 주세요.');
  const result = await generate('comps-tidy', { raw });
  if (!result.length) throw new Error('정리하지 못했습니다.');
  compText.value = toComps(result);
  note('정리했습니다. 내용을 확인하고 저장하세요.');
});

const save = () => run('profile', async () => {
  if (!draft.value.name.trim()) throw new Error('기관명을 입력해 주세요.');
  const doc = await saveDoc('profiles', { ...draft.value, competencies: parseComps(compText.value) });
  select(doc);
  note('프로파일을 저장했습니다.');
});

const remove = () => {
  if (studio.tasks.some((t) => t.profileId === draft.value.id)) {
    studio.error = '이 프로파일을 쓰는 과제가 있어 지울 수 없습니다. 과제를 먼저 지워 주세요.';
    return;
  }
  if (!window.confirm('프로파일과 샘플을 지울까요?')) return;
  run('profile', async () => {
    const id = draft.value.id;
    for (const sample of studio.samples.filter((s) => s.profileId === id)) await removeDoc('samples', sample.id);
    await removeDoc('profiles', id);
    draft.value = null;
  });
};
</script>
