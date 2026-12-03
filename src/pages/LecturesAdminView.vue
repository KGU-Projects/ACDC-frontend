<template>
  <div>
    <PageHeader title="강의 관리" subtitle="강의 영상을 올리고 제목·설명을 고치거나 삭제합니다. 업로드를 마친 강의는 로그인한 모든 사용자가 볼 수 있습니다.">
      <template #actions>
        <RouterLink to="/lectures" class="inline-flex h-11 items-center rounded-control btn-2 px-4 text-[14px] font-medium text-ink md:h-10">강의 목록 보기</RouterLink>
      </template>
    </PageHeader>

    <!-- 저장 공간 사용량(R2일 때만) -->
    <section v-if="showUsage" class="mb-3 rounded-card border border-line bg-surface p-5" aria-labelledby="storage-usage-title">
      <h2 id="storage-usage-title" class="mb-2 text-[16px] font-semibold text-ink">저장 공간</h2>
      <div class="mb-2 flex h-2 overflow-hidden rounded-chip bg-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="usedPercent" aria-label="저장 공간 사용률">
        <div class="h-full bg-accent" :style="{ width: `${usedPercent}%` }"></div>
        <div v-if="reservedPercent" class="h-full" :style="{ width: `${reservedPercent}%`, background: 'var(--pill-warning-fg)' }"></div>
      </div>
      <p class="text-[13px] tabular-nums text-ink">사용 {{ formatBytes(usage.usedBytes) }} / {{ formatBytes(usage.quotaBytes) }} · 남은 {{ formatBytes(usage.remainingBytes) }}</p>
      <p v-if="usage.reservedBytes > 0" class="mt-1 text-[12px] tabular-nums text-muted">업로드 진행 중 예약분 {{ formatBytes(usage.reservedBytes) }}</p>
    </section>

    <!-- 업로드 -->
    <section class="mb-3 rounded-card border border-line bg-surface p-5" aria-labelledby="lecture-upload-title">
      <h2 id="lecture-upload-title" class="mb-3 text-[16px] font-semibold text-ink">새 강의 업로드</h2>
      <div class="grid gap-4 lg:grid-cols-2">
        <div class="space-y-3">
          <div>
            <label for="lecture-title" class="mb-1 block text-[13px] font-medium text-ink">제목</label>
            <input id="lecture-title" v-model="form.title" class="field-input" />
          </div>
          <div>
            <label for="lecture-desc" class="mb-1 block text-[13px] font-medium text-ink">설명 (선택)</label>
            <textarea id="lecture-desc" v-model="form.description" rows="3" class="w-full resize-y rounded-control border border-control bg-surface p-3 text-[14px] leading-6 text-ink focus-visible:border-accent disabled:bg-ground"></textarea>
          </div>
        </div>
        <div>
          <label for="lecture-file" class="mb-1 block text-[13px] font-medium text-ink">영상 파일 (MP4·WebM·MOV, 최대 2GB)</label>
          <input id="lecture-file" ref="fileInput" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" class="block w-full text-[13px] text-muted file:mr-3 file:h-9 file:rounded-control file:border-0 file:bg-secondary file:px-3 file:text-[13px] file:font-medium file:text-ink" @change="onFile" />
          <p v-if="form.file" class="mt-2 text-[12px] text-muted tabular-nums">{{ form.file.name }} · {{ formatBytes(form.file.size) }}</p>
          <p v-if="fileError || sizeError" class="mt-2 text-[13px] text-negative" role="alert">{{ fileError || sizeError }}</p>
        </div>
      </div>

      <p v-if="started" class="mt-3 text-[13px] text-muted" role="status">업로드를 시작했습니다. 다른 메뉴로 이동해도 계속되며, 진행 상황은 화면 오른쪽 아래에서 볼 수 있습니다. 브라우저를 닫지 마세요.</p>

      <div class="mt-4 flex flex-wrap gap-2">
        <button :disabled="!canUpload" class="h-11 rounded-control bg-primary px-5 text-[14px] font-medium text-white hover:bg-primaryHover disabled:opacity-50 md:h-10" @click="upload">업로드</button>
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
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { deleteLecture, getMediaUsage, listAdminLectures, updateLecture } from '../api/acdc';
import { useUploads } from '../composables/useUploads';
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

// 사용량: local 저장소이거나 조회에 실패하면 막대를 숨기고 업로드 전 용량 검사도 하지 않는다(서버가 최종 판단)
const usage = ref(null);
const showUsage = computed(() => Boolean(usage.value && usage.value.storage !== 'local' && usage.value.quotaBytes > 0));
const usedPercent = computed(() => (showUsage.value ? Math.min(100, (usage.value.usedBytes / usage.value.quotaBytes) * 100) : 0));
const reservedPercent = computed(() => (showUsage.value ? Math.min(100 - usedPercent.value, (usage.value.reservedBytes / usage.value.quotaBytes) * 100) : 0));
const loadUsage = async () => {
  try {
    usage.value = await getMediaUsage();
  } catch {
    usage.value = null;
  }
};

const load = async () => {
  loadUsage();
  try {
    lectures.value = (await listAdminLectures()) || [];
    listError.value = '';
  } catch (error) {
    listError.value = error.message || '강의 목록을 불러오지 못했습니다.';
  } finally {
    loading.value = false;
  }
};

// 업로드는 전역 업로드 매니저가 맡는다(페이지를 이동해도 이어진다). 여기서는 시작만 하고, 끝나면 목록을 다시 읽는다.
const uploads = useUploads();
const fileInput = ref(null);
const form = reactive({ title: '', description: '', file: null });
const fileError = ref('');
const started = ref(false);
const sizeError = computed(() =>
  showUsage.value && form.file && form.file.size > usage.value.remainingBytes ? `남은 용량(${formatBytes(usage.value.remainingBytes)})보다 큽니다.` : ''
);
const canUpload = computed(() => Boolean(form.title.trim() && form.file && !fileError.value && !sizeError.value));

const onFile = (event) => {
  const file = event.target.files?.[0] || null;
  form.file = file;
  fileError.value = file ? validateLectureFile(file) : '';
  if (file && !form.title.trim()) form.title = file.name.replace(/\.[^.]+$/, '');
};

// 매니저의 작업이 끝나거나(완료·실패·취소) 시작될 때마다 목록을 갱신한다
watch(
  () => uploads.state.tick,
  () => load()
);

const upload = () => {
  if (!canUpload.value) return;
  const problem = validateLectureFile(form.file);
  if (problem) {
    fileError.value = problem;
    return;
  }
  uploads.startLecture({ title: form.title, description: form.description, file: form.file, contentType: contentTypeOf(form.file) });
  started.value = true;
  form.title = '';
  form.description = '';
  form.file = null;
  if (fileInput.value) fileInput.value.value = '';
  // 강의가 만들어지면(미완료 항목) 목록에 보이도록 잠시 뒤 한 번 더 읽는다
  setTimeout(load, 1500);
};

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
</script>
