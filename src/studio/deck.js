// 과제 pptx 초안 조판

// 원본: 역량과제 설계실(단일 페이지)에서 옮긴 코드

export function buildDeck(PptxLib, D){
  var pres = new PptxLib();

  var DS = D.design || {};
  var NT = D.notation || {};
  var F = DS.font || D.font || "맑은 고딕";
  var NAVY = DS.accent || "1F3864";
  var INK="1A1A1A", GRAY="5F6E68", LINE="D5DBD8", SOFT="F2F5F4",
      RED="B03A2E", ACC = NAVY, WHITE="FFFFFF";
  var PAL = [NAVY].concat((DS.palette||[]).filter(function(c){
    if(c === NAVY) return false;
    var r=parseInt(c.slice(0,2),16), g=parseInt(c.slice(2,4),16), b=parseInt(c.slice(4,6),16);
    var l=(0.299*r+0.587*g+0.114*b)/255, sa=Math.max(r,g,b)-Math.min(r,g,b);
    return sa>=30 && l>0.08 && l<0.75;
  })).concat(["0E6B5E","9C6B0E","6B4E9C","A93B28","2C7A4B"]).slice(0,6);
  var H_MARK = NT.hMark || "□";
  var B_MARK = NT.bullet || "○";
  var D_MARK = NT.dash || "‐";

  var narrow = !!(DS.slide && DS.slide.w && DS.slide.w <= 10.5);
  pres.layout = narrow ? "LAYOUT_4x3" : "LAYOUT_WIDE";
  var SW = narrow ? 10 : 13.333, SH = 7.5;
  var M = 0.65, CW = SW - 2*M;          // 12.033
  var PAD = 0.22;                        // 블록 내부 여백
  var TW = CW - 2*PAD;                   // 본문 폭 11.59
  var TOP = 1.06, BOT = 6.80;

  var page = 0, slide = null, y = TOP, curTitle = "", contFlag = false;

  /* 브라우저에서는 렌더 결과를 볼 수 없으므로 글자 폭·줄 높이를 넉넉히 잡는다.
     과소 추정은 글자 겹침을 만들고, 과대 추정은 여백만 남긴다. */
  function cpl(fs, w){ return Math.max(8, Math.floor(w / (fs * 1.10 / 72))); }
  function textH(s, fs, w, mul){
    var per = cpl(fs, w), lines = 0;
    String(s==null?"":s).split("\n").forEach(function(seg){
      lines += Math.max(1, Math.ceil(seg.length / per));
    });
    return lines * (fs * (mul||1.52) / 72);
  }
  function dedupe(v){
    var x = String(v==null?"":v), prev;
    do { prev = x; x = x.replace(/([가-힣]\S+(?:[ \t]+\S+){0,6})[ \t]+\1(?=[\s.,)]|$)/g, "$1"); } while(x !== prev);
    return x;
  }
  function T(s, o){
    var opt = { isTextBox:true, margin:0, fontFace:F, fontSize:11, color:INK, valign:"top" };
    for(var k in o) opt[k] = o[k];
    slide.addText(dedupe(s), opt);
  }
  function rect(x, yy, w, h, fill, line){
    var o = { x:x, y:yy, w:w, h:h };
    o.fill = fill ? {color:fill} : {color:WHITE};
    o.line = line === false ? {color:WHITE, width:0} : {color:line||LINE, width:1};
    slide.addShape("rect", o);
  }

  function newSlide(title){
    page++;
    slide = pres.addSlide();
    slide.background = { color: WHITE };
    curTitle = title == null ? curTitle : title;
    if(curTitle){
      T(curTitle + (contFlag ? " (계속)" : ""), {x:M, y:0.3, w:CW-1.9, h:0.42, fontSize:17, bold:true, color:NAVY, valign:"middle"});
      if(D.method) T(D.method, {x:SW-M-1.6, y:0.32, w:1.6, h:0.36, fontSize:10.5, color:WHITE, align:"center", valign:"middle", fill:{color:NAVY}});
      slide.addShape("rect", {x:M, y:0.86, w:CW, h:0.012, fill:{color:NAVY}, line:{color:NAVY, width:0}});
    }
    T(String(page), {x:M, y:7.02, w:0.6, h:0.26, fontSize:9.5, color:GRAY});
    if(D.operator) T(D.operator, {x:SW-M-2.6, y:7.02, w:2.6, h:0.26, fontSize:9.5, color:GRAY, align:"right"});
    y = TOP;
  }
  function room(h){
    if(y + h <= BOT) return;
    contFlag = true; newSlide(null); contFlag = false;
  }

  /* 표 기하: 행별 높이를 미리 확정해 추정과 실제를 일치시킨다 */
  function tableGeom(b){
    var head = b.head||[], rows = b.rows||[];
    var cols = head.length || (rows[0]||[]).length || 1;
    var cw = TW / cols, colW = [], heights = [], total = 0, i;
    var ws = (Array.isArray(b.widths) && b.widths.length === cols) ? b.widths : null;
    var wsum = ws ? ws.reduce(function(a,c){ return a + (Number(c)||1); }, 0) : cols;
    for(i=0;i<cols;i++) colW.push(ws ? TW * (Number(ws[i])||1) / wsum : cw);
    if(head.length){ heights.push(0.32); total += 0.32; }
    rows.forEach(function(r){
      var lines = 1;
      (r||[]).forEach(function(c, ci){
        var per = cpl(9.5, (colW[ci]||cw)-0.20), n = 0;
        String(c==null?"":c).split("\n").forEach(function(seg){ n += Math.max(1, Math.ceil(seg.length / per)); });
        lines = Math.max(lines, n);
      });
      var hh = Math.max(0.32, lines*0.215 + 0.11);
      heights.push(hh); total += hh;
    });
    return { head:head, rows:rows, colW:colW, heights:heights, total:total };
  }

  /* ---------- 블록별 높이 ---------- */
  function blockH(b){
    var t = b.t;
    if(t==="email")  return 1.10;
    if(t==="h")      return 0.42;
    if(t==="p")      return textH(b.text, 11, TW) + 0.14;
    if(t==="quote")  return textH(b.text, 11.5, TW-0.34, 1.5) + 0.34;
    if(t==="meta")   return 0.26;
    if(t==="list"){
      var h = 0.06;
      (b.items||[]).forEach(function(it){ h += textH(it, 10.5, TW-0.34) + 0.05; });
      return h + 0.12;
    }
    if(t==="table"){
      var g = tableGeom(b);
      return g.total + (b.caption?0.26:0) + 0.16;
    }
    if(t==="chart")  return 3.05;
    return 0.2;
  }

  /* ---------- 블록별 그리기 ---------- */
  function drawBlock(b){
    var t = b.t;
    if(t==="email"){
      rect(M, y, CW, 1.02, SOFT);
      var rows = [["보낸사람", b.from],["보낸날짜", b.date],["받는사람", b.to],["제  목", b.subject]];
      rows.forEach(function(r, i){
        T(r[0], {x:M+0.14, y:y+0.08+i*0.225, w:0.88, h:0.21, fontSize:9, color:GRAY, valign:"middle"});
        T(r[1]||"", {x:M+1.06, y:y+0.08+i*0.225, w:CW-1.24, h:0.21, fontSize:9.5, color:INK, bold:(i===3), valign:"middle"});
      });
      y += 1.10;
    }
    else if(t==="h"){
      T(H_MARK + "  " + (b.text||""), {x:M+PAD, y:y, w:TW, h:0.3, fontSize:12.5, bold:true, color:NAVY, valign:"middle"});
      y += 0.42;
    }
    else if(t==="p"){
      var hp = textH(b.text, 11, TW);
      T(b.text, {x:M+PAD, y:y, w:TW, h:hp, fontSize:11, lineSpacingMultiple:1.35});
      y += hp + 0.14;
    }
    else if(t==="quote"){
      var hq = textH(b.text, 11.5, TW-0.34, 1.5);
      slide.addShape("rect", {x:M+PAD, y:y, w:0.035, h:hq+0.1, fill:{color:ACC}, line:{color:ACC, width:0}});
      T(b.text, {x:M+PAD+0.22, y:y, w:TW-0.34, h:hq, fontSize:11.5, bold:true, color:INK, lineSpacingMultiple:1.45});
      y += hq + 0.34;
    }
    else if(t==="meta"){
      T(b.text, {x:M+PAD, y:y, w:TW, h:0.22, fontSize:9.5, color:GRAY});
      y += 0.26;
    }
    else if(t==="list"){
      var mark = b.style==="num" ? null : (b.style==="dash" ? D_MARK + " " : B_MARK + " ");
      y += 0.06;
      (b.items||[]).forEach(function(it, i){
        var hi = textH(it, 10.5, TW-0.34);
        var lead = mark == null ? (i+1) + ". " : mark;
        T(lead + it, {x:M+PAD+0.12, y:y, w:TW-0.24, h:hi, fontSize:10.5, lineSpacingMultiple:1.3});
        y += hi + 0.05;
      });
      y += 0.12;
    }
    else if(t==="table"){
      var g = tableGeom(b);
      var data = [];
      if(g.head.length) data.push(g.head.map(function(c){
        return { text:String(c==null?"":c), options:{ bold:true, color:WHITE, fill:{color:NAVY}, align:"center" } };
      }));
      g.rows.forEach(function(r){ data.push((r||[]).map(function(c){ return String(c==null?"":c); })); });
      slide.addTable(data, {
        x:M+PAD, y:y, w:TW, colW:g.colW, rowH:g.heights,
        fontFace:F, fontSize:9.5, color:INK, valign:"middle",
        margin:[3,5,3,5],
        border:{type:"solid", color:LINE, pt:0.75}, autoPage:false
      });
      y += g.total + 0.06;
      if(b.caption){ T(b.caption, {x:M+PAD, y:y, w:TW, h:0.22, fontSize:9, color:GRAY}); y += 0.26; }
      y += 0.10;
    }
    else if(t==="chart"){
      var kind = b.kind==="line" ? "line" : (b.kind==="pie" ? "pie" : "bar");
      var series = (b.series||[]).map(function(s, i){
        return { name:String(s.name||("계열"+(i+1))), labels:(b.cats||[]).map(String), values:(s.values||[]).map(Number) };
      });
      if(!series.length){ y += 0.1; return; }
      var opts = {
        x:M+PAD, y:y, w:TW, h:2.75,
        chartColors: PAL.slice(0, Math.max(series.length, (b.cats||[]).length)),
        showTitle: !!b.title, title: b.title||"", titleFontFace:F, titleFontSize:11, titleColor:INK,
        showLegend: series.length>1, legendPos:"b", legendFontFace:F, legendFontSize:9,
        showValue: kind==="bar" || (kind==="line" && series.length===1),
        dataLabelPosition: kind==="bar" ? "outEnd" : "t",
        dataLabelFontFace:F, dataLabelFontSize:9, dataLabelColor:INK,
        catAxisLabelFontFace:F, catAxisLabelFontSize:9, catAxisLabelColor:GRAY,
        valAxisLabelFontFace:F, valAxisLabelFontSize:9, valAxisLabelColor:GRAY,
        valGridLine:{color:LINE, size:0.5}, catGridLine:{style:"none"}
      };
      if(kind==="pie"){ opts.showPercent = true; opts.showLegend = true; delete opts.showValue; delete opts.dataLabelPosition; }
      slide.addChart(kind, kind==="pie" ? [series[0]] : series, opts);
      y += 3.05;
    }
  }

  function contSlide(){ contFlag = true; newSlide(null); contFlag = false; }
  function listItemH(it){ return textH(it, 10.5, TW-0.34) + 0.05; }
  function firstChunkH(n){
    if(n.t==="list"){ var its = n.items||[]; return 0.06 + (its[0]!=null ? listItemH(its[0]) : 0) + (its[1]!=null ? listItemH(its[1]) : 0); }
    if(n.t==="table"){ var g = tableGeom(n); return g.heights.slice(0, 3).reduce(function(a,c){ return a+c; }, 0) + 0.1; }
    return Math.min(blockH(n), 2.2);
  }
  function drawListSplit(b){
    var items = b.items||[], start = 0;
    while(start < items.length){
      var n = 0, acc = 0.06;
      while(start+n < items.length && y + acc + listItemH(items[start+n]) <= BOT){ acc += listItemH(items[start+n]); n++; }
      if(n === 0){ if(y <= TOP + 0.01) n = 1; else { contSlide(); continue; } }
      var chunk = items.slice(start, start+n);
      var mark = b.style==="num" ? null : (b.style==="dash" ? D_MARK + " " : B_MARK + " ");
      y += 0.06;
      chunk.forEach(function(it, i){
        var hi = textH(it, 10.5, TW-0.34);
        T((mark == null ? (start+i+1) + ". " : mark) + it, {x:M+PAD+0.12, y:y, w:TW-0.24, h:hi, fontSize:10.5, lineSpacingMultiple:1.3});
        y += hi + 0.05;
      });
      start += n;
      if(start < items.length) contSlide(); else y += 0.12;
    }
  }
  function drawTableSplit(b){
    var g = tableGeom(b), headH = g.head.length ? 0.32 : 0, hs = g.heights.slice(g.head.length ? 1 : 0), idx = 0;
    if(!g.rows.length){ room(blockH(b)); drawBlock(b); return; }
    while(idx < g.rows.length){
      var avail = BOT - y - headH - 0.2 - (b.caption ? 0.26 : 0), n = 0, acc = 0;
      while(idx+n < g.rows.length && acc + hs[idx+n] <= avail){ acc += hs[idx+n]; n++; }
      if(n === 0 || (n < 2 && g.rows.length - idx >= 2)){
        if(y <= TOP + 0.01) n = Math.max(1, n); else { contSlide(); continue; }
      }
      var last = idx + n >= g.rows.length;
      drawBlock({ t:"table", head:g.head, widths:b.widths, rows:g.rows.slice(idx, idx+n), caption: last ? b.caption : "" });
      idx += n;
      if(!last) contSlide();
    }
  }
  function flow(blocks, title){
    newSlide(title);
    var list = (blocks||[]).filter(function(b){ return b && b.t; });
    list.forEach(function(b, i){
      if(b.t === "list"){ drawListSplit(b); return; }
      if(b.t === "table"){ drawTableSplit(b); return; }
      var h = blockH(b);
      if(h > (BOT - TOP)) h = BOT - TOP;
      var need = h;
      if((b.t==="h" || b.t==="meta" || b.t==="email") && list[i+1]){
        need += firstChunkH(list[i+1]);              /* 제목만 남고 내용이 다음 쪽으로 넘어가지 않도록 */
        if(need > BOT - TOP) need = h;
      }
      room(need);
      drawBlock(b);
    });
  }

  /* ================= 표지 ================= */
  slide = pres.addSlide(); slide.background = {color:WHITE}; page = 0;
  slide.addShape("rect", {x:0, y:0, w:SW, h:0.055, fill:{color:NAVY}, line:{color:NAVY, width:0}});
  T("대 외 비", {x:SW-M-2, y:0.42, w:2, h:0.3, fontSize:11.5, bold:true, color:RED, align:"right"});
  T(D.courseLine||"", {x:M+0.5, y:2.25, w:CW-1, h:0.32, fontSize:13, color:GRAY});
  T("[" + (D.method||"") + "]   " + (D.guide ? "- F T 가 이 드 -" : "- 실 습 과 제 -"), {x:M+0.5, y:2.62, w:CW-1, h:0.85, fontSize:31, bold:true, color:NAVY});
  T(D.title||"", {x:M+0.5, y:3.5, w:CW-1, h:0.55, fontSize:16, color:INK});
  rect(M+0.5, 4.35, CW-1, 1.42, SOFT);
  T(D.guide ? "FT 확인사항" : (D.participantLabel||"실습대상자") + " 확인사항", {x:M+0.72, y:4.52, w:CW-1.44, h:0.28, fontSize:11.5, bold:true, color:NAVY});
  T(D.guide ? "본 가이드는 FT(퍼실리테이터) 전용 자료입니다. " + (D.participantLabel||"실습대상자") + "에게 배포하거나 노출하지 않습니다.\n모범 답안 방향과 관찰 포인트는 판단을 돕는 기준이며 유일한 정답이 아닙니다. 실제 답안과 응답 내용을 근거로 관찰·기록한 뒤 피드백하십시오." : "본 과제는 가상의 상황이며 실습목적에 맞게 재구성된 것입니다. 과제에 등장하는 국가·기관·단체·인물·언론사는 모두 가상이며 실재하는 대상과 무관합니다.\n제시된 자료 이외의 정보는 활용할 수 없으며, 정답은 없습니다. 지식이 아닌 문제를 해결하는 행동 방식을 관찰합니다.",
    {x:M+0.72, y:4.84, w:CW-1.44, h:0.82, fontSize:10.5, lineSpacingMultiple:1.4});
  if(!D.guide) T("분반 / 번호                                          성명                                   ",
    {x:M+0.5, y:6.1, w:CW-1, h:0.34, fontSize:11.5, color:INK, underline:true});
  if(D.operator) T(D.operator, {x:M, y:7.02, w:CW, h:0.26, fontSize:9.5, color:GRAY, align:"right"});

  if(D.guide){
    (D.guide.sections||[]).forEach(function(sec){ if(sec && (sec.blocks||[]).length) flow(sec.blocks, sec.title); });
    return pres;
  }

  /* ================= 상황개요 ================= */
  var sit = D.situation || {};
  var ob = [];
  if(sit.date) ob.push({t:"quote", text:"※ 현재 시각은 " + sit.date + " 입니다."});
  var roleLines = [];
  if(sit.role){
    var who = (sit.org && String(sit.role).indexOf(sit.org) < 0) ? sit.org + " " + sit.role : String(sit.role);
    roleLines.push("귀하는 " + dedupe(who).replace(/\s+$/,"") + "입니다.");
  }
  if(sit.superior) roleLines.push("보고 대상은 " + sit.superior + " 입니다.");
  if(roleLines.length) ob.push({t:"p", text:roleLines.join(" ")});
  if(sit.why_now) ob.push({t:"p", text:sit.why_now});
  if((sit.constraints||[]).length){ ob.push({t:"h", text:"제약 조건"}); ob.push({t:"list", style:"dash", items:sit.constraints}); }
  if((D.problems||[]).length){
    ob.push({t:"h", text:"해결과제"});
    ob.push({t:"table",
      head:["안건","내용","기한","성격"],
      rows:(D.problems||[]).map(function(q){
        var tag = [];
        if(q.irreversible) tag.push("불가역");
        if((q.conflicts_with||[]).length) tag.push("상충 " + q.conflicts_with.join(","));
        if(q.distractor) tag.push("저순위");
        return [q.id||"", q.title||"", q.deadline||"—", tag.join(" · ")||"—"];
      })});
  }
  flow(ob, "상황개요");

  /* ================= 가상조직 ================= */
  var og = D.orgProfile;
  if(og && (og.mission || og.structure || (og.unit_duties||[]).length)){
    var gb = [];
    if(sit.org) gb.push({t:"quote", text:sit.org});
    var pairs = [];
    if(og.mission) pairs.push(["미션", og.mission]);
    if(og.vision) pairs.push(["비전", og.vision]);
    if(og.structure) pairs.push(["조직 현황", og.structure]);
    if(og.staffing) pairs.push(["인력", og.staffing]);
    if(og.budget) pairs.push(["예산", og.budget]);
    if(pairs.length) gb.push({t:"table", head:["구분","내용"], rows:pairs});
    if((og.strategies||[]).length){ gb.push({t:"h", text:"핵심 전략"}); gb.push({t:"list", style:"bullet", items:og.strategies}); }
    if((og.unit_duties||[]).length){ gb.push({t:"h", text:"담당 부서 주요 업무"}); gb.push({t:"list", style:"dash", items:og.unit_duties}); }
    flow(gb, "가상조직 이해자료");
  }

  /* ================= 자료 ================= */
  (D.materials||[]).forEach(function(mat){
    var title = (mat.id ? "자료 " + mat.id + ". " : "") + (mat.name||"");
    if(mat.blocks && mat.blocks.length) flow(mat.blocks, title);
    else flow([{t:"p", text: mat.body || "(본문 없음)"}], title);
  });

  /* ================= 답안지 ================= */
  newSlide("답안지");
  T("분반/번호                        성명                     ", {x:SW-M-4.3, y:0.36, w:4.3, h:0.26, fontSize:9, color:GRAY});
  var secs = (D.answerSections && D.answerSections.length) ? D.answerSections
    : ["Ⅰ. 안건별 처리 우선순위 및 처리방안", "Ⅱ. 개선방안 및 실행계획", "Ⅲ. 이해관계자 조정 및 설득방안"];
  var avail = BOT - TOP, each = avail / secs.length;
  secs.forEach(function(s, i){
    var yy = TOP + i*each;
    T(s, {x:M+PAD, y:yy, w:TW, h:0.28, fontSize:12, bold:true, color:NAVY});
    rect(M+PAD, yy+0.32, TW, each-0.46, WHITE);
  });

  return pres;
}
