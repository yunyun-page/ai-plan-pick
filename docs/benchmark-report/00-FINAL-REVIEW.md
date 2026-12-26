# Phase 4 — 최종 종합 검토물 및 고도화 청사진 (AiPlanPick Benchmark Review)

작성: 2026-12-26 | 근거: docs/benchmark-report/01~03i 전 파일 통합
의사결정자 1회독 후 실행 지시 가능 문서.

---

## 1. Executive Summary & 자동 결정 내역

### 1.1 현재 프로젝트의 객관적 위치
AiPlanPick은 **비교 코어(계산기+테이블+데이터 fallback)는 완성도 높은 정적 SPA**이다. Signal Ledger 토큰·반응형·a11y 기본기, Zod 경계 검증+fallback 체계(previousPlans 보존·outlier guard)는 경쟁 오픈소스(R1) 대비 뒤지지 않는다. 그러나 **데이터 모델의 근거(티어 환산 marketing ratio·curated score·월간 단일 배수·캐시 0.5× 일괄 가정)가 2026-12 실측·공개 벤치마크 대비 최대 2.15배 왜곡**되어 있고, 상용 경쟁작이 모두 보유한 **"비교→결정→행동" 흐름이 없으며, UI/E2E 테스트·가상화가 0**이다.

### 1.2 가장 치명적인 격차 5가지
1. **티어 환산 공식 왜곡(최대 2.15배 과대)** — data/overrides.json tierRatioFrom marketing ratio(5×/20×/15×/12×)를 usage ratio로 해석(parsers.ts 527-528). Wokey 실측 weekly: Claude Max 5x=3.7×Pro(공식 5×), Ultra=9.6×Pro weekly·18× 5h window(공식 20×). ChatGPT Pro $200 allowance 2026-09-29 20×Plus→10×Plus 반감 미반영(overrides ratio 15). 산출 대비: Claude Ultra $19,040/mo vs 실측 $8,861/mo.
2. **윈도우·캐시 미터링 미반영** — 월간 multiplier 단일(src/lib/calculator.ts calculateMonthlyTasks). 5h/w/mo 바인딩 min-window(R1), cache-read barely counts·cache write≈uncached·output 4-7× limit weight(R4), provider별 cache discount 0.05-0.1× vs parsers 0.5× 일괄 가정(R5) 모두 누락.
3. **결정 흐름 부재** — keep/cancel 4상(benchlm), 사용량→추천 카드(aisubscriptioncomparison), 연간 결제 토글(aiplans/the-ai-corner $17 annual), 번들 혜택 체크(storage/agents), break-even 전부 없음.
4. **score provenance·effort 미반영** — scoreSource 전량 curated(overrides.json), Grok 4.7 46.4 vs AA 35.5(+10.9 과대), Fable 5.2(Ultra 최강 모델 62-64.6) 플랜 누락, effort level(max/xhigh/high) 점수·cost 분리 없음(R7).
5. **성능·테스트 공백** — 번들 381KB 단일 청크+테이블 가상화 없음(최악 100플랜×50모델), fetch 실패 무음 catch(App.tsx 162행), UI 컴포넌트 테스트 0·E2E 0(01 4.5), CSP 미설정.

### 1.3 가장 강력한 벤치마크 톱3
1. **R1 peterwwillis/calculate-ai-cost** — 아키텍처(ADR·fact-once id 참조·make 단일 진입)·운영(data_gaps/freshness/break-even/worst-case) 최강.
2. **R4 Wokey coding-plan-comparison** — 실측 데이터 모델(배수·윈도우·미터링·분산)·측정 방법론 공개.
3. **R3 suzhe.ai ecosystem** — API 과금 미시구조(cache breakeven 21.74%·cliff·Batch·geo)·데이터 인용(DOI/MCP)·디자인 원칙(unavailable-hide).

### 1.4 자동 결정 내역(사용자 확인 없이 Best Default 선택)
| 결정 항목 | 선택 | 근거 |
| --- | --- | --- |
| 비교 대상 8개 R1~R8 선정 | R1/R2/R3/R4/R5/R6/R7/R8(통합 F1-F6) | 동일 문제 해결+1차 자료 충분+라이선스 확인(02 5.2) |
| 제외 목록 | aipricing.guru·whizi.io·unitcostai·aicosttools·usagepricing·Muxuan2001·ariekaravaev2·the-ai-corner(부분참조) | 단순 정가표/마케팅 ROI/유료 paywall 메커니즘 미공개(02 5.3) |
| 심층 파일 분할 | 03a~03i 9개+인덱스 | 토큰 한계·무제한 깊이 보장 규칙(임무 2-3) |
| 보고서 언어 | 한국어 | 프로젝트 AGENTS.md 규칙 |
| Track 분류 | A 즉시(UI/ops low-risk) / B 고도화·차별화 / C 구조적 | 임무 Phase 4 4항 기준 |
| 라이선스 차용 | MIT/Apache-2.0 NOTICE 준수/CC BY 4.0 attribution 유지 | 03e 4·03c 5 확인 |
| 광고 슬롯 처리 | Track A hide(수익화 미결정) | suzhe-ui unavailable-hide 원칙·F4 affiliate 리스크 회피 |

---

## 2. 종합 비교 매트릭스

### 2.1 서비스·저장소 vs 현재 프로젝트(현재 프로젝트 첫 고정)

| 구분 | 현재 프로젝트 | R1 peterwwillis | R2 aiplans.dev | R3 suzhe.ai | R4 Wokey | R5 awesome-coding-plan(상류) | R6 benchlm.ai | R6 aisubscriptioncomparison | R7 CARE/AA | R8 TYSJY |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **기능** | 비교 테이블+계산기 core | picker+14종 CSV 리포트 | 채널/지역/쿠폰/ELO/연간 | cache math·cliff·MCP·plan finder | 실측 랭킹+PAYG share | 3윈도우 배수표·tokenizer표 | keep/cancel 4상·번들 체크 | 60s 추천 카드 | frontier score·effort curves | 지역 가격 조회 D1 |
| **UX/디자인** | 토큰 시스템·반응형 양호·placeholder 광고 | 폼→실시간 재랭킹·limitations 8 | shadcn·multi-currency·coupon vote | registers·unavailable-hide·device-tier | median half range·same-price pairing | markdown표 원본(수기) | 출처 체크일 전량·browser-local | affiliate 배너 전면(편향) | 차트·CSV 공개 | App Store实拍 안내 |
| **아키텍처** | SPA 단일 트리·props drilling·정적 Pages | make+Python+catalog.py·ADR·id 참조 | Next.js+Drizzle+scrapers 분리·NO FALLBACK | Pages 정적+DOI+MCP/SDK | 측정 파이프라인 문서화 | markdown 수기 테이블 | 정적 도구 페이지 | CMS형 사이트 | 연구 블로그+CSV | Workers+D1 풀스택(과잉) |
| **성능 전략** | 번들 381KB·가상화 없음·fetch 8s 1회 | wizard file:// 경량·make 생성 data.js | SSR/ISR·DB pool 10 | CDN·15-min telemetry | 매주 재측정 cron | 매일 fetch 대상 | 브라우저 로컬 처리 | CDN 정적 | n/a(연구) | D1 캐시+30min 갱신 cooling |
| **라이선스/가격** | MIT 코드(명시)/CC BY 4.0 상류 | MIT | MIT(DB 비번 주의) | CC BY 4.0 데이터/Apache-2.0 UI(NOTICE) | 미확인(CSV 공개) | CC BY 4.0 | 무료 도구 | affiliate 수익(편향) | 무료 공개 CSV | MIT+reseller 혼합 |
| **핵심 강점** | fallback 체계·Zod 경계·a11y | 무결성·결정 리포트·한계 공개 | 채널 커버리지·audit 도구 | 캐시 수학 공개·데이터 인용 | 실측 신뢰·방법론 공개 | 3.0k★ 커뮤니티 데이터 | 결정 품질·출처 엄격 | 추천 속도 | 정규화 방법론 | 지역 실가격 |
| **핵심 약점** | marketing ratio 왜곡·결정 흐름 없음·테스트 0 | stars 1 외면·CSV 의존 | 스팸 이슈·구버전 README | reseller 광고 혼재·stars 0 | 자사 PAYG upsell·Claude only part | 수기 정체·이슈 미처리 | 단일 벤더 도구 범위 | 8개월 스테일·affiliate | 측정 시점 한정 | Pages 부적합·기능 한계 공개 |

### 2.2 1:1 격차 요약(현재 대비) — 상세는 03a~03i
기능 R1≫현재(윈도우·break-even·gaps·freshness 14종) / UX R3-R6>현재(결정흐름·unavailable-hide) / 아키텍처 R1>현재(id 참조·ADR) / 성능 A1>현재(가상화) / 안정성 현재>R2 NO FALLBACK(선별) / 피드백 R5 issues 직접.

---

## 3. 차용할 베스트 프랙티스 vs 절대 피해야 할 안티패턴

### 3.1 차용 BP(영역별 핵심 설계 원칙)
- **데이터**: fact-once id 참조·ADR 기록·make 단일 진입·참조 무결성 테스트(R1) / 측정 방법론 공개+median per account+hand-check gate(R4) / cache-first+cooling+rate-limit protection(A3/TYSJY) / unmeasured=unrank 원칙(R7)
- **과금 모델**: min-window binding(R1) / cache read free·write≈uncached·output 4-7× weight(R4) / provider별 cache discount 실제비율·reasoning 분할(R5/R7/AA) / effort level 분리(R7)
- **UX**: unavailable-hide·timing hint·device-tier(R3 suzhe-ui) / 결정 4상+출처 체크일 전량(R6 benchlm) / median half range 표기(R4) / 광고 독립성 공개(F4 회피)
- **운영**: 연간 결제 토글(R2) / DOI+llms.txt+MCP 노출(R3) / E2E+UI 테스트(01 4.5 공백) / CSP 헤더 추가(01 4.5)

### 3.2 절대 피해야 할 안티패턴(AP1~AP8, 03h)
AP1 과잉 아키텍처(F1 Workers+D1) AP2 오픈 provider 등록 스팸(F2) AP3 수기 데이터 정체 무방비(F3) AP4 affiliate 편향+스테일 병기(F4) AP5 미측정 배수 노출(F5) AP6 단일 구독-저렴 프레임(F6 Copilot 1.5-2×) AP7 fetch 실패 무음(F1#1) AP8 GitHub Pages 부적합 풀스택(F1) + NO FALLBACK 원칙(R2)은 데이터 무결성 vs 가용성 tradeoff로 현재 fallback 유지(선별 차용 금지)

---

## 4. 고도화 청사진 To-Be Upgrade Plan

### Track A — 즉시 투입·고임팩트(기존 구조 유지)

**A1. 광고 슬롯 unavailable-hide**
- 출처: R3 suzhe-ui "Hide what is unavailable"(03c 축2)
- 문제: src/components/AdSlot.tsx placeholder 2개 상시 렌더(src/App.tsx 269·282행), adPlaceholder i18n
- 방안: 수익화 결정 전 슬롯 영역 제거 또는 collapsed 상태(aria-hidden)로 유지
- 기대: 인지 부하·화면 밀도 개선
- 리스크/Breaking: 없음(placeholder 제거=기능 무영향)

**A2. fetch 실패 상태 피드백**
- 출처: R6 benchlm missing/failed 상태 노출·TYSJY "显示缺失或失败状态"(03f·03i A3)
- 문제: src/App.tsx 160-162 catch(()=>{}) 무음; 8s 타임아웃 후에도 UI 정상인 척
- 방안: fetchError state+aria-live region banner, health badge 연동(InfoSections healthOk 이미 존재)
- 기대: 이탈 방지·신뢰
- 리스크/Breaking: 없음(렌더 추가)

**A3. URL 뒤로가기·popstate 복원**
- 출처: 현재 replaceState 단방향(01 3.5 마찰)
- 문제: src/App.tsx 179-194 replaceState; 브라우저 백버튼 복원 안 됨
- 방안: pushState+popstate listener initialState 재읽기(readUrlState 재사용)
- 기대: 탐색 UX
- 리스크/Breaking: 중간(URL 부작용 테스트 필요)

**A4. SOTA 모드 컷라인 UI 정리·파라미터 잔류**
- 출처: 자체 마찰(01 3.5)
- 문제: ControlBar 154-185 mode==='balanced' 조건부 렌더, cutlineRatio state 유지
- 방안: 모드 전환 시 cutline readout hidden 처리·URL cutline 파라미터 모드 무관 유지(공유 호환)
- 기대: 상태 일관성
- 리스크/Breaking: 낮음(공유 URL cutline 무시 로직 추가)

**A5. providerColor #111827 하드코딩 제거**
- 출처: 자체(01 1.3-3)
- 문제: src/components/ComparisonTable.tsx 92-95 xAI 특수 분기
- 방안: CSS var(--provider-xai) 매핑 또는 light-dark() 통일
- 기대: 유지보수
- 리스크/Breaking: 낮음(색상 동일 유지 시)

**A6. 모바일 중복 라벨·aria 정리**
- 출처: 자체(01 3.4) bar-cell-label aria-hidden true+텍스트 혼재(183행)
- 방안: aria-hidden 제거·sr-only 통일
- 기대: a11y 정확
- 리스크: 없음

### Track B — 핵심 기능·UX 고도화 및 차별화(경쟁작 약점 공략)

**B1. keep/cancel/test-first 결정 흐름(4상)**
- 출처: R6 benchlm.ai 4상 판정(03f 2)
- 문제: 현재 비교 후 행동 유도 없음(src/App.tsx 종료)
- 방안: DecisionPanel 컴포넌트(플랜 선택→benefit 체크→4상 출력), benchlm 체크 항목 번들(storage·agents·schedules·saved work) 국한
- 기대: 차별화 핵심(경쟁 R1/R2 없음)
- 리스크/Breaking: 중간(신규 컴포넌트·데이터 benefit 필드 추가)

**B2. 사용량→추천 카드 흐름**
- 출처: R6 aisubscriptioncomparison messages/day+use case+budget(03f 1) — 단 affiliate 편향 제외
- 방안: QuickFinder 패널(예산 슬라이더+용도)→기존 rows 재랭킹 재사용, annual discount 옵션
- 기대: 초보 유입
- 리스크/Breaking: 낮음(기존 계산기 재사용)

**B3. 연간 결제·프로모션 비교 토글**
- 출처: R2 aiplans monthly/annual toggle(03b 2)·the-ai-corner Claude Pro annual $17(01)
- 문제: overrides.json priceUsd 월 정가 단일
- 방안: annualPriceUsd·promoUntil 필드 추가(overrides)+UI 토글·정가 표기 유지
- 기대: 실구매 의사결정 정확
- 리스크/Breaking: **중상(schema PlansLatestSchema 추가=데이터 호환, snapshot 재생성 필요)**

**B4. break-even 뷰(구독 vs API 정가)**
- 출처: R1 subscription_vs_api_break_even.csv(03a 1)·R3 estimator saves ~57%(03c)
- 문제: 없음
- 방안: 사용량 슬라이더(월 토큰)→선택 플랜 vs 동일모델 API 정가 비교 패널(calculateTaskCost 재사용)
- 기대: R4 PAYG share 유사 차별화
- 리스크/Breaking: 낮음(계산 재사용)

**B5. worst-case cache 시나리오 토글**
- 출처: R1 worst_case 50% cache(03a)·R4 conservative split
- 방안: cacheHitRate 슬라이더 0-95% 존재 → worst-case 50% 고정 뷰 badge 추가
- 기대: 보수적 의사결정
- 리스크: 낮음

**B6. 광고 독립성·스테일 방지 정책 문서화**
- 출처: F4 aisubscriptioncomparison 8개월 스테일+affiliate(03h)
- 방안: pricing verified date footer 노출(현재 updatedAt 있음)·affiliate 도입 시 독립성 공개 페이지
- 기대: 신뢰 유지
- 리스크: 없음(정책)

### Track C — 구조적 리팩토링·성능 스케일링

**C1. 테이블 가상화**
- 출처: A1 TanStack Virtual(03i A1)·최악 100플랜×50모델×파레토 패널
- 문제: src/components/ComparisonTable.tsx 전량 DOM
- 방안: row virtualizer count/estimate/overscan 도입(고정 높이 estimate 유지)
- 기대: 모바일 저사양 프레임 안정
- 리스크/Breaking: 중(테이블 구조 유지 시 낮음, sticky header 처리 필요)

**C2. 번들 분할·초기 로딩**
- 출처: 01 4.1 381KB 단일 청크·폰트 CDN 2종
- 방안: React.lazy(InfoSections/FAQ) + Suspense skeleton(로딩 피드백 겸)·lucide 트리쉐이킹 점검·폰트 swap
- 기대: LCP/TTI
- 리스크/Breaking: 중(라우트 없어 chunk 분할 단순)

**C3. 계산기 도메인 분리**
- 출처: R1 catalog.py 단일 진입 원칙(03a 3)·01 2.6 결합도
- 문제: src/lib/calculator.ts 306행 computeComparisonRows 선발·정렬·정규화·랭킹 혼재(best-tier dedupe 215-240 포함)
- 방안: selectBestModel/filterPareto 유지 + ranking/normalize 모듈 분리·ViewTab 규칙 tiers.ts 이동
- 기대: 테스트 용이·규칙 단일화
- 리스크/Breaking: 중(내보내기 타입 유지 시 호환)

**C4. 상류 파서 재작성+3윈도우 수집**
- 출처: R5 awesome 3윈도우 데이터 폐기(03e 1)·F3 정체 리스크·R4 윈도우 바인딩
- 문제: scripts/lib/parsers.ts 정규식 의존·mo 컬럼만·갱신일 nowIso 일괄(445행)
- 방안: 블록별 테이블 스키마 파서(5h/w/mo 컬럼 매핑)·updated 노트 파싱·IDE 플랜 블록 분리 수집·data_freshness.csv(gaps 포함) 산출
- 기대: R1급 운영 데이터
- 리스크/Breaking: **상(출력 JSON 구조 변경=PlansLatestSchema 확장, snapshot 호환 필요)**

**C5. 캐시 discount 실비율·reasoning 반영**
- 출처: R5 litellm cache_read 우선+0.5× 가정 오류(parsers 105-107)·AA segmentation(03g 5)
- 방안: cachedInputPer1M 우선 유지, estimated fallback 0.1× 재검토(provider별 테이블)·reasoningPer1M 필드 추가( litellm 별도 키 확인 후)
- 리스크/Breaking: 상(가정 변경=수치 전반 이동, 공식 문서 갱신 필수)

**C6. score provenance AA v5.1.1 파이프**
- 출처: R7 Grok 46.4 vs AA 35.5(+10.9)·effort 분리(03g 1)
- 방안: fetch AA index JSON(per-effort) → overrides score 대체/보완 + effortSelector UI·Fable 5.2 플랜 추가
- 리스크/Breaking: 상(score 재계산=순위 변동)

**C7. 티어 환산 실측 보정**
- 출처: R4 Wokey 3.7×/9.6× weekly·18× 5h(03d)·OpenAI Pro halve 09-29
- 문제: data/overrides.json tierRatioFrom marketing ratios
- 방안: tierRatioFrom ratio→실측 weekly multiplier table(provider별) 교체+5h/window별 배수 필드 추가·정가 비례 제거
- 리스크/Breaking: **상(핵심 수치 전면 재계산=README·FAQ·Methodology 동반 갱신)**

**C8. 데이터 노출 확장(DOI·llms.txt·MCP-readonly)**
- 출처: R3 .zenodo.json·llms.txt·zero-auth MCP(03c 3)
- 방안: plans-latest.json DOI 등록·llms.txt 추가·read-only MCP companion(별도 repo)
- 기대: 데이터 인용·에이전트 유입
- 리스크: 중(인프라)

**C9. 테스트·보안 보강**
- 출처: 01 4.5 UI/E2E 0·CSP 없음
- 방안: 컴포넌트 테스트(Vitest+jsdom)·URL round-trip 테스트·ErrorBoundary/DataFallback 테스트·E2E(도구 미확정) · CSP 헤더 _headers 추가
- 리스크: 낮음(테스트 only)·CSP 배포 영향 중간

---

## 5. 검증된 1차 출처 목록(전체 URL)

직접 확인(webfetch/README/issues) 목록:
- https://github.com/peterwwillis/calculate-ai-cost (README 전체·wizard·reports·ADR 0001)
- https://peterwwillis.github.io/calculate-ai-cost/ (검색 스니펫·README 내 site)
- https://github.com/x2v-co/aiplans (README 전체·issues 4)
- https://aiplans.dev (README 내 링크·기능 목록)
- https://github.com/suzhe-ai/ai-pricing-index (README 전체)
- https://suzhe-ai.github.io/ai-pricing-index/ (README 내 portal·매트릭스 스니펫)
- https://github.com/suzhe-ai/suzhe-ui (README 전체·rejected.md 링크)
- https://suzhe.ai/ai-compare · https://suzhe.ai/en/ai-compare (README ecosystem 링크)
- https://wokey.ai/coding-plan-comparison (전체 테이블·방법론·FAQ)
- https://wokey.ai/claude-usage-limits (전체)
- https://github.com/mahonzhan/awesome-coding-plan (README 전체·issues 12 목록)
- https://github.com/TYSJY/ai-subscription-prices (README 전체·issues)
- https://careinstitute.ai/blog/ai-subscription-value-per-dollar/ (전체·CSV 링크)
- https://artificialanalysis.ai/models (Intelligence Index v5.1.1·FAQ·segmentation)
- https://benchlm.ai/tools/ai-subscription-check (전체·출처 50+)
- https://aisubscriptioncomparison.com/tools/calculator/ (전체)
- https://www.the-ai-corner.com/p/which-ai-plan-to-pay-for-2026-calculator (본문 1차·paywall)
- https://tanstack.com/table/latest/docs/framework/react/guide/virtualization (가이드)
- https://docs.github.com/en/actions/concepts/workflows-and-actions/concurrency (concurrency)
- https://github.com/BerriAI/litellm · https://github.com/pydantic/genai-prices (README 링크·parsers 소비 코드 대조)
- SemiAnalysis via explainx: https://www.explainx.ai/blog/semianalysis-claude-vs-chatgpt-subscription-api-value-limit-testing-2026 (careinstitute 인용·직접 미방문 → 간접)
- https://newsletter.semianalysis.com/p/anthropic-subscriptions-offer-5x (Wokey 인용·직접 미방문 → 간접)
- 미확인: HN/Reddit 직접 스레드(R1/R3 피드백), Poe/OpenRouter 구독 페이지(제외), litellm reasoning/off-peak 필드, Wokey 데이터 라이선스, Playwright 등 E2E 도구
