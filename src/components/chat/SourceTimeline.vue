<template>
  <!-- 근거: 어느 강의의 어느 지점인지 눈금으로 보여 주고, 누르면 그 시점으로 간다 -->
  <button type="button" class="group flex w-full items-center gap-3 rounded-control border border-line bg-surface px-3 py-2 text-left hover:border-accentLine hover:bg-accentTint" @click="go">
    <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-onPrimary" aria-hidden="true"><AppIcon name="play" :size="13" /></span>
    <span class="min-w-0 flex-1">
      <span class="block truncate text-[12px] font-medium text-ink" :title="source.title">{{ source.title }}</span>
      <span class="mt-1 flex items-center gap-2">
        <span class="relative h-[3px] flex-1 rounded-full bg-track" aria-hidden="true">
          <template v-if="position !== null">
            <span class="absolute inset-y-0 left-0 rounded-full bg-accent" :style="{ width: `${position}%` }"></span>
            <span class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent" :style="{ left: `${position}%` }"></span>
          </template>
          <span v-else class="absolute inset-0 rounded-full bg-accent"></span>
        </span>
        <span class="shrink-0 text-[12px] tabular-nums text-accentInk">{{ timeLabel(source.startSec) }}</span>
      </span>
    </span>
  </button>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '../ui/AppIcon.vue';
import { chat } from '../../composables/useLectureChat';
import { positionPercent, sourceRoute, timeLabel } from '../../lecture/citation';

const props = defineProps({ source: { type: Object, required: true } });
const emit = defineEmits(['jump']);
const router = useRouter();
const position = computed(() => positionPercent(props.source.startSec, props.source.durationSec));

const go = async () => {
  emit('jump');
  await router.push(sourceRoute(props.source));
  // 같은 근거를 다시 눌러 주소가 그대로여도 그 시점으로 돌아간다
  chat.jump += 1;
};
</script>
