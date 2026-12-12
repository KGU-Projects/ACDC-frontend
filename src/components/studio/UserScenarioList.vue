<template>
  <section class="mt-4 rounded-card border border-line bg-surface p-6 shadow-card" aria-labelledby="user-scenarios-title">
    <h2 id="user-scenarios-title" class="text-[16px] font-semibold text-ink">사용자가 공개한 과제</h2>
    <p class="field-hint">내리면 다른 사용자의 목록에서 사라집니다. 만든 사람은 계속 볼 수 있습니다.</p>
    <p v-if="error" role="alert" class="mt-2 text-[14px] text-negative">{{ error }}</p>
    <p v-if="!error && !items.length" class="mt-3 text-[14px] text-muted">공개된 사용자 과제가 없습니다.</p>
    <ul v-else class="mt-3 divide-y divide-rule">
      <li v-for="s in items" :key="s.id" class="flex flex-wrap items-center justify-between gap-2 py-2">
        <span class="min-w-0 text-[14px] text-ink">{{ s.title }}</span>
        <button type="button" class="btn-2 h-11 px-3 text-[13px] md:h-9" @click="unpublish(s)">내리기</button>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { fetchUserScenarios, unpublishUserScenario } from '../../api/studio';

const items = ref([]);
const error = ref('');

const load = async () => {
  try {
    items.value = await fetchUserScenarios();
    error.value = '';
  } catch (e) {
    error.value = e.message || '목록을 불러오지 못했습니다.';
  }
};

const unpublish = async (scenario) => {
  if (!window.confirm(`'${scenario.title}' 과제를 내릴까요?`)) return;
  try {
    await unpublishUserScenario(scenario.id);
    await load();
  } catch (e) {
    error.value = e.message || '내리지 못했습니다.';
  }
};

onMounted(load);
</script>
