<template>
  <div>
    <PageHeader title="과제 설계실" subtitle="기관 프로파일에서 시작해 서류함 과제를 만들고, 직접 풀거나 공개할 수 있습니다." />

    <div class="mb-4 flex flex-wrap gap-1 rounded-control bg-secondary p-0.5" role="group" aria-label="설계실 메뉴">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        class="h-11 rounded-[4px] px-3 text-[14px] md:h-8"
        :class="tab === t.id ? 'bg-surface font-medium text-ink' : 'text-muted hover:text-ink'"
        :aria-pressed="tab === t.id"
        @click="router.replace({ query: { tab: t.id } })"
      >{{ t.label }}</button>
    </div>

    <p v-if="studio.error" role="alert" class="mb-3 rounded-control bg-warningBg px-3 py-2 text-[14px] text-warning">{{ studio.error }}</p>
    <p v-if="studio.notice" role="status" class="mb-3 text-[14px] text-muted">{{ studio.notice }}</p>

    <ListPlaceholder v-if="studio.loading" variant="cards" :count="2" />
    <LoadError v-else-if="studio.loadError" @retry="loadStudio" />
    <component :is="current.panel" v-else />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import PageHeader from '../components/ui/PageHeader.vue';
import ListPlaceholder from '../components/ListPlaceholder.vue';
import LoadError from '../components/LoadError.vue';
import ProfilePanel from '../components/studio/ProfilePanel.vue';
import TopicPanel from '../components/studio/TopicPanel.vue';
import TaskPanel from '../components/studio/TaskPanel.vue';
import EditsPanel from '../components/studio/EditsPanel.vue';
import { loadStudio, studio } from '../composables/useStudio';

const tabs = [
  { id: 'profiles', label: '기관 프로파일', panel: ProfilePanel },
  { id: 'topics', label: '주제 발굴', panel: TopicPanel },
  { id: 'tasks', label: '과제', panel: TaskPanel },
  { id: 'edits', label: '수정 이력·백업', panel: EditsPanel }
];

const route = useRoute();
const router = useRouter();
const current = computed(() => tabs.find((t) => t.id === route.query.tab) || tabs[0]);
const tab = computed(() => current.value.id);

onMounted(loadStudio);
</script>
