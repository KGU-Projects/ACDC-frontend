<template>
  <div class="inline-flex items-center rounded-control border border-line bg-surface p-0.5" role="radiogroup" aria-label="화면 테마">
    <button
      v-for="o in OPTIONS"
      :key="o.value"
      type="button"
      role="radio"
      :aria-checked="mode === o.value"
      :aria-label="o.label"
      :title="o.label"
      class="flex items-center justify-center rounded-[6px]"
      :class="[large ? 'h-11 w-11' : 'h-7 w-7', mode === o.value ? 'bg-accentTint text-accentInk' : 'text-muted hover:bg-hover hover:text-ink']"
      @click="setMode(o.value)"
    >
      <AppIcon :name="o.icon" :size="16" />
    </button>
  </div>
</template>

<script setup>
import AppIcon from './AppIcon.vue';
import { useTheme } from '../../composables/useTheme';

defineProps({ large: { type: Boolean, default: false } });
const { mode, setMode } = useTheme();
const OPTIONS = [
  { value: 'light', label: '라이트', icon: 'sun' },
  { value: 'dark', label: '다크', icon: 'moon' },
  { value: 'system', label: '시스템 설정 따르기', icon: 'monitor' }
];
</script>
