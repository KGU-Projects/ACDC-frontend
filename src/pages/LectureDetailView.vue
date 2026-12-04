<template>
  <div>
    <PageHeader
      :title="lecture?.title || '강의 영상'"
      :breadcrumb="[{ label: '강의 영상', to: '/lectures' }, { label: lecture?.title || '강의' }]"
      :subtitle="lecture ? subtitle : ''"
    />

    <div v-if="errorMessage" class="rounded-card border border-line bg-surface px-5 py-8 shadow-card" role="alert">
      <p class="text-[14px] text-negative">{{ errorMessage }}</p>
      <RouterLink to="/lectures" class="mt-3 inline-flex min-h-11 items-center text-[14px] font-medium text-ink underline underline-offset-2 md:min-h-0">강의 목록으로 돌아가기</RouterLink>
    </div>
    <div v-else-if="!lecture" class="rounded-card border border-line bg-surface p-6 shadow-card" aria-busy="true" aria-label="불러오는 중">
      <div class="aspect-video w-full rounded-card bg-rule"></div>
    </div>

    <div v-else class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
      <div class="min-w-0 space-y-3">
        <section class="rounded-card border border-line bg-surface p-6 shadow-card" aria-label="영상">
          <MediaPlayer :key="lecture.id" :fetch-url="(download) => getLectureUrl(lecture.id, download)" :fallback-name="lecture.title" />
        </section>
        <section v-if="lecture.description" class="rounded-card border border-line bg-surface p-6 shadow-card" aria-labelledby="lecture-desc">
          <h2 id="lecture-desc" class="mb-2 text-[16px] font-semibold text-ink">강의 소개</h2>
          <p class="whitespace-pre-wrap text-[14px] leading-6 text-ink">{{ lecture.description }}</p>
        </section>
      </div>
      <!-- 나중에 "영상 내용 기반 챗봇"이 들어갈 자리 -->
      <aside class="min-w-0" aria-label="강의 보조 영역" data-slot="lecture-side"></aside>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { getLecture, getLectureUrl } from '../api/acdc';
import { formatBytes } from '../composables/media';
import { formatDate } from '../composables/stage';
import MediaPlayer from '../components/MediaPlayer.vue';
import PageHeader from '../components/ui/PageHeader.vue';

const route = useRoute();
const lecture = ref(null);
const errorMessage = ref('');

const subtitle = computed(() => {
  const l = lecture.value;
  return [l.uploadedByName, formatDate(l.createdAt), l.sizeBytes ? formatBytes(l.sizeBytes) : ''].filter(Boolean).join(' · ');
});

onMounted(async () => {
  try {
    lecture.value = await getLecture(route.params.id);
  } catch (error) {
    errorMessage.value = error.message || '강의를 불러오지 못했습니다.';
  }
});
</script>
