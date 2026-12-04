<template>
  <section class="rounded-card border border-line bg-surface p-6 shadow-card" aria-label="면담 영상">
    <h2 class="mb-3 text-[16px] font-semibold text-ink">면담 영상</h2>
    <p v-if="deleted" class="text-[14px] leading-6 text-muted" role="status">면담 영상을 삭제했습니다. 분석 결과와 점수는 그대로 유지됩니다.</p>
    <MediaPlayer v-else :key="sessionId" :fetch-url="(download) => getRecordingUrl(sessionId, download)" fallback-name="interview">
      <template #actions>
        <button type="button" class="h-11 rounded-control btn-2 px-4 text-[14px] font-medium text-negative md:h-9" @click="openConfirm">영상 삭제</button>
      </template>
    </MediaPlayer>

    <Modal :open="confirming" title="면담 영상 삭제" @close="closeConfirm">
      <p class="text-[14px] leading-6 text-ink">삭제하면 되돌릴 수 없습니다. 분석 결과와 점수는 유지됩니다.</p>
      <p v-if="error" class="mt-3 text-[14px] text-negative" role="alert">{{ error }}</p>
      <template #footer>
        <button type="button" :disabled="deleting" class="h-11 rounded-control btn-2 px-4 text-[14px] font-medium text-ink disabled:opacity-50 md:h-10" @click="closeConfirm">취소</button>
        <button type="button" :disabled="deleting" class="h-11 rounded-control bg-negative px-5 text-[14px] font-medium text-onNegative disabled:opacity-50 md:h-10" @click="remove">{{ deleting ? '삭제 중...' : '삭제' }}</button>
      </template>
    </Modal>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { deleteRecordingMedia, getRecordingUrl } from '../api/acdc';
import MediaPlayer from './MediaPlayer.vue';
import Modal from './ui/Modal.vue';

// 면담 영상 재생·다운로드·삭제. 삭제는 본인과 FT만 서버가 허용하고, 분석이 끝나기 전에는 서버가 거절한다(메시지를 그대로 보여 준다).
const props = defineProps({ sessionId: { type: [String, Number], required: true } });
const emit = defineEmits(['deleted']);

const deleted = ref(false);
const confirming = ref(false);
const deleting = ref(false);
const error = ref('');
let alive = true;
onBeforeUnmount(() => {
  alive = false;
});

const openConfirm = () => {
  error.value = '';
  confirming.value = true;
};
const closeConfirm = () => {
  if (!deleting.value) confirming.value = false;
};

const remove = async () => {
  const id = props.sessionId; // 삭제 중 화면이 다른 세션으로 바뀌어도 시작한 세션에만 적용한다
  deleting.value = true;
  error.value = '';
  try {
    const session = await deleteRecordingMedia(id);
    if (!alive || id !== props.sessionId) return;
    deleted.value = true;
    confirming.value = false;
    emit('deleted', session);
  } catch (e) {
    if (alive && id === props.sessionId) error.value = e.message || '영상을 삭제하지 못했습니다.';
  } finally {
    deleting.value = false;
  }
};
</script>
