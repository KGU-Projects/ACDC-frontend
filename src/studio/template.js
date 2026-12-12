// 배포한 pptx 샘플의 틀을 두고 글·수치·그래프만 바꾼다.
// 원본: 역량과제 설계실(단일 페이지)에서 옮긴 코드

import JSZip from 'jszip';
import { compsToText } from './comps.js';
import { xmlUnescape } from './extract.js';
import { clip } from './util.js';

export function xmlEscape(t){ return String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

export function tplUnits(xml){
  var units = [], pi = 0, re = /<a:p(?:\s[^>]*)?>[\s\S]*?<\/a:p>/g, m;
  while((m = re.exec(xml))){
    var runs = [], rt = /<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g, r, whole = "";
    while((r = rt.exec(m[0]))){
      runs.push({ s:m.index + r.index, e:m.index + r.index + r[0].length, text:xmlUnescape(r[1]) });
      whole += xmlUnescape(r[1]);
    }
    if(!runs.length || !whole.trim()) continue;
    if(runs.length <= 3){
      runs.forEach(function(x){ if(x.text.trim()) units.push({ p:pi, text:x.text, spans:[{s:x.s, e:x.e}] }); });
    } else {
      units.push({ p:pi, text:whole, spans:runs.map(function(x){ return {s:x.s, e:x.e}; }) });
    }
    pi++;
  }
  return units;
}

export function tplApply(xml, units, texts){
  var edits = [];
  units.forEach(function(u, i){
    var nt = texts[i];
    if(typeof nt !== "string" || nt === u.text) return;
    u.spans.forEach(function(sp, k){ edits.push({ s:sp.s, e:sp.e, rep:"<a:t>" + (k===0 ? xmlEscape(nt) : "") + "</a:t>" }); });
  });
  edits.sort(function(a,b){ return b.s - a.s; });
  edits.forEach(function(ed){ xml = xml.slice(0, ed.s) + ed.rep + xml.slice(ed.e); });
  return xml;
}

export function tplPics(xml, relsXml){
  var rel = {};
  (String(relsXml||"").match(/<Relationship\b[^>]*>/g) || []).forEach(function(tag){
    var id = tag.match(/\bId="([^"]+)"/), tg = tag.match(/\bTarget="([^"]+)"/);
    if(id && tg) rel[id[1]] = tg[1];
  });
  var out = [];
  (xml.match(/<p:pic>[\s\S]*?<\/p:pic>/g) || []).forEach(function(seg){
    var em = seg.match(/r:embed="([^"]+)"/);
    var target = em && rel[em[1]];
    if(!target) return;
    var path = target.replace(/^\.\.\//, "ppt/").replace(/^\/+/, "");
    var ext = seg.match(/<a:ext\b[^>]*\bcx="(\d+)"[^>]*\bcy="(\d+)"/);
    var big = !ext || (Number(ext[1]) >= 1400000 && Number(ext[2]) >= 1000000);   /* 작은 장식 그림은 그래프 후보에서 뺀다 */
    if(big && /\.(png|jpe?g)$/i.test(path) && out.indexOf(path) < 0) out.push(path);
  });
  return out.slice(0, 4);
}

export function pngSize(bytes){
  if(bytes && bytes.length > 24 && bytes[0]===0x89 && bytes[1]===0x50){
    var w = (bytes[16]<<24 | bytes[17]<<16 | bytes[18]<<8 | bytes[19]) >>> 0;
    var h = (bytes[20]<<24 | bytes[21]<<16 | bytes[22]<<8 | bytes[23]) >>> 0;
    if(w > 0 && h > 0) return { w:w, h:h };
  }
  return { w:4, h:3 };
}

export function drawChartBlob(spec, ratio, accent, mime){
  return new Promise(function(resolve){
    var W = 1200, H = Math.max(360, Math.round(W / Math.max(0.6, Math.min(4, ratio))));
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var g = cv.getContext("2d");
    var FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
    var PALETTE = ["#" + (accent||"1F3864"), "#7F8C8D", "#C28A1B", "#3F6FB5", "#A9432F", "#5B8F5B"];
    g.fillStyle = "#FFFFFF"; g.fillRect(0,0,W,H);
    var cats = (spec.cats||[]).map(String);
    var series = (spec.series||[]).map(function(s){ return { name:String(s.name||""), values:(s.values||[]).map(Number) }; });
    var top = 26;
    if(spec.title){ g.fillStyle = "#1A1A1A"; g.font = "bold 44px " + FONT; g.textAlign = "center"; g.fillText(String(spec.title), W/2, 58); top = 96; }
    var legendH = series.length > 1 ? 80 : 0;
    var L = 140, R = W - 40, T = top + 30, B = H - 84 - legendH;
    var max = 0; series.forEach(function(s){ s.values.forEach(function(v){ if(isFinite(v) && v > max) max = v; }); });
    if(max <= 0) max = 1;
    var pow = Math.pow(10, Math.floor(Math.log(max)/Math.LN10)), step = pow;
    if(max/pow < 2) step = pow/5; else if(max/pow < 5) step = pow/2;
    var ymax = Math.ceil(max*1.12/step)*step;
    g.font = "34px " + FONT; g.textAlign = "right"; g.textBaseline = "middle";
    for(var v = 0; v <= ymax + step/2; v += step){
      var yy = B - (v/ymax)*(B-T);
      g.strokeStyle = "#D9DEDB"; g.lineWidth = 1; g.beginPath(); g.moveTo(L, yy); g.lineTo(R, yy); g.stroke();
      g.fillStyle = "#5F6E68"; g.fillText(String(Math.round(v*100)/100), L - 16, yy);
    }
    g.strokeStyle = "#5F6E68"; g.lineWidth = 2; g.beginPath(); g.moveTo(L, B); g.lineTo(R, B); g.stroke();
    var n = Math.max(1, cats.length), band = (R-L)/n;
    g.textAlign = "center"; g.textBaseline = "top"; g.fillStyle = "#1A1A1A"; g.font = "36px " + FONT;
    cats.forEach(function(c, i){ g.fillText(c, L + band*(i+0.5), B + 16); });
    if(spec.kind === "line"){
      series.forEach(function(s, si){
        g.strokeStyle = PALETTE[si % PALETTE.length]; g.fillStyle = g.strokeStyle; g.lineWidth = 7; g.beginPath();
        s.values.forEach(function(val, i){ var x = L + band*(i+0.5), y2 = B - (val/ymax)*(B-T); if(i===0) g.moveTo(x,y2); else g.lineTo(x,y2); });
        g.stroke();
        s.values.forEach(function(val, i){ var x = L + band*(i+0.5), y2 = B - (val/ymax)*(B-T);
          g.beginPath(); g.arc(x, y2, 11, 0, Math.PI*2); g.fill();
          if(series.length <= 2){ g.font = "32px " + FONT; g.textBaseline = "bottom"; g.fillText(String(val), x, y2 - 16); g.textBaseline = "top"; } });
      });
    } else {
      var gw = band*0.68, bw = gw/Math.max(1, series.length);
      series.forEach(function(s, si){
        g.fillStyle = PALETTE[si % PALETTE.length];
        s.values.forEach(function(val, i){
          var x = L + band*i + (band-gw)/2 + bw*si, hh = (val/ymax)*(B-T);
          g.fillRect(x, B - hh, bw - 4, hh);
          g.fillStyle = "#1A1A1A"; g.font = "32px " + FONT; g.textBaseline = "bottom";
          g.fillText(String(val), x + (bw-4)/2, B - hh - 6);
          g.textBaseline = "top"; g.fillStyle = PALETTE[si % PALETTE.length];
        });
      });
    }
    if(legendH){
      g.font = "34px " + FONT; g.textBaseline = "middle"; g.textAlign = "left";
      var widths = series.map(function(s){ return g.measureText(s.name).width + 84; });
      var x0 = (W - widths.reduce(function(a,b){ return a+b; }, 0))/2, ly = H - 46;
      series.forEach(function(s, si){
        g.fillStyle = PALETTE[si % PALETTE.length]; g.fillRect(x0, ly - 14, 30, 28);
        g.fillStyle = "#1A1A1A"; g.fillText(s.name, x0 + 42, ly); x0 += widths[si];
      });
    }
    cv.toBlob(function(b){ resolve(b); }, mime || "image/png", 0.92);
  });
}

export function tplDigest(t, p){
  var sp = t.spec || {}, sit = sp.situation || {};
  var parts = [
    "과제 제목: " + (t.title || t.request.topic || ""),
    "기법: " + (t.request.method||"") + " / 대상: " + (t.request.grade||"") + " / 작성 시간: " + (t.request.minutes||"") + "분",
    "현재 시각: " + (sit.date||""), "대상 역할: " + (sit.role||""), "가상 조직: " + (sit.org||""), "상급자: " + (sit.superior||""),
    "배경: " + (sit.why_now||""),
    "제약: " + (sit.constraints||[]).join(" / "),
    "가상조직: " + JSON.stringify(sp.org_profile||{}),
    "해결과제: " + (sp.problems||[]).map(function(q){ return (q.id||"") + ". " + (q.title||"") + (q.deadline ? " (" + q.deadline + ")" : ""); }).join(" / "),
    "이해관계자: " + (sp.stakeholders||[]).map(function(x){ return x.name + " — " + (x.demand||""); }).join(" / "),
    "FT 질문: " + JSON.stringify(sp.ft_questions||[]),
    "역량 사전:\n" + compsToText((p && p.competencies) || []),
    "가상 명명 규칙: " + ((p && p.fictionRules) || "")
  ];
  (t.materials||[]).forEach(function(m, i){
    parts.push("\n### 새 과제 자료 " + (m.id||(i+1)) + " — " + (m.name||"") + " [" + (m.type||"") + "]\n" + clip(m.body||"", 2600));
  });
  return parts.join("\n");
}

export function dedupePhrase(v){
  var x = String(v==null?"":v), prev;
  do { prev = x; x = x.replace(/([가-힣]\S+(?:[ \t]+\S+){0,6})[ \t]+\1(?=[\s.,)]|$)/g, "$1"); } while(x !== prev);
  return x;
}

export async function fillTemplate(fileOrBytes, t, p, hooks){
  hooks = hooks || {};
  var zip = await JSZip.loadAsync(fileOrBytes);
  var names = Object.keys(zip.files).filter(function(n){ return /^ppt\/slides\/slide\d+\.xml$/.test(n); });
  names.sort(function(a,b){ return Number(a.match(/(\d+)/)[1]) - Number(b.match(/(\d+)/)[1]); });
  if(!names.length) throw new Error("이 파일에서 슬라이드를 찾지 못했습니다");
  var digest = tplDigest(t, p);
  var accent = hooks.accent || null;
  var report = { slides:names.length, changed:0, kept:0, overflow:[], chartsRedrawn:0, picsKept:0, failed:[] };
  var outline = [];
  for(var i=0;i<names.length;i++){
    var x0 = await zip.files[names[i]].async("string");
    outline.push((i+1) + "쪽: " + clip(tplUnits(x0).map(function(u){ return u.text; }).join(" ").replace(/\s+/g," "), 90));
  }
  for(var k=0;k<names.length;k++){
    if(hooks.progress) hooks.progress(k+1, names.length);
    var xml = await zip.files[names[k]].async("string");
    var units = tplUnits(xml);
    var relName = names[k].replace("slides/", "slides/_rels/") + ".rels";
    var pics = zip.files[relName] ? tplPics(xml, await zip.files[relName].async("string")) : [];
    if(!units.length) continue;
    var data = {
      outline: outline.join("\n"), digest: digest, page: k+1, pages: names.length, pictures: pics.length,
      units: JSON.stringify(units.map(function(u, i){ return { i:i, p:u.p, text:u.text }; }))
    };
    var res = null;
    try{ res = await hooks.rewrite(data); }
    catch(e){ report.failed.push(k+1); continue; }
    var texts = res && res.texts;
    if(!Array.isArray(texts) || texts.length !== units.length){ report.failed.push(k+1); continue; }
    texts = texts.map(function(x, i){ return typeof x === "string" && x.length ? dedupePhrase(x) : units[i].text; });
    var risky = 0;
    units.forEach(function(u, i){
      if(texts[i] !== u.text) report.changed++; else report.kept++;
      if(u.text.length >= 12 && texts[i].length > u.text.length*1.35) risky++;
    });
    if(risky) report.overflow.push((k+1) + "쪽(" + risky + "곳)");
    zip.file(names[k], tplApply(xml, units, texts));
    var charts = (res && res.charts) || [];
    for(var c=0;c<pics.length;c++){
      var sp = charts[c];
      if(sp && sp.cats && sp.series && sp.series.length && hooks.draw){
        try{
          var bytes = await zip.files[pics[c]].async("uint8array");
          var dim = pngSize(bytes);
          var blob = await hooks.draw(sp, dim.w/dim.h, accent, /\.png$/i.test(pics[c]) ? "image/png" : "image/jpeg");
          if(blob){ zip.file(pics[c], blob); report.chartsRedrawn++; continue; }
        }catch(e){}
      }
      report.picsKept++;
    }
  }
  var out = await zip.generateAsync({ type: hooks.outType || "blob", compression:"DEFLATE",
    mimeType:"application/vnd.openxmlformats-officedocument.presentationml.presentation" });
  return { file:out, report:report };
}
