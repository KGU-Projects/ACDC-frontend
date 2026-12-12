<template>
  <div>
    <PageHeader title="강의 관리" subtitle="강의 영상을 올리고 제목·설명을 고치거나 삭제합니다. 업로드를 마친 강의는 로그인한 모든 사용자가 볼 수 있습니다.">
      <template #actions>
        <RouterLink to="/lectures" class="inline-flex h-11 items-center rounded-control btn-2 px-4 text-[14px] font-medium text-ink md:h-10">강의 목록 보기</RouterLink>
      </template>
    </PageHeader>

    <!-- 업로드 -->
    <section class="mb-4 rounded-card border border-line bg-surface p-6 shadow-card" aria-labelledby="lecture-upload-title">
      <h2 id="lecture-upload-title" class="mb-3 text-[16px] font-semibold text-ink">새 강의 업로드</h2>
      <div class="grid gap-4 lg:grid-cols-2">
        <div class="space-y-3">
          <div>
            <label for="lecture-title" class="mb-1 block text-[14px] font-medium text-ink">제목</label>
            <input id="lecture-title" v-model="form.title" class="field-input" />
          </div>
          <div>
            <label for="lecture-desc" class="mb-1 block text-[14px] font-medium text-ink">설명 (선택)</label>
            <textarea id="lecture-desc" v-model="form.description" rows="3" class="w-full resize-y rounded-control border border-control bg-surface p-3 text-[14px] leading-6 text-ink focus-visible:border-accent disabled:bg-ground"></textarea>
          </div>
        </div>
        <div>
          <label for="lecture-file" class="mb-1 block text-[14px] font-medium text-ink">영상 파일 (MP4·WebM·MOV, 최대 2GB)</label>
          <input id="lecture-file" ref="fileInput" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" class="block w-full text-[14px] text-muted file:mr-3 file:h-9 file:rounded-control file:border-0 file:bg-secondary file:px-3 file:text-[14px] file:font-medium file:text-ink" @change="onFile" />
          <p v-if="form.file" class="mt-2 text-[12px] text-muted tabular-nums">{{ form.file.name }} · {{ formatBytes(form.file.size) }}</p>
          <p v-if="fileError" class="mt-2 text-[14px] text-negative" role="alert">{{ fileError }}</p>
        </div>
      </div>

      <p v-if="started" class="mt-3 text-[14px] text-muted" role="status">업로드를 시작했습니다. 다른 메뉴로 이동해도 계속되며, 진행 상황은 화면 오른쪽 아래에서 볼 수 있습니다. 브라우저를 닫지 마세요.</p>

      <div class="mt-4 flex flex-wrap gap-2">
        <button :disabled="!canUpload" class="h-11 rounded-control bg-primary px-5 text-[14px] font-medium text-onPrimary hover:bg-primaryHover disabled:opacity-50 md:h-10" @click="upload">업로드</button>
      </div>
    </section>

    <!-- 목록 -->
    <section class="rounded-card border border-line bg-surface p-6 shadow-card" aria-labelledby="lecture-list-title">
      <div class="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="lecture-list-title" class="text-[16px] font-semibold text-ink">등록된 강의</h2>
        <span class="text-[12px] text-muted tabular-nums">{{ lectures.length }}개</span>
      </div>
      <div v-if="untranscribed.length" class="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-control bg-accentTint px-4 py-3">
        <p class="text-[14px] text-ink">챗봇이 아직 읽지 못한 강의가 {{ untranscribed.length }}개 있습니다.</p>
        <button type="button" class="h-11 rounded-control bg-primary px-4 text-[14px] font-medium text-onPrimary hover:bg-primaryHover md:h-9" @click="transcriptTargets = untranscribed">자막 모두 만들기</button>
      </div>
      <p v-if="listError" class="mb-3 text-[14px] text-negative" role="alert">{{ listError }}</p>
      <p v-else-if="!lectures.length && !loading" class="rounded-card border border-dashed border-dash px-4 py-3 text-[14px] text-muted">등록된 강의가 없습니다.</p>
      <p v-if="message" class="mb-3 text-[14px]" :class="messageError ? 'text-negative' : 'text-positive'" :role="messageError ? 'alert' : 'status'">{{ message }}</p>
      <ul class="divide-y divide-rule border-t border-rule">
        <li v-for="l in lectures" :key="l.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
          <div class="min-w-0 flex-1 basis-56">
            <p class="flex items-center gap-2 text-[14px] font-medium text-ink">
              <component :is="l.status === 'READY' ? RouterLink : 'span'" v-bind="l.status === 'READY' ? { to: `/lectures/${l.id}` } : {}" class="min-w-0 truncate" :class="l.status === 'READY' ? 'hover:underline' : ''">{{ l.title }}</component>
              <StatusPill :tone="l.status === 'READY' ? 'positive' : 'warning'" :label="l.status === 'READY' ? '공개' : '업로드 중/미완료'" />
              <StatusPill v-if="l.status === 'READY'" :tone="TRANSCRIPT[l.transcriptStatus]?.tone || 'neutral'" :label="TRANSCRIPT[l.transcriptStatus]?.label || '자막 없음'" />
            </p>
            <p class="mt-0.5 text-[12px] text-muted tabular-nums">{{ formatBytes(l.sizeBytes) }} · {{ formatDate(l.updatedAt || l.createdAt) || '–' }}<template v-if="l.uploadedByName"> · {{ l.uploadedByName }}</template></p>
          </div>
          <div class="flex gap-2">
            <button v-if="l.status === 'READY' && !['PENDING', 'PROCESSING'].includes(l.transcriptStatus)" class="h-11 rounded-control btn-2 px-3 text-[14px] font-medium text-ink md:h-8" @click="l.transcriptStatus === 'READY' ? (transcriptTargets = [l]) : transcribe([l])">{{ l.transcriptStatus === 'READY' ? '자막 다시 만들기' : '자막 만들기' }}</button>
            <button class="h-11 rounded-control btn-2 px-3 text-[14px] font-medium text-ink md:h-8" @click="openEdit(l)">수정</button>
            <button class="h-11 rounded-control btn-2 px-3 text-[14px] font-medium text-negative md:h-8" @click="confirmTarget = l">삭제</button>
          </div>
        </li>
      </ul>
    </section>

    <!-- 수정 -->
    <Modal :open="Boolean(editTarget)" title="강의 수정" @close="editTarget = null">
      <div class="space-y-3">
        <div>
          <label for="edit-lecture-title" class="mb-1 block text-[14px] font-medium text-ink">제목</label>
          <input id="edit-lecture-title" v-model="edit.title" class="field-input" />
        </div>
        <div>
          <label for="edit-lecture-desc" class="mb-1 block text-[14px] font-medium text-ink">설명</label>
          <textarea id="edit-lecture-desc" v-model="edit.description" rows="4" class="w-full resize-y rounded-control border border-control bg-surface p-3 text-[14px] leading-6 text-ink focus-visible:border-accent"></textarea>
        </div>
        <p v-if="editError" class="text-[14px] text-negative" role="alert">{{ editError }}</p>
      </div>
      <template #footer>
        <button class="h-11 rounded-control btn-2 px-4 text-[14px] font-medium text-ink md:h-10" @click="editTarget = null">취소</button>
        <button :disabled="savingEdit || !edit.title.trim()" class="h-11 rounded-control bg-primary px-5 text-[14px] font-medium text-onPrimary hover:bg-primaryHover disabled:opacity-50 md:h-10" @click="saveEdit">{{ savingEdit ? '저장 중...' : '저장' }}</button>
      </template>
    </Modal>

    <Modal :open="transcriptTargets.length > 0" title="자막 만들기" @close="transcriptTargets = []">
      <p class="text-[14px] leading-6 text-ink">강의 {{ transcriptTargets.length }}개의 음성을 AI로 받아씁니다. 영상 길이에 비례해 AI 사용 비용이 들고, 한 번에 하나씩 처리해 시간이 걸립니다.</p>
      <template #footer>
        <button class="h-11 rounded-control btn-2 px-4 text-[14px] font-medium text-ink md:h-10" @click="transcriptTargets = []">취소</button>
        <button class="h-11 rounded-control bg-primary px-5 text-[14px] font-medium text-onPrimary hover:bg-primaryHover md:h-10" @click="transcribe(transcriptTargets)">자막 만들기</button>
      </template>
    </Modal>

    <!-- 삭제 확인 -->
    <Modal :open="Boolean(confirmTarget)" title="강의 삭제" @close="confirmTarget = null">
      <p class="text-[14px] leading-6 text-ink">“{{ confirmTarget?.title }}” 강의를 삭제할까요? 삭제하면 영상도 함께 지워지며 되돌릴 수 없습니다.</p>
      <template #footer>
        <button class="h-11 rounded-control btn-2 px-4 text-[14px] font-medium text-ink md:h-10" @click="confirmTarget = null">취소</button>
        <button :disabled="deleting" class="h-11 rounded-control bg-negative px-5 text-[14px] font-medium text-onNegative disabled:opacity-50 md:h-10" @click="remove">{{ deleting ? '삭제 중...' : '삭제' }}</button>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { deleteLecture, listAdminLectures, requestTranscript, updateLecture } from '../api/acdc';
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

// 업로드는 전역 업로드 매니저가 맡는다(페이지를 이동해도 이어진다). 여기서는 시작만 하고, 끝나면 목록을 다시 읽는다.
const uploads = useUploads();
const fileInput = ref(null);
const form = reactive({ title: '', description: '', file: null });
const fileError = ref('');
const started = ref(false);
const canUpload = computed(() => Boolean(form.title.trim() && form.file && !fileError.value));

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

// 강의 챗봇용 자막
const TRANSCRIPT = {
  PENDING: { label: '자막 대기', tone: 'warning' },
  PROCESSING: { label: '자막 만드는 중', tone: 'warning' },
  READY: { label: '자막 준비됨', tone: 'accent' },
  FAILED: { label: '자막 실패', tone: 'negative' }
};
const transcriptTargets = ref([]);
const untranscribed = computed(() => lectures.value.filter((l) => l.status === 'READY' && ['NONE', 'FAILED'].includes(l.transcriptStatus)));

const transcribe = async (targets) => {
  transcriptTargets.value = [];
  try {
    for (const l of [...targets]) await requestTranscript(l.id);
    showMessage('자막 만들기를 시작했습니다. 다른 화면으로 이동해도 계속됩니다.');
  } catch (error) {
    showMessage(error.message || '자막을 요청하지 못했습니다.', true);
  }
  await load();
};

// 자막을 만드는 동안에는 상태를 다시 읽는다
const poll = setInterval(() => {
  if (lectures.value.some((l) => ['PENDING', 'PROCESSING'].includes(l.transcriptStatus))) load();
}, 5000);
onBeforeUnmount(() => clearInterval(poll));

onMounted(load);
</script>
