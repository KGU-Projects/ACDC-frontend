// 공용 도우미

// 원본: 역량과제 설계실(단일 페이지)에서 옮긴 코드

export function uid(p){ return (p||"") + Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

export function nowISO(){ return new Date().toISOString(); }

export function fmtDate(s){ if(!s) return "—"; try{ var d=new Date(s); return d.getFullYear()+"."+String(d.getMonth()+1).padStart(2,"0")+"."+String(d.getDate()).padStart(2,"0"); }catch(e){ return "—"; } }

export function clip(s,n){ s = String(s==null?"":s); return s.length>n ? s.slice(0,n) : s; }

export function countChars(s){ return String(s||"").replace(/\s/g,"").length; }
