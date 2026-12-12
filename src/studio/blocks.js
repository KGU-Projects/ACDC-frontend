// 자료 블록 → 글

// 원본: 역량과제 설계실(단일 페이지)에서 옮긴 코드

export function blocksToText(blocks){
  var out = [];
  (blocks||[]).forEach(function(b){
    if(!b || !b.t) return;
    if(b.t==="email") out.push("보낸사람: "+(b.from||"")+"\n보낸날짜: "+(b.date||"")+"\n받는사람: "+(b.to||"")+"\n제  목: "+(b.subject||""));
    else if(b.t==="h") out.push("□ "+(b.text||""));
    else if(b.t==="p"||b.t==="quote") out.push(b.text||"");
    else if(b.t==="meta") out.push(b.text||"");
    else if(b.t==="list") out.push((b.items||[]).map(function(x,i){
      return (b.style==="num" ? (i+1)+". " : (b.style==="dash" ? "‐ " : "○ ")) + x; }).join("\n"));
    else if(b.t==="table"){
      var rows = [];
      if((b.head||[]).length) rows.push(b.head.join(" | "));
      (b.rows||[]).forEach(function(r){ rows.push((r||[]).join(" | ")); });
      if(b.caption) rows.push(b.caption);
      out.push(rows.join("\n"));
    }
    else if(b.t==="chart"){
      var cs = (b.cats||[]).join(" | ");
      var ss = (b.series||[]).map(function(x){ return (x.name||"")+": "+(x.values||[]).join(" | "); }).join("\n");
      out.push("[그래프] "+(b.title||"")+"\n"+cs+"\n"+ss);
    }
  });
  return out.join("\n\n");
}

export function blockSummary(blocks){
  var n = {table:0, chart:0, list:0, email:0};
  (blocks||[]).forEach(function(b){ if(b && n[b.t] != null) n[b.t]++; });
  var s = [];
  if(n.email) s.push("이메일");
  if(n.table) s.push("표 "+n.table);
  if(n.chart) s.push("그래프 "+n.chart);
  if(n.list) s.push("목록 "+n.list);
  return s.join(" · ");
}
