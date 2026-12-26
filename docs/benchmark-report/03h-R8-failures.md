# Phase 3 심층 해부 — R8 실패·정체 사례와 안티패턴 (F1~F6 통합)

출처: 02-discovery-and-selection.md F1~F6 각 1차 확인 링크
대조: AiPlanPick 현재 코드베이스 동일 패턴 보유 여부

---

## F1 TYSJY/ai-subscription-prices — 과잉 아키텍처·오픈소스-상업 혼합
- 증거: MIT, 6 commits, 1★. README "当前版本不提供历史价格走势图或无人值守的全量定时采集" (history chart·무인 전량 수집 미제공 = 기능 한계 공개), "GitHub仓库用于源码和文档展示，当前完整应用不适用于 GitHub Pages 静态托管" (Pages 정적 호스팅 불가 선언), Workers+D1+pnpm 22.13 필요
- 원인: 단순 지역 가격 조회에 풀스택(Next.js? + Drizzle + D1) 과잉; 유지보수자 reseller(gptpro20.com) 마케팅 채널("本项目由 TYSJY 维护。维护者同时经营 gptpro20.com 订阅代充服务") → 도구 독립성 훼손
- 현재 프로젝트 대조: 정적 SPA+Pages 유지 정당(동일 과잉 회피). 단 docs/SUBSCRIPTION-DECISION.md 워크시트·가이드 10종 콘텐츠 깊이(ban-avoidance, platform-checklist, ultra-value)는 차용 후보
- 이슈 #1 "cached prices on first visit and explain unavailable rankings" — 캐시 우선 노출+unavailable 랭킹 설명 요구 = 현재 fetch 실패 무음(03 1.3)과 동일군

## F2 x2v-co/aiplans provider-listing 스팸
- 증거: issues #541 Online Vocal Remover / #540 Face Lookup / #514 AI账号乐园 reseller / #507 Vooqi API — 전량 2026-12 하순 "Provider listing:" SEO 스팸(비 AI provider까지)
- 원인: 공개 provider 등록 open form → 스팸 폭주, 트라이앵글 리뷰 부재
- 현재 대조: 이슈 트래커 없음(GitHub repo public) — 향후 커뮤니티 제보 도입 시 F2 방지(allowlist+템플릿+TYSJY price/tax correction template 사례)

## F3 awesome-coding-plan 수기 테이블 정체
- 증거: #42 알리윤 업데이트 요청 2026-09-20 미처리 외관(open), #39 Claude Pro额度 문제 2026-08-22, #15 aliyun pro限额慎用 2026-05-06 — 제공사 정책 급변에 markdown 수기 대응 한계
- 현재 대조: parsers 정규식 의존(03e) = 동일 리스크. 완화: fetch 실패 fallback+outlier guard 있으나 **상류 자체 데이터 정체는 방어 불가**(매일 fetch해도 stale source). data_freshness.csv(R1) 도입 필요

## F4 aisubscriptioncomparison.com affiliate 편향+스테일
- 증거: calculator footer "pricing data verified as of April 2026"(12월 현재 8개월), Perspective AI $14.99 affiliate banner 전면 2곳+sidebar, "This never influences our neutral algorithm-driven ratings" 주장 병기
- 현재 대조: AdSlot placeholder ×2 + adPlaceholder i18n — affiliate 도입 시 동일 신뢰성 리스크. benchlm "Answers stay in your browser" 프라이버시 강조 대비

## F5 llmperks.com rule-of-thumb 미측정 노출
- 증거: CARE "A rule of thumb of about 4× price (llmperks); not measured" — Google 플랜 unmeasured 상태에서 경험치 배수 노출
- 현재 대조: multiplierFallback 값이 origin fallback badge로 표시되나 근거(미측정) 해명 없음; Google AI Pro multiplier community 15.49~21.36는 awesome-coding-plan 측정치(근거 있음) — 단 Ultra Max scaled 환산(ratio 15)은 marketing ratio 근거 F5 유사

## F6 Copilot credit plans 1.5-2× — "구독=저렴" 프레임 붕괴 사례
- 증거: GitHub Docs credits $0.01 list price(1,500/$10 Pro=1.5×, 20,000/$100 Max=2.0×) CARE 표
- 현재 대조: 모든 플랜 multiplier>1 전제(최소 0.5 clamp). credit plan 도입 시 multiplier<1 플랜 허용 필요(schema min 0.5 이미)

## 안티패턴 요약(Phase 4 입력)
AP1 과잉 아키텍처(F1) AP2 오픈 등록 스팸(F2) AP3 수기 데이터 정체(F3) AP4 affiliate 편향+스테일(F4) AP5 미측정 배수 노출(F5) AP6 단일 "구독 저렴" 프레임(F6) AP7 fetch 실패 무음(F1#1 공유) AP8 GitHub Pages 부적합 풀스택(F1)
