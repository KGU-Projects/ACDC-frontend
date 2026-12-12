// 역량 사전

// 원본: 역량과제 설계실(단일 페이지)에서 옮긴 코드

export function parseComps(text){
  var out=[], cur=null;
  function head(s){
    var m = s.match(/^([^:.—–]{1,40})\s*[:.—–]\s*([\s\S]*)$/);
    return m ? [m[1].trim(), m[2].trim()] : [s.trim(), ""];
  }
  String(text||"").split("\n").forEach(function(raw){
    var line = raw.trim();
    if(!line) return;
    var isBullet = /^[-•*▪○‐⁃]\s*/.test(line);
    if(isBullet) line = line.replace(/^[-•*▪○‐⁃]\s*/,"");
    if(!isBullet){
      var pi = line.indexOf("|");
      var nm = (pi>=0?line.slice(0,pi):line).trim().replace(/^\d+\s*[.)·]\s*/,"");
      if(!nm) return;
      cur = { name:nm, definition: pi>=0?line.slice(pi+1).trim():"", sub:[] };
      out.push(cur);
      return;
    }
    if(!cur) return;
    var h = head(line), name = h[0], rest = h[1];
    if(/^(역량\s*)?정의/.test(name)){ if(rest) cur.definition = rest; return; }
    if(/^하위\s*요소$/.test(name) && !rest) return;
    if(!name) return;
    cur.sub.push({ name:name, indicators: rest ? rest.split("/").map(function(x){return x.trim();}).filter(Boolean) : [] });
  });
  return out;
}

export function compsToText(comps){
  return (comps||[]).map(function(c){
    var head = c.name + (c.definition ? " | " + c.definition : "");
    var subs = (c.sub||[]).map(function(s){ return "  - " + s.name + (s.indicators&&s.indicators.length ? ": " + s.indicators.join(" / ") : ""); });
    return [head].concat(subs).join("\n");
  }).join("\n");
}

export const COMP_LIBRARY = [
{name:"문제인식", group:"사고", definition:"정보를 수집·분석하여 당면한 문제의 본질과 원인을 규명하는 역량", sub:[
  {name:"정보 수집·분석", indicators:["다양한 경로에서 필요한 정보를 빠짐없이 수집한다","자료 간 연계성을 고려하여 상황을 종합적으로 이해한다","사실과 의견, 현상과 추측을 구분하여 판단한다"]},
  {name:"핵심 문제 규명", indicators:["드러난 현상과 그 원인을 구분한다","다각도로 분석하여 근본 원인을 도출하고 구조화한다","원인 간 인과관계를 고려하여 핵심 문제를 특정한다"]},
  {name:"영향 예측", indicators:["문제를 방치할 경우의 파급효과를 예측한다","이해관계자별로 미치는 영향을 구분하여 파악한다"]}]},

{name:"전략적 사고", group:"사고", definition:"장기적 관점에서 조직이 나아갈 방향을 설정하고 과제의 우선순위를 판단하는 역량", sub:[
  {name:"환경 분석", indicators:["내·외부 환경 변화를 조직의 과제와 연결하여 해석한다","기회 요인과 위협 요인을 구분하여 제시한다"]},
  {name:"방향 설정", indicators:["조직의 미션·비전에 부합하는 추진 방향을 제시한다","중장기 관점에서 과제를 단계적으로 배열한다"]},
  {name:"우선순위 판단", indicators:["중요도와 시급성을 함께 고려하여 순위를 정한다","한정된 자원 안에서 선택과 집중의 근거를 제시한다"]}]},

{name:"기획력", group:"사고", definition:"정책이나 사업의 방향을 설계하고 논리적으로 체계화하는 역량", sub:[
  {name:"과제 도출", indicators:["현황 분석을 바탕으로 해결해야 할 과제를 도출한다","과제 간 관계를 구조화하여 제시한다"]},
  {name:"대안 설계", indicators:["실현 가능한 복수의 대안을 제시한다","대안별 장단점과 비교 기준을 함께 제시한다","대안의 파급효과를 고려하여 최적안을 선택한다"]},
  {name:"논리적 체계화", indicators:["목적·목표·수단이 일관되게 연결되도록 구성한다","실행 가능성을 검토하여 구체화한다"]}]},

{name:"상황판단", group:"사고", definition:"제한된 정보와 시간 안에서 우선순위를 정하고 책임 있게 결정하는 역량", sub:[
  {name:"긴급성·중요도 판단", indicators:["기한의 임박도와 파급효과를 함께 고려한다","되돌릴 수 없는 결정을 먼저 식별한다"]},
  {name:"신속한 결정", indicators:["정보가 불완전하더라도 판단을 미루지 않는다","판단의 근거를 분명히 밝힌다"]},
  {name:"책임 있는 처리", indicators:["자신의 권한 범위를 인식하고 상급자 결심이 필요한 사안을 구분한다","결정에 따른 결과를 회피하지 않는다"]}]},

{name:"성과지향", group:"실행", definition:"도전적인 목표를 설정하고 달성을 위해 실행 과정을 관리하는 역량", sub:[
  {name:"목표 설정", indicators:["조직 목표와 연계하여 구체적이고 측정 가능한 목표를 수립한다","목표 수준의 근거를 양적·질적으로 제시한다","수립한 목표를 구성원 및 이해관계자와 공유할 방안을 제시한다"]},
  {name:"실행계획 수립", indicators:["목표 달성에 필요한 세부 과제를 도출하고 일정과 주체를 명확히 한다","필요한 인적·물적 자원과 확보 방안을 제시한다"]},
  {name:"점검 및 관리", indicators:["진행 상황을 주기적으로 점검할 시점과 지표를 제시한다","발생 가능한 장애요인을 예측하고 대비책을 마련한다","결과를 평가하여 다음 계획에 반영한다"]}]},

{name:"실행관리", group:"실행", definition:"수립한 계획을 현장에서 관철시키고 추진 과정을 통제하는 역량", sub:[
  {name:"추진 체계 구축", indicators:["실행 주체와 절차를 명확히 정한다","필요한 협조 체계를 사전에 확보한다"]},
  {name:"진도 관리", indicators:["점검 시점과 지표를 설정하여 진행 상황을 파악한다","지연과 계획 이탈을 조기에 발견하여 조치한다"]},
  {name:"장애 대응", indicators:["예상되는 장애요인을 사전에 식별한다","대안과 비상계획을 준비한다"]}]},

{name:"조직관리", group:"실행", definition:"구성원과 자원을 효과적으로 배치하여 조직의 역량을 끌어올리는 역량", sub:[
  {name:"업무 배분", indicators:["구성원의 역량과 업무 상황을 고려하여 업무를 배분한다","위임의 범위와 책임 소재를 명확히 한다"]},
  {name:"자원 운영", indicators:["예산·인력·시간을 우선순위에 따라 배분한다","부족한 자원의 확보 또는 대체 방안을 제시한다"]},
  {name:"역량 개발", indicators:["구성원의 강점과 약점을 파악한다","성장 기회를 제공하고 구체적으로 피드백한다"]}]},

{name:"위기대응", group:"실행", definition:"돌발 상황에서 피해를 최소화하고 신속히 수습하는 역량", sub:[
  {name:"상황 인지", indicators:["위험 징후를 조기에 포착한다","사태의 범위와 심각도를 신속히 파악한다"]},
  {name:"초동 조치", indicators:["우선 조치해야 할 사항을 즉시 결정한다","보고 및 전파 체계를 지체 없이 가동한다"]},
  {name:"수습과 재발방지", indicators:["피해 복구 방안을 마련한다","원인을 규명하여 재발방지 대책을 세운다"]}]},

{name:"조정·통합", group:"관계", definition:"이견과 갈등을 조율하여 상호 수용 가능한 합의를 이끌어내는 역량", sub:[
  {name:"이해관계 파악", indicators:["관련 당사자와 그 입장을 폭넓게 파악한다","갈등의 본질과 핵심 쟁점을 규명한다","표면적 요구와 실제 이익을 구분한다"]},
  {name:"조정안 마련", indicators:["당사자가 공감할 수 있는 조정 기준을 제시한다","상호 수용 가능한 대안을 마련한다","조정안이 미칠 파급효과를 고려한다"]},
  {name:"합의 도출", indicators:["조직의 입장을 논리적 근거와 함께 설명한다","양보와 획득의 균형을 제시하여 설득한다","합의 사항의 이행 방안까지 마련한다"]}]},

{name:"의사소통", group:"관계", definition:"상대의 의견을 정확히 이해하고 자신의 의견을 논리적이고 효과적으로 전달하는 역량", sub:[
  {name:"적극적 경청", indicators:["상대가 전달하려는 말의 내용과 의도를 정확히 파악한다","언어적·비언어적 반응을 통해 공감을 표현한다","상대의 입장과 감정을 이해하고 존중한다"]},
  {name:"논리적 전달", indicators:["결론을 먼저 제시하고 근거를 덧붙인다","구체적인 자료와 사례로 주장을 뒷받침한다"]},
  {name:"상황 적합성", indicators:["상대의 이해 수준과 관심에 맞게 표현을 조절한다","핵심 내용을 중심으로 간결하고 명확하게 전달한다"]}]},

{name:"협업", group:"관계", definition:"부서와 기관의 경계를 넘어 함께 일하며 성과를 만들어내는 역량", sub:[
  {name:"협업 대상 파악", indicators:["함께 추진해야 할 부서와 기관을 식별한다","상대의 역할과 여건을 이해한다"]},
  {name:"협조 요청", indicators:["협업의 필요성과 상호 이익을 설득력 있게 제시한다","역할과 책임을 명확히 나눈다"]},
  {name:"관계 유지", indicators:["진행 상황을 지속적으로 공유한다","상대의 기여를 인정하고 성과를 나눈다"]}]},

{name:"동기부여", group:"관계", definition:"구성원의 의욕을 이끌어내고 업무 몰입을 높이는 역량", sub:[
  {name:"기대 제시", indicators:["업무의 의미와 조직 기여를 구체적으로 설명한다","기대하는 수준과 역할을 명확히 전달한다"]},
  {name:"인정과 지원", indicators:["성과와 노력을 구체적으로 인정한다","구성원의 어려움을 파악하고 실질적으로 지원한다"]},
  {name:"솔선수범", indicators:["스스로 기준을 지키며 모범을 보인다","어려운 일을 먼저 맡는다"]}]},

{name:"고객지향", group:"관계", definition:"국민과 수요자의 관점에서 요구를 파악하고 서비스를 개선하는 역량", sub:[
  {name:"수요 파악", indicators:["수요자의 입장에서 불편과 요구를 파악한다","드러나지 않은 잠재 수요까지 고려한다"]},
  {name:"서비스 개선", indicators:["수요자 관점에서 절차와 기준을 재검토한다","수요자가 체감할 수 있는 개선 방안을 제시한다"]},
  {name:"신뢰 형성", indicators:["처리 과정과 결과를 투명하게 알린다","수요자 의견을 지속적으로 반영할 경로를 마련한다"]}]},

{name:"변화관리", group:"변화", definition:"변화의 필요성을 인식시키고 구성원의 수용을 이끌어내는 역량", sub:[
  {name:"변화 필요성 인식", indicators:["현재 방식의 한계를 구체적 근거로 설명한다","변화하지 않을 경우의 위험을 제시한다"]},
  {name:"변화 방향 제시", indicators:["변화 후의 모습을 구체적으로 그려 보인다","단계적 추진 방안을 제시한다"]},
  {name:"저항 관리", indicators:["예상되는 반발의 원인을 파악한다","구성원의 우려를 해소할 방안을 제시한다","변화 과정을 공유하고 참여를 유도한다"]}]},

{name:"전문성", group:"기본", definition:"담당 분야의 지식과 경험을 업무 상황에 맞게 적용하는 역량", sub:[
  {name:"지식 활용", indicators:["관련 법령·제도·절차를 정확히 적용한다","선례와 타 기관 사례를 참고하여 판단한다"]},
  {name:"실무 적용", indicators:["전문 지식을 현장 상황에 맞게 조정하여 적용한다","기술적·제도적 타당성을 검토한다"]},
  {name:"자기개발", indicators:["변화하는 제도와 기술을 지속적으로 학습한다"]}]},

{name:"공직윤리", group:"기본", definition:"공직자로서의 책임과 청렴을 지키며 공익을 우선하는 역량", sub:[
  {name:"공공성 인식", indicators:["사익보다 공익을 우선하여 판단한다","결정이 국민에게 미칠 영향을 고려한다"]},
  {name:"청렴성", indicators:["이해충돌의 소지를 사전에 차단한다","절차와 기준을 투명하고 일관되게 적용한다"]},
  {name:"책임성", indicators:["맡은 일의 결과를 회피하지 않는다","잘못을 인정하고 바로잡는다"]}]}
];

export function libBlock(c){
  return compsToText([{ name:c.name, definition:c.definition, sub:c.sub }]);
}

export function subKeys(profile){
  var out=[];
  (profile.competencies||[]).forEach(function(c){ (c.sub||[]).forEach(function(s){ out.push(c.name+"/"+s.name); }); });
  return out;
}

export function profileBrief(p){
  return [
    "기관명(가상 처리 대상): " + p.name,
    "기관 유형: " + p.orgType,
    "대상 호칭: " + p.participantLabel,
    "직위 체계: " + p.roleTitles,
    "조직 계통: " + p.orgHierarchy,
    "과제 구조: " + p.taskStructure,
    "답안 양식: " + p.answerFormat,
    "기법·시간: " + p.methods,
    "평정 체계: " + p.ratingScale,
    "역량 × 기법: " + (p.matrix||"(미정)"),
    "가상 명명 규칙: " + p.fictionRules,
    "",
    "역량 사전:",
    compsToText(p.competencies)
  ].join("\n");
}
