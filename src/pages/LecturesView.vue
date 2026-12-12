<template>
  <div>
    <PageHeader title="강의 영상" :subtitle="loading ? '' : `전체 ${lectures.length}개`">
      <template v-if="isFt" #actions>
        <RouterLink to="/admin/lectures" class="inline-flex h-11 items-center rounded-control btn-2 px-4 text-[14px] font-medium text-ink md:h-10">강의 관리</RouterLink>
      </template>
    </PageHeader>

    <template v-if="loading">
      <ListPlaceholder variant="rows" :count="3" />
    </template>
    <LoadError v-else-if="loadFailed" @retry="load" />
    <EmptyState v-else-if="!lectures.length" message="등록된 강의 영상이 없습니다." />
    <ul v-else class="divide-y divide-rule rounded-card border border-line bg-surface shadow-card">
      <li v-for="l in lectures" :key="l.id">
        <RouterLink :to="`/lectures/${l.id}`" class="flex min-h-[64px] items-center gap-4 px-4 py-3 hover:bg-hover md:px-5">
          <span class="min-w-0 flex-1">
            <span class="block truncate text-[14px] font-medium text-ink">{{ l.title }}</span>
            <span v-if="l.description" class="mt-0.5 block truncate text-[14px] text-muted">{{ l.description }}</span>
            <span class="mt-0.5 block text-[12px] text-muted tabular-nums">{{ formatBytes(l.sizeBytes) }} · {{ formatDate(l.createdAt) || '–' }}<template v-if="l.uploadedByName"> · {{ l.uploadedByName }}</template></span>
          </span>
          <AppIcon name="chevron-right" :size="16" class="shrink-0 text-faint" />
        </RouterLink>
      </li>
    </ul>
    <!-- 목록 마지막 줄이 떠 있는 버튼에 가리지 않게 -->
    <div class="h-16" aria-hidden="true"></div>
    <LectureChatLauncher />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { listLectures } from '../api/acdc';
import { getStoredUser } from '../api/auth';
import { formatBytes } from '../composables/media';
import { formatDate } from '../composables/stage';
import AppIcon from '../components/ui/AppIcon.vue';
import EmptyState from '../components/ui/EmptyState.vue';
import PageHeader from '../components/ui/PageHeader.vue';
import ListPlaceholder from '../components/ListPlaceholder.vue';
import LectureChatLauncher from '../components/chat/LectureChatLauncher.vue';
import LoadError from '../components/LoadError.vue';

const isFt = getStoredUser()?.role === 'FT';
const lectures = ref([]);
const loading = ref(true);
const loadFailed = ref(false);

const load = async () => {
  loading.value = true;
  loadFailed.value = false;
  try {
    lectures.value = (await listLectures()) || [];
  } catch {
    loadFailed.value = true;
  } finally {
    loading.value = false;
  }
};

onMounted(load);
</script>
