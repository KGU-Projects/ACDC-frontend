<template>
  <div>
    <PageHeader
      :title="lecture?.title || '강의 영상'"
      :breadcrumb="[{ label: '강의 영상', to: '/lectures' }, { label: lecture?.title || '강의' }]"
      :subtitle="lecture ? subtitle : ''"
    />

    <!-- 챗봇은 영상을 불러오는 중이거나 실패해도 보인다 -->
    <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
      <div v-if="errorMessage" class="rounded-card border border-line bg-surface px-5 py-8 shadow-card" role="alert">
        <p class="text-[14px] text-negative">{{ errorMessage }}</p>
        <RouterLink to="/lectures" class="mt-3 inline-flex min-h-11 items-center text-[14px] font-medium text-ink underline underline-offset-2 md:min-h-0">강의 목록으로 돌아가기</RouterLink>
      </div>
      <div v-else-if="!lecture" class="rounded-card border border-line bg-surface p-6 shadow-card" aria-busy="true" aria-label="불러오는 중">
        <div class="aspect-video w-full rounded-card bg-rule"></div>
      </div>
      <div v-else class="min-w-0 space-y-3">
        <section ref="videoBox" class="scroll-mt-20 rounded-card border border-line bg-surface p-4 shadow-card md:p-6" aria-label="영상">
          <MediaPlayer ref="player" :key="lecture.id" :fetch-url="(download) => getLectureUrl(lecture.id, download)" :fallback-name="lecture.title" />
        </section>
        <section v-if="lecture.description" class="rounded-card border border-line bg-surface p-6 shadow-card" aria-labelledby="lecture-desc">
          <h2 id="lecture-desc" class="mb-2 text-[16px] font-semibold text-ink">강의 소개</h2>
          <p class="whitespace-pre-wrap text-[14px] leading-6 text-ink">{{ lecture.description }}</p>
        </section>
      </div>
      <aside class="h-[70vh] min-h-[420px] min-w-0 lg:sticky lg:top-20 lg:h-[calc(100vh-13rem)]" aria-label="강의 챗봇">
        <LectureChatPanel :lecture-id="lecture?.id ?? null" />
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { getLecture, getLectureUrl } from '../api/acdc';
import { formatBytes } from '../composables/media';
import { formatDate } from '../composables/stage';
import MediaPlayer from '../components/MediaPlayer.vue';
import PageHeader from '../components/ui/PageHeader.vue';
import LectureChatPanel from '../components/chat/LectureChatPanel.vue';
import { chat } from '../composables/useLectureChat';

const route = useRoute();
const lecture = ref(null);
const errorMessage = ref('');

const subtitle = computed(() => {
  const l = lecture.value;
  return [l.uploadedByName, formatDate(l.createdAt), l.sizeBytes ? formatBytes(l.sizeBytes) : ''].filter(Boolean).join(' · ');
});

const player = ref(null);
const videoBox = ref(null);

// 근거를 눌러 다른 강의로 가면 컴포넌트가 재사용되므로 주소의 id를 지켜본다
watch(
  () => route.params.id,
  async (id) => {
    if (!id || route.name !== 'lecture') return;
    lecture.value = null;
    errorMessage.value = '';
    try {
      const loaded = await getLecture(id);
      if (String(loaded.id) === String(route.params.id)) lecture.value = loaded;
    } catch (error) {
      errorMessage.value = error.message || '강의를 불러오지 못했습니다.';
    }
  },
  { immediate: true }
);

// ?t=초가 있으면 그 시점으로 맞춘다
watch(
  () => [lecture.value?.id, route.query.t, chat.jump],
  () => {
    const seconds = Number(route.query.t);
    if (!player.value || !lecture.value || route.query.t === undefined || !Number.isFinite(seconds) || seconds < 0) return;
    player.value.seekTo(seconds);
    videoBox.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },
  { flush: 'post' }
);
</script>
