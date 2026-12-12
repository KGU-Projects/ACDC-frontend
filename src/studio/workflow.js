// 생성 절차: 화면 데이터로 요청 입력을 만들고 응답을 문서에 반영한다.
// gen(feature, input)은 POST /studio/ai/{feature}를 부르는 함수다. 지시문은 AI 서버에 있다.

import { blocksToText } from './blocks.js';
import { profileBrief, subKeys } from './comps.js';
import { MATERIAL_TYPES } from './constants.js';
import { leadSample, patternContext } from './context.js';
import { feedbackMode, gArr } from './guide.js';
import { dedupePhrase, tplDigest } from './template.js';
import { clip, nowISO } from './util.js';

const bad = (message = '응답 형식이 맞지 않습니다. 다시 시도하세요') => new Error(message);

export function specInput(samples, task, p) {
  const r = task.request;
  const lead = leadSample(samples, p.id, r.method);
  return {
    profileBrief: profileBrief(p),
    pattern: patternContext(samples, p.id, r.method),
    leadRules: lead ? [
      `1. 자료 수를 ${lead.style.materialCount || lead.style.materialList.length}건에 맞추십시오. 특별한 이유 없이 늘리거나 줄이지 마십시오.`,
      '2. 자료의 순서와 유형 구성을 그대로 따르십시오. 샘플의 n번째 자료가 신문기사였다면 새 과제의 n번째도 신문기사입니다.',
      '3. 자료마다 target_chars를 샘플의 같은 자리 자료 분량에 맞추십시오.',
      `4. 자료 제목은 샘플의 제목 형식(${lead.style.materialTitleFormat || '원문 형식'})을 그대로 쓰되, 뒤의 내용만 이번 주제에 맞게 바꾸십시오.`,
      `5. answer_sections는 샘플의 답안지 섹션 제목을 그대로 쓰십시오: ${JSON.stringify(lead.style.answerSections || [])}`,
      '6. 바꾸는 것은 주제와 내용뿐입니다. 틀은 그대로 둡니다.',
    ].join('\n') : '',
    topic: r.topic, grade: r.grade, method: r.method, difficulty: r.difficulty,
    minutes: String(r.minutes), note: r.note,
    subKeys: subKeys(p).join(', '),
    materialTypes: MATERIAL_TYPES.join(', '),
  };
}

export function applySpec(task, spec) {
  task.spec = { ...spec, reviewed: false };
  task.guide = null;
  if (spec.title && !task.title) task.title = spec.title;
  task.materials = (spec.materials || []).map((x, i) => ({
    id: String(x.id || i + 1), name: x.name || '', type: x.type || '', purpose: x.purpose || '', spec: x.spec || '',
    links: Array.isArray(x.links) ? x.links : [], target: Number(x.target_chars) || 700, body: '',
  }));
  task.status = '명세';
}

export function bodyInput(samples, task, p, material) {
  const spec = task.spec || {};
  const sit = spec.situation || {};
  const lead = leadSample(samples, p.id, task.request.method);
  const ref = lead && lead.style.materialList[task.materials.indexOf(material)];
  return {
    date: sit.date || '', role: sit.role || '', org: sit.org || '', whyNow: sit.why_now || '',
    constraints: (sit.constraints || []).join(' / '),
    problems: (spec.problems || []).map((q) => `${q.id}. ${q.title} (${q.deadline || '기한 미정'})`).join(' / '),
    stakeholders: (spec.stakeholders || []).map((s) => `${s.name} — ${s.demand}`).join(' / '),
    matName: material.name, matType: material.type, matSpec: material.spec,
    links: (material.links || []).join(', '),
    target: String(material.target || 700),
    fictionRules: p.fictionRules || '',
    pattern: patternContext(samples, p.id, task.request.method, true),
    leadMaterial: ref ? [
      `제목: ${ref.title || ''}`,
      `유형: ${ref.type || ''} / 분량 약 ${ref.chars || '?'}자${ref.hasTable ? ' / 표 포함' : ''}${ref.hasChart ? ' / 그래프 포함' : ''}`,
      `내용 흐름: ${ref.outline || ''}`,
      '→ 이 자료와 같은 순서·같은 덩어리 구성·비슷한 분량으로 쓰되, 주제와 수치는 이번 과제의 것으로 새로 만드십시오.',
      ref.hasTable ? '→ 과거 자료에 표가 있었으므로 표 블록을 반드시 넣으십시오.' : '',
      ref.hasChart ? '→ 과거 자료에 그래프가 있었으므로 chart 블록을 넣으십시오.' : '',
    ].filter(Boolean).join('\n') : '',
  };
}

export function applyBlocks(material, blocks) {
  material.blocks = blocks;
  material.blocksStale = false;
  material.body = blocksToText(blocks);
  material.reviewed = false;
}

export function topicsInput(p, opt, pastTitles) {
  return {
    name: p.name, orgType: p.orgType, roleTitles: p.roleTitles, orgHierarchy: p.orgHierarchy,
    method: opt.method, grade: opt.grade || '미정', difficulty: opt.difficulty,
    subKeys: subKeys(p).join(', '),
    past: pastTitles.filter(Boolean).map((x) => `· ${x}`).join('\n'),
    source: clip(String(opt.source || '').trim(), 30000),
  };
}

export function numbersInput(task) {
  return {
    materials: (task.materials || []).filter((m) => m.body)
      .map((m) => `### ${m.name}\n${clip(m.body, 2400)}`).join('\n\n'),
  };
}

export function reviewBase(task) {
  const spec = task.spec || {};
  const sit = spec.situation || {};
  return [
    `과제 제목: ${task.title || task.request.topic || ''}`,
    `현재 시각: ${sit.date || ''}`, `가상 조직: ${sit.org || ''}`, `대상 역할: ${sit.role || ''}`, `상급자: ${sit.superior || ''}`,
    `해결과제: ${(spec.problems || []).map((q) => `${q.id || ''}. ${q.title || ''}${q.deadline ? ` (${q.deadline})` : ''}`).join(' / ')}`,
    `이해관계자: ${(spec.stakeholders || []).map((x) => x.name).join(', ')}`,
  ].join('\n');
}

/** 내보내기 전 교정. task를 직접 고치고, 고친 내용 목록을 돌려준다. 한 건이 실패해도 나머지는 계속한다. */
export async function preExportReview(task, gen, progress = () => {}) {
  const fixes = [];
  if (!task.spec) return fixes;
  const sit = task.spec.situation || (task.spec.situation = {});
  for (const k of ['role', 'org', 'superior', 'why_now', 'date']) {
    if (typeof sit[k] !== 'string') continue;
    const d = dedupePhrase(sit[k]);
    if (d !== sit[k]) {
      sit[k] = d;
      fixes.push('상황개요: 겹친 표현 정리');
    }
  }
  if (!task.spec.reviewed) {
    progress('내보내기 전 검토 중 — 상황개요');
    try {
      const r = await gen('review-situation', {
        situation: JSON.stringify({ date: sit.date || '', org: sit.org || '', role: sit.role || '', superior: sit.superior || '', why_now: sit.why_now || '', constraints: sit.constraints || [] }),
      });
      if (r && typeof r.role === 'string' && r.role) {
        for (const k of ['date', 'org', 'role', 'superior', 'why_now']) if (typeof r[k] === 'string' && r[k]) sit[k] = r[k];
        if (Array.isArray(r.constraints) && r.constraints.length) sit.constraints = r.constraints.map(String);
        (r.fixes || []).forEach((f) => fixes.push(`상황개요: ${f}`));
        task.spec.reviewed = true;
      }
    } catch { /* 검토는 실패해도 내보내기를 막지 않는다 */ }
  }
  const base = reviewBase(task);
  const targets = (task.materials || []).filter((m) => m.body && m.body.trim() && !m.reviewed);
  for (const [i, m] of targets.entries()) {
    progress(`내보내기 전 검토 중 — 자료 ${i + 1} / ${targets.length}`);
    const structured = !!(m.blocks && m.blocks.length && !m.blocksStale);
    try {
      const r = await gen('review-material', {
        base, matName: m.name || '', matType: m.type || '', structured,
        content: structured ? JSON.stringify({ blocks: m.blocks }) : m.body,
      });
      if (structured) {
        const same = r && Array.isArray(r.blocks) && r.blocks.length === m.blocks.length
          && r.blocks.every((b, k) => b && b.t === m.blocks[k].t);
        if (!same) continue;
        m.blocks = r.blocks;
        m.body = blocksToText(r.blocks);
      } else {
        if (!(r && typeof r.text === 'string' && r.text.trim().length > m.body.length * 0.6)) continue;
        m.body = r.text;
      }
      m.reviewed = true;
      (r.fixes || []).forEach((f) => fixes.push(`${m.name || '자료'}: ${f}`));
    } catch { /* 위와 같다 */ }
  }
  return fixes;
}

export async function genGuide(task, p, gen, progress = () => {}) {
  const base = { digest: tplDigest(task, p), extraRequest: (p && p.ftGuideSections) || '' };
  const mode = feedbackMode(p);
  progress('FT 가이드 작성 중 — 1 / 2 (개요 · 자료요약 · 모범 답안)');
  const a = await gen('guide-outline', base);
  if (!a || !Array.isArray(a.materials) || !Array.isArray(a.answers)) throw bad();
  const comps = gArr(a.overview && a.overview.competencies);
  progress('FT 가이드 작성 중 — 2 / 2 (관찰 포인트 · 질문 · 피드백)');
  const b = await gen('guide-detail', {
    ...base, feedbackMode: mode,
    competencies: comps.join(', ') || '역량 사전에서 과제와 연결된 것 3~5개',
  });
  if (!b || !Array.isArray(b.observe)) throw bad();
  return {
    overview: a.overview || {}, materials: a.materials, answers: a.answers, observe: b.observe,
    questions: Array.isArray(b.questions) ? b.questions : [], feedback: Array.isArray(b.feedback) ? b.feedback : [],
    feedbackMode: mode, generatedAt: nowISO(),
  };
}

/** 서버에 등록할 때 쓰는 채점 기준 요청. 프로파일의 역량·하위요소 이름을 그대로 쓰게 한다. */
export function rubricInput(task, p, solutionTasks) {
  const spec = task.spec || {};
  return {
    competencies: (p.competencies || []).map((c) => ({
      name: c.name, definition: c.definition || '',
      sub: (c.sub || []).map((s) => ({ name: s.name, indicators: s.indicators || [] })),
    })),
    items: solutionTasks.map((t, i) => ({ id: String(i + 1), title: t.title })),
    situation: JSON.stringify(spec.situation || {}),
    materials: (task.materials || []).map((m) => `### ${m.name}\n${clip(m.body || '', 2400)}`).join('\n\n'),
    ftQuestions: JSON.stringify(spec.ft_questions || []),
  };
}

/** 명세의 해결과제. 없으면 답안지의 "[해결과제 N] …" 묶음에서, 그것도 없으면 안건에서 후보를 만든다(사용자가 고친다). */
export function solutionTaskCandidates(spec) {
  const listed = (spec?.solution_tasks || []).filter((t) => t && String(t.title || '').trim());
  if (listed.length) return listed.map((t) => ({ title: String(t.title).trim(), problemIds: t.problemIds || [] }));
  const groups = new Map();
  for (const section of spec?.answer_sections || []) {
    const m = /^\s*\[\s*해결과제\s*(\d+)\s*\]\s*(.*)$/.exec(section);
    if (!m || groups.has(m[1])) continue;
    groups.set(m[1], m[2].split(/\s*(?::|–|—| - )\s*/)[0].trim() || `해결과제 ${m[1]}`);
  }
  if (groups.size) return [...groups.values()].map((title) => ({ title, problemIds: [] }));
  return (spec?.problems || []).filter((q) => !q.distractor).map((q) => ({ title: q.title, problemIds: [q.id] }));
}

