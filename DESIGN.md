---
name: AC/DC 역량평가 포털
description: 로고의 파랑을 기본색으로 확장한 신뢰감 있는 공공 포털 톤(Civic Blue). 라이트·다크 두 테마.
colors:
  ground: "#eef2f8"
  surface: "#f8fafc"
  ink: "#0f1b2d"
  muted: "#4b5a70"
  faint: "#5d6b80"
  line: "#dbe3f0"
  control: "#7d8aa0"
  primary: "#1d5fbf"
  primary-hover: "#174c99"
  accent-tint: "#e3edfb"
  accent-line: "#c7d9f5"
  navy: "#0e2a5a"
  navy-fill: "#8fb4ec"
  positive: "#1b7a4b"
  negative: "#c4242a"
  warning: "#8a4b05"
  warning-bg: "#fff4e0"
  dark-ground: "#0e1624"
  dark-surface: "#162133"
  dark-ink: "#e6ecf5"
  dark-primary: "#5b9cf2"
typography:
  body:
    fontFamily: "Pretendard Variable, Pretendard, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  caption:
    fontFamily: "Pretendard Variable, Pretendard, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  lead:
    fontFamily: "Pretendard Variable, Pretendard, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
  heading:
    fontFamily: "Pretendard Variable, Pretendard, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.5
  title:
    fontFamily: "Pretendard Variable, Pretendard, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.3
  stat:
    fontFamily: "Pretendard Variable, Pretendard, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.1
rounded:
  card: "10px"
  control: "8px"
  chip: "4px"
spacing:
  card-padding: "24px"
  card-gap: "16px"
  section-gap: "40px"
---

# Design System: AC/DC 역량평가 포털

## Overview

공공 포털의 신뢰감. 로고의 파랑(#1d5fbf)이 기본색이며 버튼, 링크, 포커스, 진행 트랙, 상단바 2px 라인에 쓴다. 상태색(긍정·경고·오류)은 브랜드색과 분리한다. 한 화면에서 가장 큰 블록은 진한 남색(#0e2a5a) 히어로 카드("이어서 진행")다.

토큰의 원본은 `src/style.css`의 `:root`(라이트)와 `[data-theme="dark"]`(다크)이며, Tailwind 색 이름은 `index.html`의 CDN 인라인 설정(실제 런타임)과 `tailwind.config.js`가 같은 이름으로 참조한다. 세 곳은 항상 동기화한다.

## Colors

- 바탕 `ground` #eef2f8, 카드 `surface` #f8fafc: 순백을 쓰지 않는다. 카드가 바탕보다 살짝 밝고(1.07:1) 선과 그림자로 층을 나눈다.
- 글자: `ink` 본문(카드 16.5:1), `muted` 보조(6.7:1), `faint` 약한 글자(5.2:1).
- `control` 입력 테두리 #7d8aa0(카드 3.3:1).
- `primary` #1d5fbf, 그 위 글자 `on-primary`. 옅은 청색 면 `accent-tint` 위의 글자는 `accent-ink` #174c99.
- 진한 면 `navy`: `.on-navy` 클래스가 --ink/--muted/--accent/--track 변수를 덮어써서 안쪽 요소가 같은 토큰 이름을 그대로 쓴다.
- 상태: positive, negative(+ on-negative), warning/warning-bg, 그리고 알약용 `--pill-*`.
- 다크: 순흑·순백을 피한 청색 계열(ground #0e1624, surface #162133, ink #e6ecf5). primary는 #5b9cf2로 올리고 그 위 글자는 어두운 #08162e.
- 통화·숙지 무대(`--stage-*`)는 두 테마 모두 같은 어두운 색이다. 그 위의 밝은 입력창은 `--stage-paper*` 고정 토큰을 쓴다.

## Typography

Pretendard Variable 하나. 스케일 12/14/16/20/28/36. 제목 700, 본문 400, 본문 14px 행간 1.6. 통계 숫자 36/700이며 0도 흐리게 하지 않는다(미확인 "–"만 faint).

## Layout

카드 안 24px, 카드 간 16px, 섹션 간 40px. 콘텐츠 폭 최대 1280px.

## Elevation & Depth

카드 `0 1px 2px rgba(15,42,90,.06)`(`shadow-card`), 모달만 `0 12px 32px rgba(15,42,90,.16)`(`shadow-modal`). 다크는 같은 구조에 검정 알파.

## Shapes

카드 10px(`rounded-card`), 컨트롤 8px(`rounded-control`), 칩 4px(`rounded-chip`).

## Components

- 상단바: 아래 2px `primary` 라인, 오른쪽에 라이트/다크/시스템 토글(`ThemeToggle`).
- 활성 메뉴: `accent-tint` 알약 + `accent-ink` 글자.
- 진행 트랙(`StageTrack`): 채움 `accent`, 빈 칸 `track`, 페이지 로드 후 처음 그려질 때만 600ms 채움.
- 히어로 카드: `.on-navy`, 흰 버튼(`navyBtnBg`) + 남색 글자, 트랙 채움 #8fb4ec.
- 모션: 색 전환 150ms ease-out. prefers-reduced-motion에서 전환과 애니메이션을 모두 끈다.

## Do's and Don'ts

- Do: 색은 토큰 이름(bg-surface, text-muted, text-onPrimary)으로만 쓴다.
- Do: 새 색은 라이트와 다크 양쪽에 같은 이름으로 추가하고 대비비를 확인한다.
- Don't: 컴포넌트에 `dark:` 변형이나 #hex를 흩뿌리지 않는다.
- Don't: 상태색(오류 등)을 브랜드 파랑으로 대체하지 않는다.
- Don't: 순백(#fff)을 배경에 쓰지 않는다. 글자색(on-primary, on-navy)으로만 허용.
