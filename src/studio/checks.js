// 설계 검증

// 원본: 역량과제 설계실(단일 페이지)에서 옮긴 코드

import { REAL_HARD, REAL_SOFT } from './constants.js';
import { subKeys } from './comps.js';
import { countChars } from './util.js';

export function runChecks(t, p){
  var f = [];
  var mats = t.materials||[];
  var sp = t.spec||{};

  /* 역량 커버리지 */
  var keys = subKeys(p);
  var linked = {};
  mats.forEach(function(m){ (m.links||[]).forEach(function(k){ linked[k]=true; }); });
  var missing = keys.filter(function(k){ return !linked[k]; });
  f.push(missing.length
    ? {level:"crit",title:"역량 커버리지 미달",detail:"자료에 연결되지 않은 하위요소 "+missing.length+"개: "+missing.join(", ")}
    : {level:"ok",title:"역량 커버리지",detail:"하위요소 "+keys.length+"개가 모두 최소 1개 자료에 연결되어 있습니다."});

  /* 고아 자료 */
  var orphans = mats.filter(function(m){ return !(m.links||[]).length; });
  f.push(orphans.length
    ? {level:"warn",title:"고아 자료",detail:"어떤 역량에도 연결되지 않은 자료 "+orphans.length+"건: "+orphans.map(function(m){return m.name;}).join(", ")+". 의도된 distractor가 아니라면 연결하거나 빼십시오."}
    : {level:"ok",title:"고아 자료",detail:"모든 자료가 측정 포인트에 연결되어 있습니다."});

  /* 실명 잔존 */
  var hay = mats.map(function(m){ return m.body||""; }).join("\n") + "\n" + JSON.stringify(sp);
  var hardHits = REAL_HARD.filter(function(w){ return hay.indexOf(w)>=0; });
  var softHits = REAL_SOFT.filter(function(w){ return hay.indexOf(w)>=0; });
  if(hardHits.length) f.push({level:"crit",title:"실재 기관명 잔존",detail:hardHits.join(", ")+" — 가상 명칭으로 바꿔야 합니다."});
  else f.push({level:"ok",title:"실재 기관명",detail:"사전에 등록된 실명은 발견되지 않았습니다."});
  if(softHits.length) f.push({level:"warn",title:"실재 지명·국가명",detail:softHits.join(", ")+" — 맥락에 따라 허용될 수 있으나 확인이 필요합니다."});

  /* 분량 대비 시간 */
  var total = mats.reduce(function(a,m){ return a + countChars(m.body); }, 0);
  var mins = Number(t.request.minutes)||60;
  var readMin = total/350;
  var budget = mins*0.55;
  var ratio = budget>0 ? readMin/budget : 0;
  f.push({
    level: ratio>1.15 ? "crit" : (ratio>0.9 ? "warn" : (total===0 ? "warn" : "ok")),
    title:"분량 대비 시간",
    detail: total===0 ? "본문이 아직 없습니다."
      : "총 "+total+"자. 검토 추정 "+readMin.toFixed(0)+"분 / 검토 배정 "+budget.toFixed(0)+"분(제한 "+mins+"분의 55%). "
        + (ratio>1.15 ? "자료를 줄이거나 시간을 늘리십시오." : ratio>0.9 ? "빠듯합니다." : "여유가 있습니다.")
  });

  /* 난도 지표 */
  var probs = sp.problems||[];
  var conflicts = probs.filter(function(q){ return (q.conflicts_with||[]).length; }).length;
  var irrev = probs.filter(function(q){ return q.irreversible; }).length;
  var dist = probs.filter(function(q){ return q.distractor; }).length;
  var cons = (sp.situation&&sp.situation.constraints||[]).length;
  var issues = [];
  if(conflicts<2) issues.push("상충 안건 "+conflicts+"건(최소 2건 권장)");
  if(irrev<1) issues.push("불가역 결정 0건(최소 1건 권장)");
  if(cons<3) issues.push("제약조건 "+cons+"개(3개 이상 권장)");
  f.push(issues.length
    ? {level:"warn",title:"난도 구조",detail:issues.join(" · ")+". 이대로면 우선순위 판단이 관찰되지 않을 수 있습니다."}
    : {level:"ok",title:"난도 구조",detail:"안건 "+probs.length+" · 상충 "+conflicts+" · 불가역 "+irrev+" · 저순위 "+dist+" · 제약 "+cons});

  /* 미작성 */
  var blank = mats.filter(function(m){ return !(m.body&&m.body.trim()); });
  if(blank.length) f.push({level:"warn",title:"미작성 자료",detail:blank.length+"건이 비어 있습니다: "+blank.map(function(m){return m.name;}).join(", ")});

  return f;
}
