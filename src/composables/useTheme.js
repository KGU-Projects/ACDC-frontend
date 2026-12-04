import { ref } from 'vue';

// 테마 선택: 'light' | 'dark' | 'system'(OS 설정을 따름). 선택은 localStorage에 저장한다.
// 첫 페인트 전의 적용은 index.html의 인라인 스크립트가 같은 키·규칙으로 한다.
export const THEME_KEY = 'acdc-theme';
export const THEME_MODES = ['light', 'dark', 'system'];

const read = () => {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return THEME_MODES.includes(v) ? v : 'system';
  } catch {
    return 'system';
  }
};

const mode = ref(read());
let media = null;

const resolve = (m) => (m === 'system' ? (media?.matches ? 'dark' : 'light') : m);

const apply = () => {
  document.documentElement.setAttribute('data-theme', resolve(mode.value));
};

let started = false;
const start = () => {
  if (started) return;
  started = true;
  media = window.matchMedia('(prefers-color-scheme: dark)');
  // 시스템 모드일 때만 OS 설정 변화를 따라간다.
  media.addEventListener('change', () => {
    if (mode.value === 'system') apply();
  });
  apply();
};

export const useTheme = () => {
  start();
  const setMode = (next) => {
    if (!THEME_MODES.includes(next)) return;
    mode.value = next;
    try {
      if (next === 'system') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      /* 저장이 막혀도 이번 방문에는 적용된다 */
    }
    apply();
  };
  return { mode, setMode };
};
