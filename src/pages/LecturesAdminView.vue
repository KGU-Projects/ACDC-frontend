<template>
  <div>
    <PageHeader title="강의 관리" subtitle="강의 영상을 올리고 제목·설명을 고치거나 삭제합니다. 업로드를 마친 강의는 로그인한 모든 사용자가 볼 수 있습니다.">
      <template #actions>
        <RouterLink to="/lectures" class="inline-flex h-11 items-center rounded-control btn-2 px-4 text-[14px] font-medium text-ink md:h-10">강의 목록 보기</RouterLink>
      </template>
    </PageHeader>

    <!-- 업로드 -->
    <section class="mb-3 rounded-card border border-line bg-surface p-5" aria-labelledby="lecture-upload-title">
      <h2 id="lecture-upload-title" class="mb-3 text-[16px] font-semibold text-ink">새 강의 업로드</h2>
      <div class="grid gap-4 lg:grid-cols-2">
        <div class="space-y-3">
          <div>
            <label for="lecture-title" class="mb-1 block text-[13px] font-medium text-ink">제목</label>
            <input id="lecture-title" v-model="form.title" :disabled="uploading" class="field-input" />
          </div>
          <div>
            <label for="lecture-desc" class="mb-1 block text-[13px] font-medium text-ink">설명 (선택)</label>
            <textarea id="lecture-desc" v-model="form.description" rows="3" :disabled="uploading" class="w-full resize-y rounded-control border border-control bg-surface p-3 text-[14px] leading-6 text-ink focus-visible:border-accent disabled:bg-ground"></textarea>
          </div>
        </div>
        <div>
          <label for="lecture-file" class="mb-1 block text-[13px] font-medium text-ink">영상 파일 (MP4·WebM·MOV, 최대 2GB)</label>
          <input id="lecture-file" ref="fileInput" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" :disabled="uploading" class="block w-full text-[13px] text-muted file:mr-3 file:h-9 file:rounded-control file:border-0 file:bg-secondary file:px-3 file:text-[13px] file:font-medium file:text-ink" @change="onFile" />
          <p v-if="form.file" class="mt-2 text-[12px] text-muted tabular-nums">{{ form.file.name }} · {{ formatBytes(form.file.size) }}</p>
          <p v-if="fileError" class="mt-2 text-[13px] text-negative" role="alert">{{ fileError }}</p>
        </div>
      </div>

      <div v-if="uploading" class="mt-4" role="status" aria-live="polite">
        <div class="mb-1 h-2 overflow-hidden rounded-chip bg-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(progress * 100)" aria-label="업로드 진행률">
          <div class="h-full bg-accent transition-[width] duration-200" :style="{ width: `${Math.round(progress * 100)}%` }"></div>
        </div>
        <p class="text-[13px] tabular-nums text-ink">{{ stepLabel }} {{ Math.round(progress * 100) }}% · 창을 닫지 마세요.</p>
      </div>
      <p v-if="uploadError" class="mt-3 text-[13px] text-negative" role="alert">{{ uploadError }}</p>
      <p v-if="uploadDone" class="mt-3 text-[13px] text-positive" role="status">업로드를 마쳤습니다.</p>

      <div class="mt-4 flex flex-wrap gap-2">
        <button v-if="!uploading" :disabled="!canUpload" class="h-11 rounded-control bg-primary px-5 text-[14px] font-medium text-white hover:bg-primaryHover disabled:opacity-50 md:h-10" @click="upload">업로드</button>
        <button v-else class="h-11 rounded-control btn-2 px-5 text-[14px] font-medium text-ink md:h-10" @click="cancelUpload">업로드 취소</button>
      </div>
    </section>

    <!-- 목록 -->
    <section class="rounded-card border border-line bg-surface p-5" aria-labelledby="lecture-list-title">
      <div class="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="lecture-list-title" class="text-[16px] font-semibold text-ink">등록된 강의</h2>
        <span class="text-[12px] text-muted tabular-nums">{{ lectures.length }}개</span>
      </div>
      <p v-if="listError" class="mb-3 text-[13px] text-negative" role="alert">{{ listError }}</p>
      <p v-else-if="!lectures.length && !loading" class="rounded-card border border-dashed border-dash px-4 py-3 text-[13px] text-muted">등록된 강의가 없습니다.</p>
      <p v-if="message" class="mb-3 text-[13px]" :class="messageError ? 'text-negative' : 'text-positive'" :role="messageError ? 'alert' : 'status'">{{ message }}</p>
      <ul class="divide-y divide-rule border-t border-rule">
        <li v-for="l in lectures" :key="l.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
          <div class="min-w-0 flex-1 basis-56">
            <p class="flex items-center gap-2 text-[14px] font-medium text-ink">
              <component :is="l.status === 'READY' ? RouterLink : 'span'" v-bind="l.status === 'READY' ? { to: `/lectures/${l.id}` } : {}" class="min-w-0 truncate" :class="l.status === 'READY' ? 'hover:underline' : ''">{{ l.title }}</component>
              <StatusPill :tone="l.status === 'READY' ? 'positive' : 'warning'" :label="l.status === 'READY' ? '공개' : '업로드 중/미완료'" />
            </p>
            <p class="mt-0.5 text-[12px] text-muted tabular-nums">{{ formatBytes(l.sizeBytes) }} · {{ formatDate(l.updatedAt || l.createdAt) || '–' }}<template v-if="l.uploadedByName"> · {{ l.uploadedByName }}</template></p>
          </div>
          <div class="flex gap-2">
            <button class="h-11 rounded-control btn-2 px-3 text-[13px] font-medium text-ink md:h-8" @click="openEdit(l)">수정</button>
            <button class="h-11 rounded-control btn-2 px-3 text-[13px] font-medium text-negative md:h-8" @click="confirmTarget = l">삭제</button>
          </div>
        </li>
      </ul>
    </section>

    <!-- 수정 -->
    <Modal :open="Boolean(editTarget)" title="강의 수정" @close="editTarget = null">
      <div class="space-y-3">
        <div>
          <label for="edit-lecture-title" class="mb-1 block text-[13px] font-medium text-ink">제목</label>
          <input id="edit-lecture-title" v-model="edit.title" class="field-input" />
        </div>
        <div>
          <label for="edit-lecture-desc" class="mb-1 block text-[13px] font-medium text-ink">설명</label>
          <textarea id="edit-lecture-desc" v-model="edit.description" rows="4" class="w-full resize-y rounded-control border border-control bg-surface p-3 text-[14px] leading-6 text-ink focus-visible:border-accent"></textarea>
        </div>
        <p v-if="editError" class="text-[13px] text-negative" role="alert">{{ editError }}</p>
      </div>
      <template #footer>
        <button class="h-11 rounded-control btn-2 px-4 text-[14px] font-medium text-ink md:h-10" @click="editTarget = null">취소</button>
        <button :disabled="savingEdit || !edit.title.trim()" class="h-11 rounded-control bg-primary px-5 text-[14px] font-medium text-white hover:bg-primaryHover disabled:opacity-50 md:h-10" @click="saveEdit">{{ savingEdit ? '저장 중...' : '저장' }}</button>
      </template>
    </Modal>

    <!-- 삭제 확인 -->
    <Modal :open="Boolean(confirmTarget)" title="강의 삭제" @close="confirmTarget = null">
      <p class="text-[14px] leading-6 text-ink">“{{ confirmTarget?.title }}” 강의를 삭제할까요? 삭제하면 영상도 함께 지워지며 되돌릴 수 없습니다.</p>
      <template #footer>
        <button class="h-11 rounded-control btn-2 px-4 text-[14px] font-medium text-ink md:h-10" @click="confirmTarget = null">취소</button>
        <button :disabled="deleting" class="h-11 rounded-control bg-negative px-5 text-[14px] font-medium text-white disabled:opacity-50 md:h-10" @click="remove">{{ deleting ? '삭제 중...' : '삭제' }}</button>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { completeLecture, createLecture, deleteLecture, listAdminLectures, updateLecture } from '../api/acdc';
import { putFile } from '../api/client';
import { contentTypeOf, formatBytes, validateLectureFile } from '../composables/media';
import { formatDate } from '../composables/stage';
import Modal from '../components/ui/Modal.vue';
import PageHeader from '../components/ui/PageHeader.vue';
import StatusPill from '../components/ui/StatusPill.vue';

const lectures = ref([]);
const loading = ref(true);
const listError = ref('');
const message = ref('');
const messageError = ref(false);
const showMessage = (text, isError = false) => {
  message.value = text;
  messageError.value = isError;
};

const load = async () => {
  try {
    lectures.value = (await listAdminLectures()) || [];
    listError.value = '';
  } catch (error) {
    listError.value = error.message || '강의 목록을 불러오지 못했습니다.';
  } finally {
    loading.value = false;
  }
};

// 업로드: 강의 생성(업로드 URL 발급) → 스토리지로 PUT(진행률·취소) → 완료 통보
const fileInput = ref(null);
const form = reactive({ title: '', description: '', file: null });
const fileError = ref('');
const uploading = ref(false);
const uploadDone = ref(false);
const uploadError = ref('');
const progress = ref(0);
const stepLabel = ref('');
let controller = null;
const canUpload = computed(() => Boolean(form.title.trim() && form.file && !fileError.value));

const warnBeforeUnload = (event) => {
  event.preventDefault();
  event.returnValue = '';
};

const onFile = (event) => {
  const file = event.target.files?.[0] || null;
  form.file = file;
  fileError.value = file ? validateLectureFile(file) : '';
  uploadDone.value = false;
  if (file && !form.title.trim()) form.title = file.name.replace(/\.[^.]+$/, '');
};

const upload = async () => {
  if (!canUpload.value || uploading.value) return;
  const problem = validateLectureFile(form.file);
  if (problem) {
    fileError.value = problem;
    return;
  }
  uploading.value = true;
  uploadError.value = '';
  uploadDone.value = false;
  progress.value = 0;
  stepLabel.value = '업로드 준비';
  controller = new AbortController();
  window.addEventListener('beforeunload', warnBeforeUnload);
  let created = null;
  try {
    const res = await createLecture({
      title: form.title.trim(),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      fileName: form.file.name,
      contentType: contentTypeOf(form.file),
      sizeBytes: form.file.size
    });
    created = res.lecture;
    stepLabel.value = '업로드 중';
    await putFile(res.upload, form.file, { onProgress: (ratio) => (progress.value = ratio), signal: controller.signal });
    stepLabel.value = '마무리 중';
    await completeLecture(created.id);
    uploadDone.value = true;
    form.title = '';
    form.description = '';
    form.file = null;
    if (fileInput.value) fileInput.value.value = '';
  } catch (error) {
    if (error.name === 'AbortError') {
      uploadError.value = '업로드를 취소했습니다.';
      if (created) await deleteLecture(created.id).catch(() => {}); // 미완료 항목을 정리한다(실패해도 목록에서 삭제할 수 있다)
    } else {
      uploadError.value = error.message || '업로드하지 못했습니다. 목록의 미완료 항목은 삭제할 수 있습니다.';
    }
  } finally {
    uploading.value = false;
    controller = null;
    window.removeEventListener('beforeunload', warnBeforeUnload);
    await load();
  }
};

const cancelUpload = () => controller?.abort();

// 수정
const editTarget = ref(null);
const edit = reactive({ title: '', description: '' });
const editError = ref('');
const savingEdit = ref(false);
const openEdit = (l) => {
  editTarget.value = l;
  edit.title = l.title || '';
  edit.description = l.description || '';
  editError.value = '';
};
const saveEdit = async () => {
  const target = editTarget.value;
  savingEdit.value = true;
  editError.value = '';
  try {
    await updateLecture(target.id, { title: edit.title.trim(), description: edit.description.trim() });
    editTarget.value = null;
    showMessage('저장했습니다.');
    await load();
  } catch (error) {
    editError.value = error.message || '저장하지 못했습니다.';
  } finally {
    savingEdit.value = false;
  }
};

// 삭제
const confirmTarget = ref(null);
const deleting = ref(false);
const remove = async () => {
  const target = confirmTarget.value;
  deleting.value = true;
  try {
    await deleteLecture(target.id);
    showMessage('삭제했습니다.');
    await load();
  } catch (error) {
    showMessage(error.message || '삭제하지 못했습니다.', true);
  } finally {
    deleting.value = false;
    confirmTarget.value = null;
  }
};

onMounted(load);
onBeforeUnmount(() => {
  controller?.abort();
  window.removeEventListener('beforeunload', warnBeforeUnload);
});
</script>
