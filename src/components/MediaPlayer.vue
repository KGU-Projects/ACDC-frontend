<template>
  <div>
    <div class="relative overflow-hidden rounded-card bg-stage">
      <video
        v-if="src"
        :key="src"
        ref="videoRef"
        :src="src"
        controls
        playsinline
        preload="metadata"
        class="aspect-video w-full bg-black"
        @error="onVideoError"
        @loadedmetadata="applySeek"
      ></video>
      <div v-else class="flex aspect-video items-center justify-center px-6 text-center text-[14px] text-white/80">
        <span v-if="loading" role="status">영상을 불러오는 중...</span>
        <button v-else type="button" class="h-11 rounded-control bg-stagePaper px-5 text-[14px] font-medium text-stagePaperInk hover:bg-stageInk md:h-10" @click="load">영상 재생 준비</button>
      </div>
    </div>
    <p v-if="error" class="mt-2 text-[14px] text-negative" role="alert">{{ error }}</p>
    <div class="mt-3 flex flex-wrap items-center gap-2">
      <button type="button" :disabled="downloading" class="h-11 rounded-control btn-2 px-4 text-[14px] font-medium text-ink disabled:opacity-50 md:h-9" @click="download">{{ downloading ? '준비 중...' : '다운로드' }}</button>
      <slot name="actions" />
      <span v-if="meta" class="text-[12px] text-muted tabular-nums">{{ meta.fileName || '' }}<template v-if="meta.sizeBytes"> · {{ formatSize(meta.sizeBytes) }}</template></span>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { fetchBlob, resolveMediaUrl } from '../api/client';
import { formatBytes } from '../composables/media';

// 재생 대상이 바뀌면 부모가 :key를 바꿔 새로 만든다.
// fetchUrl(download: boolean) → { url, direct, fileName, sizeBytes, contentType, expiresAt }
// direct=true: url을 그대로 src/href에 쓴다. direct=false: backend(ngrok) 경로라 헤더를 붙여 Blob으로 받아 objectURL로 쓴다.
const props = defineProps({
  fetchUrl: { type: Function, required: true },
  fallbackName: { type: String, default: 'video' }
});

const videoRef = ref(null);
const src = ref('');
const meta = ref(null);
const loading = ref(false);
const downloading = ref(false);
const error = ref('');
let objectUrl = null;
let retried = false;
let loadToken = 0;

const formatSize = formatBytes;

const revoke = () => {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = null;
};

// 응답을 브라우저가 쓸 수 있는 주소로 바꾼다. 위 Blob 경로는 objectURL을 만든다.
const resolveUrl = async (res) => {
  if (res.direct) return resolveMediaUrl(res.url);
  const blob = await fetchBlob(res.url);
  objectUrl = URL.createObjectURL(blob);
  return objectUrl;
};

const load = async () => {
  const token = ++loadToken;
  loading.value = true;
  error.value = '';
  try {
    const res = await props.fetchUrl(false);
    revoke();
    const url = await resolveUrl(res);
    if (token !== loadToken) return;
    meta.value = res;
    src.value = url;
  } catch (e) {
    if (token === loadToken) error.value = e.message || '영상을 불러오지 못했습니다.';
  } finally {
    if (token === loadToken) loading.value = false;
  }
};

// URL은 10~30분 뒤 만료된다. 재생 오류가 나면 한 번 다시 받아 시도한다.
const onVideoError = async () => {
  if (retried) {
    error.value = '영상을 재생하지 못했습니다. 잠시 후 다시 시도해 주세요.';
    return;
  }
  retried = true;
  src.value = '';
  await load();
};

// 바깥에서 특정 시점으로 이동한다. 아직 영상을 안 받았으면 받은 뒤에 옮긴다.
let pendingSeek = null;
const applySeek = () => {
  const video = videoRef.value;
  if (pendingSeek === null || !video || video.readyState < 1) return;
  video.currentTime = pendingSeek;
  pendingSeek = null;
  // 불러오기를 기다린 뒤라 자동 재생이 막힐 수 있다. 멈춘 채로 두면 된다.
  video.play().catch(() => {});
};
const seekTo = (seconds) => {
  pendingSeek = seconds;
  if (src.value) applySeek();
  else if (!loading.value) load();
};
defineExpose({ seekTo });

// download 속성은 다른 출처(R2) URL에는 무시된다. 그 경우 서버가 URL에 Content-Disposition: attachment를 실어 주어야 저장되며,
// 실어 주지 않았을 때 앱 화면이 사라지지 않도록 새 탭으로 연다. Blob(같은 출처) URL은 download 속성으로 저장한다.
const saveAs = (href, name, external = false) => {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.rel = 'noopener';
  if (external) a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  a.remove();
};

const download = async () => {
  downloading.value = true;
  error.value = '';
  let tempUrl = null;
  try {
    const res = await props.fetchUrl(true);
    const name = res.fileName || props.fallbackName;
    if (res.direct) {
      saveAs(resolveMediaUrl(res.url), name, true);
    } else {
      tempUrl = URL.createObjectURL(await fetchBlob(res.url));
      saveAs(tempUrl, name);
    }
  } catch (e) {
    error.value = e.message || '다운로드하지 못했습니다.';
  } finally {
    downloading.value = false;
    if (tempUrl) setTimeout(() => URL.revokeObjectURL(tempUrl), 60_000);
  }
};

onBeforeUnmount(() => {
  loadToken += 1;
  revoke();
});
</script>
