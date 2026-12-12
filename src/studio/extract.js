// 업로드한 파일에서 글자·디자인 토큰 뽑기
// 원본: 역량과제 설계실(단일 페이지)에서 옮긴 코드

import JSZip from 'jszip';

// pdf.js는 크므로 PDF를 읽을 때만 불러온다
async function loadPdfjs() {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs;
}

export function xmlUnescape(t){
  return t.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'")
          .replace(/&#(\d+);/g, function(m,d){ return String.fromCharCode(Number(d)); })
          .replace(/&amp;/g,"&");
}
export function stripTags(x){ return xmlUnescape(String(x).replace(/<[^>]+>/g,"")); }
export async function extractPptxDesign(file){
  var zip = await JSZip.loadAsync(file);
  var out = {};
  var themes = Object.keys(zip.files).filter(function(n){ return /^ppt\/theme\/theme\d+\.xml$/.test(n); }).sort();
  if(themes.length){
    var xml = await zip.files[themes[0]].async("string");
    var scheme = (xml.match(/<a:clrScheme[\s\S]*?<\/a:clrScheme>/) || [""])[0];
    function clr(tag){
      var m = scheme.match(new RegExp("<a:" + tag + ">([\\s\\S]*?)</a:" + tag + ">"));
      if(!m) return null;
      var sr = m[1].match(/srgbClr val="([0-9A-Fa-f]{6})"/);
      if(sr) return sr[1].toUpperCase();
      var sy = m[1].match(/lastClr="([0-9A-Fa-f]{6})"/);
      return sy ? sy[1].toUpperCase() : null;
    }
    out.themeAccent = clr("accent1");
    function fontOf(kind){
      var b = xml.match(new RegExp("<a:" + kind + ">([\\s\\S]*?)</a:" + kind + ">"));
      if(!b) return null;
      var ea = b[1].match(/<a:ea typeface="([^"]+)"/);
      if(ea && ea[1]) return ea[1];
      var lt = b[1].match(/<a:latin typeface="([^"]+)"/);
      return lt && lt[1] ? lt[1] : null;
    }
    out.themeFont = fontOf("majorFont");
  }
  var slides = Object.keys(zip.files).filter(function(n){ return /^ppt\/slides\/slide\d+\.xml$/.test(n); });
  slides.sort(function(a,b){ return Number(a.match(/(\d+)/)[1]) - Number(b.match(/(\d+)/)[1]); });
  var fcount = {}, ccount = {};
  for(var i=0;i<Math.min(slides.length, 12);i++){
    var sx = await zip.files[slides[i]].async("string");
    (sx.match(/typeface="([^"]+)"/g) || []).forEach(function(h){
      var v = h.slice(10, -1);
      if(v && v.charAt(0) !== "+") fcount[v] = (fcount[v]||0) + 1;
    });
    (sx.match(/<a:srgbClr val="([0-9A-Fa-f]{6})"\s*\/>/g) || []).forEach(function(h){
      var v = h.match(/val="([0-9A-Fa-f]{6})"/)[1].toUpperCase();
      ccount[v] = (ccount[v]||0) + 1;
    });
  }
  function top(o){ var k = Object.keys(o); if(!k.length) return null; k.sort(function(a,b){ return o[b]-o[a]; }); return k[0]; }
  function chan(h){ return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)]; }
  function lum(h){ var c = chan(h); return (0.299*c[0] + 0.587*c[1] + 0.114*c[2]) / 255; }
  function sat(h){ var c = chan(h); return Math.max.apply(null,c) - Math.min.apply(null,c); }
  var ranked = Object.keys(ccount).sort(function(a,b){ return ccount[b]-ccount[a]; });
  out.slideFont = top(fcount);
  out.palette = ranked.slice(0, 8);
  out.accent = ranked.filter(function(c){ var l = lum(c); return sat(c) >= 30 && l > 0.08 && l < 0.62; })[0]
            || out.themeAccent || null;
  var pr = zip.files["ppt/presentation.xml"];
  if(pr){
    var px = await pr.async("string");
    var tag = px.match(/<p:sldSz\b[^>]*>/);
    if(tag){
      var cx = tag[0].match(/\bcx="(\d+)"/), cy = tag[0].match(/\bcy="(\d+)"/);
      if(cx && cy) out.slide = { w: Math.round(Number(cx[1])/9144)/100, h: Math.round(Number(cy[1])/9144)/100 };
    }
  }
  out.font = out.slideFont || out.themeFont || null;
  return out;
}
export async function extractDocxText(file){
  var zip = await JSZip.loadAsync(file);
  var f = zip.files["word/document.xml"];
  if(!f) throw new Error("이 파일에서 본문을 찾지 못했습니다");
  var xml = await f.async("string");
  var out = [];
  function paras(part){
    (part.split(/<w:p[\s>]/).slice(1)).forEach(function(chunk){
      var hits = chunk.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g) || [];
      var line = hits.map(stripTags).join("").trim();
      if(line) out.push(line);
    });
  }
  xml.split(/(<w:tbl[\s>][\s\S]*?<\/w:tbl>)/).forEach(function(part){
    if(/^<w:tbl[\s>]/.test(part)){
      (part.match(/<w:tr[\s>][\s\S]*?<\/w:tr>/g) || []).forEach(function(tr){
        var cells = (tr.match(/<w:tc[\s>][\s\S]*?<\/w:tc>/g) || []).map(function(tc){
          var hits = tc.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g) || [];
          return hits.map(stripTags).join("").trim();
        });
        if(cells.some(function(c){ return c; })) out.push(cells.join(" | "));
      });
    } else paras(part);
  });
  var text = out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if(!text) throw new Error("이 파일에서 글자를 찾지 못했습니다");
  return text;
}
export async function extractXlsxText(file){
  var zip = await JSZip.loadAsync(file);
  var shared = [];
  if(zip.files["xl/sharedStrings.xml"]){
    var sx = await zip.files["xl/sharedStrings.xml"].async("string");
    (sx.match(/<si>[\s\S]*?<\/si>/g) || []).forEach(function(si){
      var ts = si.match(/<t[^>]*>[\s\S]*?<\/t>/g) || [];
      shared.push(ts.map(stripTags).join(""));
    });
  }
  var sheets = Object.keys(zip.files).filter(function(n){ return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); });
  sheets.sort(function(a,b){ return Number(a.match(/(\d+)/)[1]) - Number(b.match(/(\d+)/)[1]); });
  var out = [];
  for(var i=0;i<sheets.length;i++){
    var xml = await zip.files[sheets[i]].async("string");
    var rows = xml.match(/<row[\s\S]*?<\/row>/g) || [];
    var lines = [];
    rows.forEach(function(r){
      var cells = r.match(/<c[^>]*>[\s\S]*?<\/c>|<c[^>]*\/>/g) || [];
      var vals = cells.map(function(c){
        var isShared = /\bt="s"/.test(c);
        var inline = c.match(/<is>[\s\S]*?<\/is>/);
        if(inline) return stripTags(inline[0]);
        var v = c.match(/<v>([\s\S]*?)<\/v>/);
        if(!v) return "";
        return isShared ? (shared[Number(v[1])] || "") : xmlUnescape(v[1]);
      });
      while(vals.length && !vals[vals.length-1]) vals.pop();
      if(vals.length) lines.push(vals.join(" | "));
    });
    if(lines.length) out.push("--- 시트 " + (i+1) + " ---\n" + lines.join("\n"));
  }
  if(!out.length) throw new Error("이 파일에서 글자를 찾지 못했습니다");
  return out.join("\n\n");
}
export async function extractHwpxText(file){
  var zip = await JSZip.loadAsync(file);
  var names = Object.keys(zip.files).filter(function(n){ return /^Contents\/section\d+\.xml$/i.test(n); });
  if(!names.length) names = Object.keys(zip.files).filter(function(n){ return /section\d+\.xml$/i.test(n); });
  if(!names.length) throw new Error("이 파일에서 본문을 찾지 못했습니다");
  names.sort(function(a,b){ return Number(a.match(/(\d+)\.xml$/i)[1]) - Number(b.match(/(\d+)\.xml$/i)[1]); });
  var T  = /<(?:\w+:)?t(?:\s[^>]*)?>[\s\S]*?<\/(?:\w+:)?t>/g;
  var out = [];
  function paras(part){
    part.split(/<(?:\w+:)?p(?:\s[^>]*)?>/).slice(1).forEach(function(chunk){
      var hits = chunk.match(T) || [];
      var line = hits.map(stripTags).join("").trim();
      if(line) out.push(line);
    });
  }
  for(var i=0;i<names.length;i++){
    var xml = await zip.files[names[i]].async("string");
    xml.split(/(<(?:\w+:)?tbl(?:\s[^>]*)?>[\s\S]*?<\/(?:\w+:)?tbl>)/).forEach(function(part){
      if(/^<(?:\w+:)?tbl[\s>]/.test(part)){
        (part.match(/<(?:\w+:)?tr(?:\s[^>]*)?>[\s\S]*?<\/(?:\w+:)?tr>/g) || []).forEach(function(tr){
          var cells = (tr.match(/<(?:\w+:)?tc(?:\s[^>]*)?>[\s\S]*?<\/(?:\w+:)?tc>/g) || []).map(function(tc){
            var hits = tc.match(T) || [];
            return hits.map(stripTags).join("").trim();
          });
          if(cells.some(function(c){ return c; })) out.push(cells.join(" | "));
        });
      } else paras(part);
    });
  }
  var text = out.join("\n").replace(/\n{3,}/g,"\n\n").trim();
  if(!text) throw new Error("이 파일에서 글자를 찾지 못했습니다");
  return text;
}
export async function extractPdfText(file){
  var pdfjsLib = await loadPdfjs();
  var buf = await file.arrayBuffer();
  var doc = await pdfjsLib.getDocument({ data: buf }).promise;
  var out = [];
  for(var i=1;i<=doc.numPages;i++){
    var pg = await doc.getPage(i);
    var tc = await pg.getTextContent();
    var txt = tc.items.map(function(it){ return it.str; }).join(" ").replace(/\s+/g," ").trim();
    if(txt) out.push("--- " + i + "쪽 ---\n" + txt);
  }
  if(!out.length) throw new Error("글자가 없는 PDF입니다. 스캔본이면 대화에 올려 주세요");
  return out.join("\n\n");
}
export async function extractAnyText(file){
  var name = (file.name||"").toLowerCase();
  if(file.size > 25*1024*1024) throw new Error("파일이 너무 큽니다 (25MB 이하)");
  if(/\.pptx$/.test(name)) return extractPptxText(file);
  if(/\.docx$/.test(name)) return extractDocxText(file);
  if(/\.xlsx$/.test(name) || /\.xlsm$/.test(name)) return extractXlsxText(file);
  if(/\.pdf$/.test(name))  return extractPdfText(file);
  if(/\.hwpx$/.test(name)) return extractHwpxText(file);
  if(/\.(txt|md|csv|tsv|json)$/.test(name)) return file.text();
  if(/\.hwp$/.test(name))
    throw new Error("구형 .hwp는 읽지 못합니다. 한글에서 '다른 이름으로 저장 → HWPX' 또는 PDF로 바꿔 올려 주세요");
  if(/\.(ppt|doc|xls)$/.test(name))
    throw new Error("옛 형식(.ppt/.doc/.xls)은 읽지 못합니다. pptx·docx·xlsx로 저장해 다시 올려 주세요");
  throw new Error("지원하지 않는 형식입니다");
}
export async function extractPptxText(file){
  var zip = await JSZip.loadAsync(file);
  var names = Object.keys(zip.files).filter(function(n){ return /^ppt\/slides\/slide\d+\.xml$/.test(n); });
  names.sort(function(a,b){ return Number(a.match(/(\d+)/)[1]) - Number(b.match(/(\d+)/)[1]); });
  var out = [];
  for(var i=0;i<names.length;i++){
    var xml = await zip.files[names[i]].async("string");
    var hits = xml.match(/<a:t>[\s\S]*?<\/a:t>/g) || [];
    var page = hits.map(function(h){ return xmlUnescape(h.replace(/<[^>]+>/g,"")); }).join(" ").replace(/\s+/g," ").trim();
    if(page) out.push("--- " + (i+1) + "쪽 ---\n" + page);
  }
  if(!out.length) throw new Error("이 파일에서 글자를 찾지 못했습니다 (이미지로만 된 자료일 수 있습니다)");
  return out.join("\n\n");
}
