// FT 가이드 조판

// 원본: 역량과제 설계실(단일 페이지)에서 옮긴 코드

export function feedbackMode(p){
  var f = String((p && p.feedbackDesign) || "");
  if(!f || f.indexOf("없음") >= 0) return "none";
  if(f.indexOf("강점") >= 0) return "three";
  return "levels";
}

export function gArr(v){ return Array.isArray(v) ? v.filter(function(x){ return x != null && String(x).trim(); }).map(String) : (v ? [String(v)] : []); }

export function guideSections(t, p, g){
  var S1 = [], ov = g.overview || {}, rq = t.request || {};
  var info = [["과제명", t.title || rq.topic || ""], ["기법", rq.method || ""], ["대상", rq.grade || ""],
    ["작성 시간", rq.minutes ? rq.minutes + "분" : ""], ["관찰 역량", gArr(ov.competencies).join(" · ")], ["과제 목적", ov.purpose || ""]]
    .filter(function(r){ return r[1]; });
  S1.push({t:"table", head:["구분","내용"], widths:[1,4.6], rows:info});
  var fl = (ov.flow||[]).filter(function(x){ return x && x.step; });
  if(fl.length){ S1.push({t:"h", text:"진행 순서"}); S1.push({t:"table", head:["단계","시간","FT가 할 일"], widths:[1.4,0.9,4.2], rows:fl.map(function(x){ return [x.step||"", x.time||"—", x.ft||""]; })}); }
  var S2 = [{t:"table", head:["자료","핵심 내용","제시 목적"], widths:[1.5,3.3,2.4],
    rows:(g.materials||[]).map(function(m){ return [(m.id ? m.id + ". " : "") + (m.name||""), m.summary||"", m.purpose||""]; })}];
  var S3 = [];
  (g.observe||[]).forEach(function(c){
    var rows = (c.subs||[]).map(function(sb){ return [sb.name||"", gArr(sb.look_for).map(function(x){ return "· " + x; }).join("\n")]; });
    if(!rows.length) return;
    S3.push({t:"h", text:c.competency||""}); S3.push({t:"table", head:["하위요소","이 과제에서 볼 것"], widths:[1.3,4.6], rows:rows});
  });
  var S4 = [];
  (g.answers||[]).forEach(function(a){
    S4.push({t:"h", text:a.problem||"해결과제"});
    var rows = [];
    if(gArr(a.direction).length) rows.push(["답안 방향", gArr(a.direction).map(function(x){ return "· " + x; }).join("\n")]);
    if(gArr(a.good).length) rows.push(["우수 답안", gArr(a.good).map(function(x){ return "· " + x; }).join("\n")]);
    if(gArr(a.weak).length) rows.push(["흔한 미흡 사례", gArr(a.weak).map(function(x){ return "· " + x; }).join("\n")]);
    S4.push({t:"table", head:["구분","내용"], widths:[1.1,4.9], rows:rows});
  });
  var S5 = (g.questions||[]).length ? [{t:"table", head:["역량","질문","추가 질문"], widths:[1.1,3.2,2.6],
    rows:g.questions.map(function(q){ return [q.competency||"", q.question||"", q.followup||"—"]; })}] : [];
  var S6 = [];
  (g.feedback||[]).forEach(function(f){
    var rows = g.feedbackMode === "three"
      ? [["강점", f.strength||""], ["보완점", f.improve||""], ["개발 제안", f.develop||""]]
      : [["상", f.high||""], ["중", f.mid||""], ["하", f.low||""]];
    rows = rows.filter(function(r){ return r[1]; });
    if(!rows.length) return;
    S6.push({t:"h", text:f.competency||""});
    S6.push({t:"table", head:[g.feedbackMode === "three" ? "구분" : "수준","피드백 문안"], widths:[0.8,5.2], rows:rows});
  });
  return [
    {title:"과제 개요 및 진행 순서", blocks:S1}, {title:"자료요약표", blocks:S2},
    {title:"역량별 관찰 포인트", blocks:S3}, {title:"해결과제별 모범 답안 방향", blocks:S4},
    {title:"FT 질문표", blocks:S5}, {title:g.feedbackMode === "three" ? "역량별 피드백 문안" : "역량별 수준별 피드백 문안", blocks:S6}
  ];
}
