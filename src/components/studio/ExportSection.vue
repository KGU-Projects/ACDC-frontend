<template>
  <section class="rounded-card border border-line bg-surface p-5 shadow-card">
    <h3 class="text-[16px] font-semibold text-ink">내보내기</h3>
    <div class="mt-3 flex flex-wrap gap-2">
      <button type="button" class="btn-2 h-11 px-3 text-[14px] md:h-9" @click="exportJson">명세 JSON</button>
      <button type="button" class="btn-2 h-11 px-3 text-[14px] md:h-9" :disabled="working" @click="exportDeck">.pptx 초안</button>
      <label class="btn-2 flex h-11 cursor-pointer items-center px-3 text-[14px] md:h-9" :class="working && 'opacity-50'">
        샘플 pptx 틀에 입히기
        <input type="file" accept=".pptx" class="sr-only" :disabled="working" @change="exportTemplate" />
      </label>
      <button type="button" class="btn-2 h-11 px-3 text-[14px] md:h-9" :disabled="working" @click="exportGuide(false)">{{ task.guide ? 'FT 가이드 내려받기' : 'FT 가이드 만들기' }}</button>
      <button v-if="task.guide" type="button" class="btn-2 h-11 px-3 text-[14px] md:h-9" :disabled="working" @click="exportGuide(true)">FT 가이드 다시 만들기</button>
    </div>
    <p v-if="status" role="status" class="mt-2 text-[13px] text-muted">{{ status }}</p>
    <ul v-if="report.length" class="mt-2 list-disc space-y-1 pl-5 text-[13px] text-muted">
      <li v-for="(line, i) in report" :key="i">{{ line }}</li>
    </ul>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { generate } from '../../api/studio';
import { download, run, saveDoc, studio } from '../../composables/useStudio';
import { deckData, deckDesignFor } from '../../studio/context';
import { buildDeck } from '../../studio/deck';
import { guideSections } from '../../studio/guide';
import { exportBundle, safeName } from '../../studio/models';
import { genGuide, preExportReview } from '../../studio/workflow';

const props = defineProps({ task: { type: Object, required: true }, profile: { type: Object, required: true } });

const key = computed(() => `export:${props.task.id}`);
const working = computed(() => !!studio.busy[key.value]);
const status = ref('');
const report = ref([]);
const progress = (text) => { status.value = text; };

const hasBody = () => props.task.materials.some((m) => m.body?.trim());

const work = (fn) => run(key.value, async () => {
  report.value = [];
  if (!hasBody()) throw new Error('자료 본문을 먼저 생성해 주세요.');
  await fn();
}).finally(() => { status.value = ''; });

const exportJson = () => download(JSON.stringify(exportBundle(props.task, props.profile, studio.edits), null, 2), `${safeName(props.task)}.json`);

// pptx 라이브러리는 내보낼 때만 불러온다
const writeDeck = async (data) => {
  const { default: PptxGenJS } = await import('pptxgenjs');
  return buildDeck(PptxGenJS, data).write({ outputType: 'blob' });
};

const review = async () => {
  const fixes = await preExportReview(props.task, generate, progress);
  await saveDoc('tasks', props.task);
  if (fixes.length) report.value.push(`내보내기 전 검토에서 고친 곳 ${fixes.length}건: ${fixes.slice(0, 6).join(' / ')}`);
};

const exportDeck = () => work(async () => {
  await review();
  download(await writeDeck(deckData(studio.samples, props.task, props.profile)), `${safeName(props.task)}.pptx`);
});

const exportTemplate = (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  work(async () => {
    await review();
    const { fillTemplate } = await import('../../studio/template');
    const result = await fillTemplate(file, props.task, props.profile, {
      accent: deckDesignFor(studio.samples, props.task.profileId, props.task.request.method)?.accent,
      progress: (a, b) => progress(`샘플 틀을 채우는 중 ${a} / ${b}쪽`),
      rewrite: (data) => generate('template-rewrite', data)
    });
    const rep = result.report;
    download(result.file, `${safeName(props.task)}_${file.name.replace(/\.pptx$/i, '').slice(0, 24)}.pptx`);
    report.value.push(`전체 ${rep.slides}쪽 · 바꿔 쓴 글 조각 ${rep.changed}개 · 그대로 둔 조각 ${rep.kept}개`);
    report.value.push(`다시 그린 그래프 ${rep.chartsRedrawn}개 · 그대로 둔 그림 ${rep.picsKept}개`);
    if (rep.overflow.length) report.value.push(`글이 길어져 넘칠 수 있는 곳: ${rep.overflow.join(', ')}`);
    if (rep.failed.length) report.value.push(`바꾸지 못해 샘플 내용이 남은 쪽: ${rep.failed.join(', ')}쪽 — 다시 시도하거나 직접 고쳐야 합니다`);
  });
};

const exportGuide = (regenerate) => work(async () => {
  if (regenerate || !props.task.guide) {
    props.task.guide = await genGuide(props.task, props.profile, generate, progress);
    await saveDoc('tasks', props.task);
  }
  const data = deckData(studio.samples, props.task, props.profile);
  data.guide = { sections: guideSections(props.task, props.profile, props.task.guide) };
  download(await writeDeck(data), `${safeName(props.task)}_FT가이드.pptx`);
});
</script>
