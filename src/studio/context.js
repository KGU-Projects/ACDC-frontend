// 샘플을 반영한 생성·조판 맥락. 샘플 목록은 인자로 받는다.
// 원본: 역량과제 설계실(단일 페이지)에서 옮긴 코드

import { clip } from './util.js';
import { DEFAULT_OPERATOR, OLD_DEFAULT_OPERATOR } from './constants.js';

export function samplesFor(samples, pid){
  return (samples||[]).filter(function(x){ return x.profileId === pid; })
    .sort(function(a,b){ return String(b.year||"").localeCompare(String(a.year||"")) || String(b.createdAt||"").localeCompare(String(a.createdAt||"")); });
}

export function patternContext(samples, pid, method, light){
  var all = samplesFor(samples, pid);
  if(!all.length) return "";
  var same = all.filter(function(x){ return !method || x.method === method; });
  var pool = same.length ? same : all;
  var cards = pool.filter(function(x){ return x.style; }).slice(0, 4);
  var out = [];
  cards.forEach(function(x, i){
    var c = x.style || {};
    out.push("· 샘플 " + (i+1) + " (" + (x.year||"연도미상") + " · " + (x.method||"기법미상") + ")"
      + "\n   자료 " + (c.materialCount||"?") + "건 / 자료당 약 " + (c.avgCharsPerMaterial||"?") + "자"
      + "\n   자료 유형: " + ((c.materialTypes||[]).join(", ") || "—")
      + "\n   상황 설정: " + (c.situationPattern||"—")
      + "\n   해결과제: " + (c.problemPattern||"—")
      + "\n   여는 문장: " + (c.openingConvention||"—")
      + "\n   문체: " + (c.toneNotes||"—")
      + "\n   서식: " + (c.formatNotes||"—")
      + "\n   답안: " + (c.answerFormat||"—")
      + "\n   자료 제목 형식: " + (c.materialTitleFormat||"—")
      + "\n   개조식 기호: " + (c.headingMarks||"—")
      + ((c.answerSections||[]).length ? "\n   답안지 섹션: " + c.answerSections.join(" / ") : "")
      + ((c.distinctive||[]).length ? "\n   관례: " + c.distinctive.join(" / ") : "")
      + ((c.materialList||[]).length && !light
          ? "\n   자료 구성:\n" + c.materialList.map(function(mm){
              return "     " + (mm.no||"") + ") " + (mm.title||"") + "  [" + (mm.type||"") + ", 약 " + (mm.chars||"?") + "자"
                + (mm.hasTable?", 표":"") + (mm.hasChart?", 그래프":"") + "]"
                + (mm.outline ? "\n        " + mm.outline : "");
            }).join("\n")
          : ""));
  });
  if(!cards.length) out.push("(샘플은 있으나 패턴이 아직 추출되지 않았습니다)");
  var withText = pool.filter(function(x){ return x.text; });
  var n = light ? 1 : 2, len = light ? 1500 : 3000;
  withText.slice(0, n).forEach(function(x, i){
    out.push("· 발췌 " + (i+1) + " — 문체와 서식만 참고하고 내용은 베끼지 마십시오\n" + clip(x.text, len));
  });
  if(same.length === 0 && all.length) out.unshift("※ 같은 기법의 샘플이 없어 다른 기법 샘플을 참고용으로 제시합니다. 형식 관례만 따르십시오.");
  return out.join("\n\n");
}

export function leadSample(samples, pid, method){
  var all = samplesFor(samples, pid);
  var same = all.filter(function(x){ return (!method || x.method === method) && x.style && (x.style.materialList||[]).length; });
  if(same.length) return same[0];
  var any = all.filter(function(x){ return x.style && (x.style.materialList||[]).length; });
  return any[0] || null;
}

export function deckDesignFor(samples, pid, method){
  var all = samplesFor(samples, pid);
  var same = all.filter(function(x){ return (!method || x.method === method) && x.design && (x.design.accent || x.design.font); });
  var pick = same[0] || all.filter(function(x){ return x.design && (x.design.accent || x.design.font); })[0];
  return pick ? pick.design : null;
}

export function deckNotationFor(samples, pid, method){
  var ls = leadSample(samples, pid, method);
  var marks = ls && ls.style && ls.style.headingMarks ? String(ls.style.headingMarks) : "";
  if(!marks) return {};
  var parts = marks.split(/[>\/·,\s]+/).filter(Boolean);
  return { hMark: parts[0] || null, bullet: parts[1] || null, dash: parts[2] || null };
}

export function deckData(samples, t, p){
  return {
    design: deckDesignFor(samples, t.profileId, t.request.method),
    notation: deckNotationFor(samples, t.profileId, t.request.method),
    title: t.title || t.request.topic || "실습과제",
    courseLine: (p && p.name ? p.name + " " : "") + (t.request.grade || "") + " 역량평가 실습",
    method: t.request.method || "",
    operator: (p && p.operator && p.operator!==OLD_DEFAULT_OPERATOR) ? p.operator : DEFAULT_OPERATOR,
    participantLabel: (p && p.participantLabel) || "실습대상자",
    situation: (t.spec && t.spec.situation) || {},
    orgProfile: (t.spec && t.spec.org_profile) || null,
    problems: (t.spec && t.spec.problems) || [],
    answerSections: (t.spec && t.spec.answer_sections) || [],
    materials: (t.materials || []).map(function(m){
      return { id:m.id, name:m.name, body:m.body, blocks: (m.blocksStale ? null : m.blocks) };
    })
  };
}
