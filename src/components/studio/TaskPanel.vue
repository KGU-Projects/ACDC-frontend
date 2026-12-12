<template>
  <EmptyState v-if="!studio.profiles.length" message="먼저 기관 프로파일을 만들어 주세요." />
  <div v-else class="grid gap-4 lg:grid-cols-[240px_1fr]">
    <section class="space-y-2">
      <button type="button" class="btn-2 h-11 w-full px-3 text-[14px] md:h-9" @click="create">새 과제</button>
      <button
        v-for="t in studio.tasks"
        :key="t.id"
        type="button"
        class="block w-full rounded-control border px-3 py-2 text-left text-[14px]"
        :class="selected?.id === t.id ? 'border-ink font-medium' : 'border-line hover:border-control'"
        @click="open(t.id)"
      >{{ t.title || t.request.topic || '제목 없음' }}<span class="block text-[12px] text-muted">{{ t.status }}{{ registered(t.id) }}</span></button>
    </section>

    <EmptyState v-if="!selected" message="과제를 고르거나 새로 만들어 주세요." />
    <TaskEditor v-else :key="selected.id" :task-id="selected.id" @duplicate="duplicate" />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import EmptyState from '../ui/EmptyState.vue';
import TaskEditor from './TaskEditor.vue';
import { run, saveDoc, studio } from '../../composables/useStudio';
import { blankTask } from '../../studio/models';
import { uid, nowISO } from '../../studio/util';

const route = useRoute();
const router = useRouter();
const selected = computed(() => studio.tasks.find((t) => t.id === route.query.task));
const open = (id) => router.replace({ query: { tab: 'tasks', task: id } });

const registered = (taskId) => {
  const s = studio.scenarios.find((x) => x.taskId === taskId);
  return s ? ` · ${s.published ? '공개 중' : '나만 보기로 등록됨'}` : '';
};

const create = () => run('task-new', async () => {
  const task = blankTask(studio.profiles[0].id);
  await saveDoc('tasks', task);
  open(task.id);
});

const duplicate = (source) => run('task-new', async () => {
  const copy = { ...JSON.parse(JSON.stringify(source)), id: uid('t_'), title: `${source.title || source.request.topic || '과제'} (복사)`, createdAt: nowISO() };
  await saveDoc('tasks', copy);
  open(copy.id);
});
</script>
