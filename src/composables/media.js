// 강의 영상 업로드 제한(서버와 같은 값). 클라이언트에서도 미리 검사한다.
export const LECTURE_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const LECTURE_MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2GB

const EXT_TYPES = { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };

// 브라우저가 .mov의 type을 비워 두는 경우가 있어 확장자로 보충한다.
export const contentTypeOf = (file) => file.type || EXT_TYPES[(file.name.split('.').pop() || '').toLowerCase()] || '';

/** 업로드할 수 없는 파일이면 이유(한국어)를, 괜찮으면 빈 문자열을 돌려준다. */
export const validateLectureFile = (file) => {
  if (!file) return '파일을 선택해 주세요.';
  if (!LECTURE_TYPES.includes(contentTypeOf(file))) return 'MP4, WebM, MOV 영상만 올릴 수 있습니다.';
  if (file.size <= 0) return '빈 파일입니다.';
  if (file.size > LECTURE_MAX_BYTES) return '파일이 2GB를 넘습니다.';
  return '';
};

export const formatBytes = (bytes) => {
  const n = Number(bytes) || 0;
  const mb = n / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)}GB`;
  return `${Math.max(0.1, mb).toFixed(1)}MB`;
};
