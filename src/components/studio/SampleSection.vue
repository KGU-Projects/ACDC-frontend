<template>
  <section class="rounded-card border border-line bg-surface p-5 shadow-card">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-[16px] font-semibold text-ink">과거 과제 샘플 ({{ samples.length }}/{{ MAX_SAMPLES }})</h3>
      <button type="button" class="btn-2 h-11 px-3 text-[14px] md:h-9" :disabled="samples.length >= MAX_SAMPLES" @click="openAdd">샘플 추가</button>
    </div>
    <p class="field-hint">과거 과제를 넣으면 자료 구성·분량·서식 관례를 뽑아 새 과제에 반영합니다.</p>

    <ul class="mt-3 divide-y divide-rule">
      <li v-for="s in samples" :key="s.id" class="flex flex-wrap items-center justify-between gap-2 py-2">
        <div class="min-w-0">
          <div class="text-[14px] text-ink">{{ s.title }}</div>
          <div class="text-[12px] text-muted">
            {{ [s.year, s.method, `${(s.chars || 0).toLocaleString()}자`].filter(Boolean).join(' · ') }}
            <template v-if="s.style"> · 자료 {{ s.style.materialCount || '?' }}건 패턴 있음</template>
          </div>
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn-2 h-9 px-3 text-[13px]" :disabled="studio.busy[`analyze:${s.id}`]" @click="analyze(s)">{{ studio.busy[`analyze:${s.id}`] ? '분석 중…' : s.style ? '다시 분석' : '패턴 분석' }}</button>
          <button type="button" class="btn-2 h-9 px-3 text-[13px]" @click="remove(s)">삭제</button>
        </div>
      </li>
    </ul>

    <Modal :open="open" title="샘플 추가" @close="open = false">
      <div class="space-y-3">
        <label class="block"><span class="field-label">제목</span><input v-model="form.title" class="field-input" /></label>
        <div class="grid grid-cols-2 gap-3">
          <label><span class="field-label">연도</span><input v-model="form.year" class="field-input" /></label>
          <label><span class="field-label">기법</span><select v-model="form.method" class="field-input"><option>서류함</option><option>역할수행</option><option>기타</option></select></label>
        </div>
        <label class="block">
          <span class="field-label">파일에서 불러오기</span>
          <input type="file" accept=".pptx,.docx,.xlsx,.hwpx,.pdf,.txt" class="text-[13px]" @change="readFile" />
        </label>
        <p class="field-hint">{{ fileStatus || '구형 .hwp/.ppt/.doc은 읽지 못합니다. hwpx나 pdf로 저장해 주세요.' }}</p>
        <label class="block"><span class="field-label">원문</span><textarea v-model="form.text" rows="8" class="field-input h-auto py-2"></textarea></label>
      </div>
      <template #footer>
        <button type="button" class="btn-2 h-11 px-4 text-[14px] md:h-9" @click="open = false">취소</button>
        <button type="button" class="h-11 rounded-control bg-primary px-4 text-[14px] font-medium text-onPrimary hover:bg-primaryHover disabled:opacity-50 md:h-9" @click="add">넣기</button>
      </template>
    </Modal>
  </section>
</template>

<script setup>
import { computed, reactive, ref } from 'vue';
import Modal from '../ui/Modal.vue';
import { generate } from '../../api/studio';
import { note, removeDoc, run, saveDoc, studio } from '../../composables/useStudio';
import { MAX_SAMPLES } from '../../studio/constants';
import { samplesFor } from '../../studio/context';
import { clip, nowISO, uid } from '../../studio/util';

const props = defineProps({ profileId: { type: String, required: true } });
const samples = computed(() => samplesFor(studio.samples, props.profileId));

const open = ref(false);
const fileStatus = ref('');
const form = reactive({ title: '', year: '', method: '서류함', text: '', design: null });

const openAdd = () => {
  Object.assign(form, { title: '', year: '', method: '서류함', text: '', design: null });
  fileStatus.value = '';
  open.value = true;
};

const readFile = async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  fileStatus.value = '글자를 뽑는 중…';
  try {
    // 압축 해제기는 파일을 고를 때만 불러온다
    const { extractAnyText, extractPptxDesign } = await import('../../studio/extract');
    form.text = await extractAnyText(file);
    if (!form.title) form.title = file.name.replace(/\.[a-z0-9]+$/i, '');
    form.design = /\.pptx$/i.test(file.name) ? await extractPptxDesign(file).catch(() => null) : null;
    fileStatus.value = `불러왔습니다 — ${form.text.length.toLocaleString()}자`;
  } catch (error) {
    fileStatus.value = error.message || '파일을 읽지 못했습니다.';
  }
};

const analyze = (sample) => run(`analyze:${sample.id}`, async () => {
  const card = await generate('sample-analyze', { text: clip(sample.text, 45000) });
  await saveDoc('samples', { ...sample, style: card, analyzedAt: nowISO() });
  note('패턴을 뽑았습니다.');
});

const add = async () => {
  if (form.text.trim().length < 200) {
    fileStatus.value = '원문이 너무 짧습니다. 과제 전체를 넣어 주세요.';
    return;
  }
  const record = {
    id: uid('s_'), profileId: props.profileId, title: form.title.trim() || '무제 샘플', year: form.year.trim(),
    method: form.method, text: clip(form.text, 50000), chars: form.text.length, style: null, design: form.design, createdAt: nowISO()
  };
  open.value = false;
  if (await run('sample', () => saveDoc('samples', record))) analyze(record);
};

const remove = (sample) => {
  if (window.confirm(`'${sample.title}' 샘플을 지울까요?`)) run('sample', () => removeDoc('samples', sample.id));
};
</script>
