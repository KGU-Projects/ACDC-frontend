<template>
  <section class="rounded-card border border-line bg-surface p-5 shadow-card">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-[16px] font-semibold text-ink">자료 {{ task.materials.length }}건</h3>
      <button type="button" class="h-11 rounded-control bg-primary px-4 text-[14px] font-medium text-onPrimary hover:bg-primaryHover disabled:opacity-50 md:h-9" :disabled="!!progress" @click="generateAll">{{ progress || (missing.length ? '본문 모두 생성' : '본문 전체 다시 생성') }}</button>
    </div>

    <ul class="mt-3 space-y-3">
      <li v-for="(m, i) in task.materials" :key="m.id" class="rounded-control border border-line p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[14px] font-medium text-ink">{{ m.name }}</div>
            <div class="text-[12px] text-muted">{{ [m.type, `${countChars(m.body)}자 / 목표 ${m.target}자`, blockSummary(m.blocks), m.blocksStale && '서식 다시 필요'].filter(Boolean).join(' · ') }}</div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" class="btn-2 h-9 px-3 text-[13px]" :disabled="busy(m) || !!progress" @click="generateOne(m)">{{ busy(m) ? '생성 중…' : m.body ? '다시 생성' : '생성' }}</button>
            <button type="button" class="btn-2 h-9 px-3 text-[13px]" :disabled="!m.body || busy(m)" @click="restructure(m)">서식 입히기</button>
            <button type="button" class="btn-2 h-9 px-3 text-[13px]" @click="openEdit(m)">편집</button>
            <button type="button" class="btn-2 h-9 px-3 text-[13px]" @click="removeMaterial(i)">삭제</button>
          </div>
        </div>
        <p class="mt-1 text-[12px] text-muted">{{ m.purpose }}</p>
        <details v-if="m.body" class="mt-2">
          <summary class="cursor-pointer text-[13px] text-accentInk">본문 보기</summary>
          <div class="mt-2"><MaterialBody :body="m.body" :blocks="m.blocksStale ? null : m.blocks" /></div>
        </details>
      </li>
    </ul>

    <Modal :open="!!editing" :title="editing?.name || ''" @close="editing = null">
      <div v-if="editing" class="space-y-3">
        <textarea v-model="draft" rows="12" class="field-input h-auto py-2" aria-label="자료 본문"></textarea>
        <fieldset>
          <legend class="field-label">어떤 수정인가요 (수정 이력에 쌓입니다)</legend>
          <div class="flex flex-wrap gap-2">
            <label v-for="tag in EDIT_TAGS" :key="tag" class="flex items-center gap-1 text-[13px]"><input v-model="tags" type="checkbox" :value="tag" class="accent-accent" />{{ tag }}</label>
          </div>
        </fieldset>
        <label class="block"><span class="field-label">사유 (선택)</span><input v-model="reason" class="field-input" /></label>
      </div>
      <template #footer>
        <button type="button" class="btn-2 h-11 px-4 text-[14px] md:h-9" @click="editing = null">취소</button>
        <button type="button" class="h-11 rounded-control bg-primary px-4 text-[14px] font-medium text-onPrimary hover:bg-primaryHover disabled:opacity-50 md:h-9" @click="applyEdit">저장</button>
      </template>
    </Modal>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import Modal from '../ui/Modal.vue';
import MaterialBody from '../MaterialBody.vue';
import { generate } from '../../api/studio';
import { run, saveDoc, studio } from '../../composables/useStudio';
import { blockSummary } from '../../studio/blocks';
import { EDIT_TAGS } from '../../studio/constants';
import { editRecord } from '../../studio/models';
import { countChars } from '../../studio/util';
import { applyBlocks, bodyInput } from '../../studio/workflow';

const props = defineProps({ task: { type: Object, required: true }, profile: { type: Object, required: true } });
const emit = defineEmits(['save']);

const progress = ref('');
const missing = computed(() => props.task.materials.filter((m) => !m.body?.trim()));
const busy = (m) => !!studio.busy[`material:${props.task.id}:${m.id}`];

const generateOne = (material) => run(`material:${props.task.id}:${material.id}`, async () => {
  const result = await generate('material-body', bodyInput(studio.samples, props.task, props.profile, material));
  applyBlocks(material, result.blocks);
  props.task.status = '본문';
  await saveDoc('tasks', props.task);
});

const generateAll = async () => {
  if (!missing.value.length && !window.confirm('작성한 본문을 모두 새로 만들까요?')) return;
  const list = missing.value.length ? [...missing.value] : [...props.task.materials];
  for (const [i, material] of list.entries()) {
    progress.value = `${i + 1}/${list.length} 생성 중…`;
    if (!(await generateOne(material))) break;
  }
  progress.value = '';
};

const restructure = (material) => run(`material:${props.task.id}:${material.id}`, async () => {
  const result = await generate('material-restructure', { matType: material.type, body: material.body });
  material.blocks = result.blocks;
  material.blocksStale = false;
  await saveDoc('tasks', props.task);
});

const removeMaterial = (index) => {
  if (!window.confirm(`'${props.task.materials[index].name}' 자료를 지울까요?`)) return;
  props.task.materials.splice(index, 1);
  emit('save');
};

const editing = ref(null);
const draft = ref('');
const tags = ref([]);
const reason = ref('');

const openEdit = (material) => {
  editing.value = material;
  draft.value = material.body || '';
  tags.value = [];
  reason.value = '';
};

const applyEdit = () => {
  const material = editing.value;
  const before = material.body || '';
  const after = draft.value;
  editing.value = null;
  if (before === after) return;
  material.body = after;
  material.blocksStale = !!material.blocks;
  material.reviewed = false;
  emit('save');
  if (before) run('edit-record', () => saveDoc('edits', editRecord(props.task, material, before, after, tags.value.join(', ') || '기타', reason.value.trim())));
};
</script>
