import { createApp } from 'vue';
import App from './App.vue';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './style.css';
import router from './router'; // 방금 위에서 완성한 router.js 파일을 임포트
import { useTheme } from './composables/useTheme';

useTheme(); // 저장된 테마 적용과 OS 설정 변화 감지를 시작한다(첫 페인트 적용은 index.html).
createApp(App).use(router).mount('#app');