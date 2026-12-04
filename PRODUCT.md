# Product

<!-- impeccable:product-schema 1 -->

> 주의: 이 파일은 사용자 인터뷰 없이 저장소(README, 코드, 화면)와 총괄이 전한 요청 원문만으로 작성했다.
> `[추정]` 표시는 사용자 확인이 필요하다.

## Platform

web

## Users
- 공공기관 공무원 등 역량평가(AC/DC) 응시자(참가자). 평가 과제를 연습·실전으로 응시하고 AI 채점 결과를 확인한다. [추정]
- FT(평가 운영·검토자). 과제 등록, 채점 검토·확정, 강의 관리를 한다.

## Product Purpose
역량평가의 대표 시뮬레이션 과제인 역할수행(Role-Play)과 서류함(In-Basket)을 웹에서 수행하고, 생성형 AI가 상대역 연기, 채점, 피드백을 제공한다. 현재 R&D 단계의 실동작 데모이며 기능이 보안보다 우선이다.

## Positioning
AI 상대역과 면담 영상 비언어 분석까지 갖춘 역량평가 연습·실전 응시 포털.

## Operating Context
- 응시 흐름: 과제 숙지 -> 응시(통화형 역할수행 / 서류함) -> AI 채점 -> (실전은 FT 검토, 공개 대기) -> 결과.
- 통화·숙지 화면은 카메라와 마이크를 쓰는 어두운 무대형 화면이다.
- 한국어 UI, 데스크톱 중심이며 모바일 폭도 지원한다.

## Capabilities and Constraints
- 스택: Vue 3 + Vite, Tailwind CDN 런타임(index.html 인라인 설정), Pretendard Variable.
- 새 의존성과 외부 폰트는 추가하지 않는다. 로고는 변경하지 않는다(파랑 유지).

## Brand Commitments
로고 파랑(#1d5fbf)을 기본색으로 확장한 신뢰감 있는 공공 포털 톤("Civic Blue", 사용자 확정).

## Evidence on Hand
실제 시나리오 두 건(README). 후기, 고객 사례, 수치 등은 없으며 지어내지 않는다.

## Product Principles
- 지금 무엇을 이어서 하면 되는가를 가장 먼저 보여 준다.
- 상태색(진행, 완료, 경고, 오류)은 브랜드색과 분리하고 두 테마에서 의미를 유지한다.
- 숫자 0도 숨기지 않는다.

## Accessibility & Inclusion
본문 4.5:1, 입력 테두리·아이콘 3:1 이상. prefers-reduced-motion 존중. 키보드 포커스 표시.
