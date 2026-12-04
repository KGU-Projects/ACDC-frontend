<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-ground px-4 py-10">
    <div class="w-full max-w-[400px]">
      <div class="mb-8"><BrandMark size="lg" /></div>

      <div class="rounded-card border border-line bg-surface p-6 sm:p-8 shadow-card">
        <h1 class="text-[28px] font-semibold leading-9 tracking-[-0.02em] text-ink">로그인</h1>

        <form class="mt-6" @submit.prevent="handleLogin">
          <div class="mb-4">
            <label for="loginId" class="field-label">아이디</label>
            <input v-model="loginId" type="text" id="loginId" class="field-input" autocomplete="username" autocapitalize="none" spellcheck="false" :disabled="isSubmitting" required>
          </div>

          <div class="mb-5">
            <label for="password" class="field-label">비밀번호</label>
            <input v-model="password" type="password" id="password" class="field-input" autocomplete="current-password" :disabled="isSubmitting" required>
          </div>

          <p v-if="errorMessage" class="field-error mb-3" role="alert">{{ errorMessage }}</p>

          <button type="submit" :disabled="isSubmitting" class="btn-primary">
            {{ isSubmitting ? '로그인 중...' : '로그인' }}
          </button>
        </form>

        <div class="my-5 border-t border-rule"></div>

        <button type="button" @click="startGoogleLogin" :disabled="isSubmitting" class="btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Google 계정으로 계속하기
        </button>
      </div>

      <p class="mt-5 text-center text-[14px] text-muted">
        아직 계정이 없으신가요?
        <a href="#" @click.prevent="goToSignup" class="link-text ml-1">회원가입</a>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import BrandMark from '../components/ui/BrandMark.vue';
import { getGoogleOAuthUrl, login, saveAuthSession } from '../api/auth';
import { normalizeLoginId, validateLoginId } from '../composables/loginId';

const loginId = ref('');
const password = ref('');
const isSubmitting = ref(false);
const errorMessage = ref('');
const router = useRouter();

const handleLogin = async () => {
    if (!loginId.value.trim() || !password.value) {
        errorMessage.value = '아이디와 비밀번호를 모두 입력해주세요.';
        return;
    }
    const idError = validateLoginId(loginId.value);
    if (idError) {
        errorMessage.value = idError;
        return;
    }

    isSubmitting.value = true;
    errorMessage.value = '';

    try {
        const authData = await login({
            loginId: normalizeLoginId(loginId.value),
            password: password.value
        });

        if (!authData?.accessToken || !authData?.refreshToken) {
            throw new Error('서버로부터 올바른 토큰을 받지 못했습니다.');
        }

        saveAuthSession(authData);
        router.push('/home');
    } catch (error) {
        console.error("로그인 에러:", error);
        errorMessage.value = error.message || '로그인에 실패했습니다.';
    } finally {
        isSubmitting.value = false;
    }
};

const startGoogleLogin = () => {
    window.location.href = getGoogleOAuthUrl();
};

const goToSignup = () => {
    router.push('/signup');
};
</script>
