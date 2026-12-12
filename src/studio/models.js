// 설계실 문서의 빈 모양과 명세 JSON 내보내기

import { DEFAULT_OPERATOR, FEEDBACK_OPTS } from './constants.js';
import { uid, nowISO, clip } from './util.js';

export function blankProfile() {
  return {
    id: uid('p_'), name: '', orgType: '중앙부처', operator: DEFAULT_OPERATOR,
    competencyStructure: '단층', competencies: [], matrix: '', ratingScale: '5점 절대평정 (1 매우미흡 ~ 5 매우우수)',
    participantLabel: '실습대상자', roleTitles: '사무관 / 과장', orgHierarchy: '부 – 국 – 과',
    methods: '서류함 60분 작성 · 10분 준비 · 20분 인터뷰', taskStructure: '해결과제 2건',
    answerFormat: '지정 양식, 과제당 최대 2쪽', ftGuideSections: '자료요약표 · 역량별 관찰포인트 · FT 질문표',
    feedbackDesign: FEEDBACK_OPTS[0], fictionRules: '가상 국가명을 설정하고 모든 기관·단체·언론사·인물을 가상 명칭으로 쓴다.',
    designTokens: '표지 보안표기 대외비 · 헤더 네이비 · 푸터에 운영기관명', createdAt: nowISO(),
  };
}

export function blankTask(profileId) {
  return {
    id: uid('t_'), profileId: profileId || '', title: '', status: '의뢰',
    request: { topic: '', grade: '', method: '서류함', difficulty: '보통', minutes: 60, note: '' },
    spec: null, materials: [], createdAt: nowISO(),
  };
}

/** 자료 수정 기록. 변경 전·후 본문은 앞부분만 남긴다. */
export function editRecord(task, material, before, after, direction, reason) {
  return {
    id: uid('e_'), taskId: task.id, profileId: task.profileId, materialId: material.id,
    materialName: material.name, materialType: material.type, direction, reason,
    beforeChars: before.length, afterChars: after.length,
    before: clip(before, 1800), after: clip(after, 1800), at: nowISO(),
  };
}

export function safeName(task) {
  const s = (task.title || task.request.topic || '과제').replace(/[^\w가-힣 ._-]/g, '').trim();
  return s ? s.slice(0, 60) : '과제';
}

export function exportBundle(task, p, edits) {
  return {
    생성일: nowISO(),
    기관프로파일: p ? {
      기관명: p.name, 유형: p.orgType, 운영기관: p.operator, 역량구조: p.competencyStructure,
      역량사전: p.competencies, 평정체계: p.ratingScale, 대상호칭: p.participantLabel, 직위체계: p.roleTitles,
      조직계통: p.orgHierarchy, 기법시간: p.methods, 과제구조: p.taskStructure, 답안양식: p.answerFormat,
      FT가이드구성: p.ftGuideSections, 피드백설계: p.feedbackDesign, 명명규칙: p.fictionRules, 디자인: p.designTokens,
    } : null,
    FT가이드: task.guide || null,
    의뢰: task.request,
    설계명세: task.spec,
    자료: (task.materials || []).map((m) => ({ id: m.id, name: m.name, type: m.type, purpose: m.purpose, links: m.links, 본문: m.body })),
    수정이력: (edits || []).filter((e) => e.taskId === task.id)
      .map((e) => ({ 자료: e.materialName, 방향: e.direction, 사유: e.reason, 분량변화: e.afterChars - e.beforeChars })),
  };
}
