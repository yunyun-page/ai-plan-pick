# Phase 4 — 최종 종합 검토물 및 고도화 청사진 (AiPlanPick Benchmark Review)

작성: 2026-12-26 | 근거: docs/benchmark-report/01~03i 전 파일 통합
의사결정자 1회독 후 실행 지시 가능 문서.
개정: 2026-12-26 (Self-Audit 반영 — 감사 3·4번 정정, 보고서 외 소스코드 미변경)

---

## 1. Executive Summary & 자동 결정 내역

### 1.1 현재 프로젝트의 객관적 위치
AiPlanPick은 **비교 코어(계산기+테이블+데이터 fallback)는 완성도 높은 정적 SPA**이다. Signal Ledger 토큰·반응형·a11y 기본기, Zod 경계 검증+fallback 체계(previousPlans 보존·outlier guard)는 경쟁 오픈소스(R1) 대비 뒤지지 않는다. 그러나 **데이터 모델의 근거(티어 환산 marketing ratio·curated score·월간 단일 배수)가 2026-12 실측·공개 벤치마크 대비 최대 2.15배 괴리(전제 불일치 단서 병기, 1.2 #1)**되어 있고, 상용 경쟁작이 모두 보유한 **"비교→결정→행동" 흐름이 없으며, UI/E2E 테스트·가상화가 0**이다. 캐시 단가 추정 fallback(0.5×)은 코드상 잠재 리스크이나 현재 배포 데이터에서는 미발동이다(1.2 #2).

### 1.2 가장 치명적인 격차 5가지
1. **티어 환산 공식 괴리(최대 2.15배)** — data/overrides.json tierRatioFrom marketing ratio(5×/20×/15×/12×)를 usage ratio로 해석(parsers.ts 527-528). Wokey 실측 weekly: Claude Max 5x=3.7×Pro(공식 5×), Ultra=9.6×Pro weekly·18× 5h window(공식 20×). ChatGPT Pro $200 allowance 2026-09-29 20×Plus→10×Plus 반감 미반영(overrides ratio 15). **핵심 원인은 marketing ratio(20×) vs 실측 weekly 배율(9.6× Pro) 괴리로 한정한다.** 산출 `$19,040/mo` vs Wokey 실측 `$8,861/mo`(2.15×)는 **apples-to-apples 비교가 아님**: Wokey는 92% cache-read 고정 트래픽 분할·주간 바인딩·Ultra model mix(Fable 5.2 12% of value) 기준이고, 현재 프로젝트는 월간 단일 배수·Opus 5.5 단일·awesome-coding-plan Pro 기준(24.6억 tokens/mo)이다. 두 지표 모두 공식 API 정가 달러 기준이며 Pro 기준선($952 vs $925)은 근접하나, 전제 차이로 인해 2.15×는 방향성·크기 진단이지 정밀 오차율이 아니다.
2. **윈도우·캐시 미터링 미반영** — 월간 multiplier 단일(src/lib/calculator.ts calculateMonthlyTasks). 5h/w/mo 바인딩 min-window(R1), cache-read barely counts·cache write≈uncached·output 4-7× limit weight(R4) 누락. **캐시 단가 0.5× 추정은 `scripts/lib/parsers.ts` 101-107행의 결측 시 잠재 fallback일 뿐, 현재 배포 데이터(`public/data/plans-latest.json` 26/26 모델 전부 `priceOrigin: "litellm"`)에서는 미발동이며 현재 수치 이동은 0이다.** 실제 프로바이더 캐시 비율 범위는 `0.05~0.25×`(Anthropic/OpenAI/Google 0.050×, xAI `grok-4.7` 0.250×)이며, 현재 데이터와 모순 없음.
3. **결정 흐름 부재** — keep/cancel 4상(benchlm), 사용량→추천 카드(aisubscriptioncomparison), 연간 결제 토글(aiplans/the-ai-corner $17 annual), 번들 혜택 체크(storage/agents), break-even 전부 없음.
4. **score provenance·effort 미반영** — scoreSource 전량 `curated`(출처·버전·수집일 미명시, `data/overrides.json`), Grok 4.7 `46.4` vs CARE Institute가 2026-11-19에 인용한 `AA Intelligence Index v5.0.1` `35.5`(수치차 10.9이나 **버전·시점 불일치로 '과대' 확정 불가**, 현재 `v5.1.1` 기준 재측정 필요), Fable 5.2(Ultra 최강 모델 62-64.6) 플랜 누락, effort level(max/xhigh/high) 점수·cost 분리 없음(R7).
5. **성능·테스트 공백** — 번들 381KB 단일 청크+테이블 가상화 없음(최악 100플랜×50모델), fetch 실패 무음 catch(App.tsx 162행), UI 컴포넌트 테스트 0·E2E 0(01 4.5), CSP 미설정.

### 1.3 가장 강력한 벤치마크 톱3
1. **R1 peterwwillis/calculate-ai-cost** — 아키텍처(ADR·fact-once id 참조·make 단일 진입)·운영(data_gaps/freshness/break-even/worst-case) 최강.
2. **R4 Wokey coding-plan-comparison** — 실측 데이터 모델(배수·윈도우·미터링·분산)·측정 방법론 공개.
3. **R3 suzhe.ai ecosystem** — API 과금 미시구조(cache breakeven 21.74% = `(1.25+0.10N)/(N+1)=1` 유도·cliff·Batch·geo)·디자인 원칙(unavailable-hide). ※ DOI/MCP/llms.txt는 R3 생태계 특징이나 본 프로젝트에는 과잉 설계로 제외(4 C8).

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
- **운영**: 연간 결제 토글(R2) / E2E+UI 테스트(01 4.5 공백) / CSP 헤더 추가(01 4.5) / ※ DOI+llms.txt+MCP 노출(R3)은 본 프로젝트 목적 대비 과잉 설계로 **제외 권고(4 C8)**

### 3.2 절대 피해야 할 안티패턴(AP1~AP8, 03h)
AP1 과잉 아키텍처(F1 Workers+D1) AP2 오픈 provider 등록 스팸(F2) AP3 수기 데이터 정체 무방비(F3) AP4 affiliate 편향+스테일 병기(F4) AP5 미측정 배수 노출(F5) AP6 단일 구독-저렴 프레임(F6 Copilot 1.5-2×) AP7 fetch 실패 무음(F1#1) AP8 GitHub Pages 부적합 풀스택(F1) + NO FALLBACK 원칙(R2)은 데이터 무결성 vs 가용성 tradeoff로 현재 fallback 유지(선별 차용 금지)

---

## 4. 고도화 청사진 To-Be Upgrade Plan

> **추적성 주석:** A4·B5·C2·C3·C9는 하위 `03a~03i`의 개별 근거 조각을 종합해 상위 문서(`01` baseline + 감사 결과)에서 도출한 항목이다. 최종 실행 순서는 **4.1 권장 실행 순서**를 따른다.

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

**A6. 모바일 시각 라벨 정리**
- 출처: 자체(01 3.4) `src/components/ComparisonTable.tsx` 182행 `bar-cell-label`은 `aria-hidden="true"`이므로 **스크린리더 중복 라벨은 아님**. 모바일 `@container`에서만 `display:block`으로 노출되는 시각 라벨이며 `progressbar`의 `aria-label`과 병존
- 방안: 시각 라벨 의도를 유지한 채 `aria-hidden="true"` 표기·CSS 주석만 명확화(스크린리더 중복 수정 불필요)
- 기대: 코드 의도 가독성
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
- 리스크/Breaking: **낮음(Zod optional 필드로 `annualPriceUsd`·`promoUntil` 추가 시 기존 JSON·snapshot 후방 호환, Breaking 아님; UI 토글·생성 로직 변경만 필요)**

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
- 리스크/Breaking: **중(5h/w/mo 필드를 Zod optional로 추가하면 기존 JSON·snapshot 후방 호환, Breaking 아님; 필수 필드로 승격 시에만 Breaking)**

**C5. 캐시 discount 실비율·reasoning 반영 (구현 완료 — 2026-12-26)**
- 출처: R5 litellm cache_read 우선+결측 시 잠재 fallback `inputPer1M*0.5`(parsers 101-107)·AA segmentation(03g 5)
- 현재 상태: **코드상 잠재 fallback이며, 현재 배포 데이터(`public/data/plans-latest.json` 26/26 모델)에서는 미발동(현재 수치 이동 0)**. 실제 캐시 비율은 `0.050×` 24개 + `0.250×`(xAI) 2개 = `0.05~0.25×`
- 구현: `estimateCacheRatio()`로 provider별 추정(claude/gpt/gemini 0.05, grok 0.25, default 0.1), `reasoningPer1M` optional 필드·스키마·파서 반영(현재 데이터 reasoningPer1M 없음 → 수치 이동 0)
- 리스크/Breaking: 낮음(Zod optional 후방 호환)

**C6. score provenance AA v5.1.1 파이프 (파이프 구현 완료·opt-in 비활성)**
- 출처: R7 Grok 4.7 `46.4`(`curated`, 출처·버전·수집일 미명시) vs CARE 2026-11-19 인용 `AA v5.0.1` `35.5`(버전·시점 상이로 '과대' 확정 불가)·effort 분리(03g 1)
- 구현: `scripts/lib/aa-index.ts`(`parseAaIndexJson`/`mergeAaScores`) + `scripts/fetch-data.ts` `AA_INDEX_URL` opt-in(미설정 시 미동작) + `.github/workflows/update-data.yml` `env: AA_INDEX_URL: ${{ vars.AA_INDEX_URL }}` 전달. 점수 provenance(`scoreSource`/`scoreVersion`/`scoreVerifiedAt`) 스키마·파이프 반영
- 남은 선행 조건: **AA v5.1.1 기준 동일 지표 재측정 후 GitHub Variable `AA_INDEX_URL` 등록** 시 활성화, effortSelector UI·Fable 5.2 플랜은 미구현
- 리스크/Breaking: 상(활성화 시 score 재계산=순위 변동)

**C7. 티어 환산 실측 보정**
- 출처: R4 Wokey 3.7×/9.6× weekly·18× 5h(03d)·OpenAI Pro halve 09-29
- 문제: data/overrides.json tierRatioFrom marketing ratios
- 방안: tierRatioFrom ratio→실측 weekly multiplier table(provider별) 교체+5h/window별 배수 필드 추가·정가 비례 제거
- 리스크/Breaking: **상(핵심 수치 전면 재계산=README·FAQ·Methodology 동반 갱신)**

**C8. 데이터 노출 확장(DOI·llms.txt·MCP-readonly) — 과잉 설계(제외 권고)**
- 출처: R3 .zenodo.json·llms.txt·zero-auth MCP(03c 3)
- 제외 사유: R3는 reseller·MCP·USDT API를 결합한 상업 생태계(stars 0)이며, 본 프로젝트는 정적 $20/$100/$200 비교표가 목적. DOI 등록·별도 MCP companion repo·llms.txt는 운영·인프라 비용 대비 현재 사용자 가치 미검증(AP1 과잉 아키텍처와 동일군)
- 결정: **제외 권고(보류도 불필요, 재평가 조건 없음)**

**C9. 테스트·보안 보강**
- 출처: 01 4.5 UI/E2E 0·CSP 없음
- 방안: 컴포넌트 테스트(Vitest+jsdom)·URL round-trip 테스트·ErrorBoundary/DataFallback 테스트·E2E(도구 미확정) · CSP 헤더 _headers 추가
- 리스크: 낮음(테스트 only)·CSP 배포 영향 중간

### 4.1 권장 실행 순서 (Self-Audit 재조정 반영)

| 순위 | 항목 | 근거 |
| --- | --- | --- |
| **1순위(즉시 착수)** | **A1** AdSlot unavailable-hide, **A2** `src/App.tsx` 무음 catch 피드백, **C9** 단위/UI 테스트 + CSP, **C7** 티어 환산 실측 보정(전제 정렬 선행 후) | A1/A2/C9는 확인된 저위험 결함·공백, C7은 유일하게 검증된 최대 수치 괴리의 직접 해법(단 Wokey 92% cache-read·주간 바인딩·modelmix 전제 정렬 먼저) |
| **보류** | B1, B3, B4, C1~C6, A3~A6, B2, B5 | 데이터 신뢰(C7)·버전 검증(C6) 또는 확장 시점 대기, 현재 규모 대비 체감 이득 미확인 |
| **제외 권고** | **C8** DOI·llms.txt·MCP | 현재 정적 비교 도구 목적 대비 과잉 설계(AP1 동일군) |

### 4.2 구현 현황 (2026-12-26 기준, 커밋 반영)

| 항목 | 상태 | 구현 위치 |
| --- | --- | --- |
| A1~A6 | 구현 완료 | `AdSlot.tsx` hidden 마커, `App.tsx` fetchError 배너·pushState/popstate, `ControlBar.tsx` SOTA 안내, `ComparisonTable.tsx` provider-dot CSS 토큰·시각 라벨 주석 |
| B1~B6 | 구현 완료 | `DecisionTools.tsx`(QuickFinder/KeepCancel/BreakEven), `ControlBar.tsx` 연간 결제·50% 캐시, `calculator.ts` `effectivePriceUsd`, README 독립성 정책 |
| C1 | 구현 완료(대용량 파레토 리스트) | `ComparisonTable.tsx` `ParetoModelList` `@tanstack/react-virtual`(>12 모델 시) |
| C2 | 구현 완료 | `App.tsx` lazy `InfoSections`/`DecisionTools` + Suspense |
| C3 | 구현 완료 | `src/lib/ranking.ts` 분리 |
| C4 | 구현 완료 + 후속 정교화 | `parsers.ts` 3윈도우·상류 갱신일·IDE 파서, `scripts/lib/reports.ts` freshness_basis·stale_multiplier 갭(>30일) |
| C5 | 구현 완료 | `parsers.ts` `estimateCacheRatio`, `reasoningPer1M` optional |
| C6 | 파이프 구현·opt-in 비활성 | `aa-index.ts`, `fetch-data.ts` `AA_INDEX_URL`, `update-data.yml` vars 전달. v5.1.1 검증·Variable 등록 대기 |
| C7 | 구현 완료 | `data/overrides.json` `measuredBasis`·`measuredMonthlyMultiplier`, `parsers.ts` 실측 보정(정가 비례 제거) |
| C8 | 미구현(제외 권고) | — |
| C9 | 구현 완료 + CI 게이트 | UI/App/파이프라인 테스트 26건, CSP `_headers`, `.github/workflows/ci.yml`(push/PR tag test+build) |
| 후속(2026-12-26 2차) | 구현 완료 | `.github/workflows/ci.yml`, `scripts/lib/reports.ts`, `update-data.yml` `AA_INDEX_URL` env, 문서 최신화 |

---

## 5. 출처 목록 (1차 직접 검증 / 간접 참조 분리)

### 5.1 직접 검증된 1차 출처 (webfetch로 원문 확인)

| 출처 | 확인 범위 |
| --- | --- |
| https://github.com/peterwwillis/calculate-ai-cost | README 전체·wizard·reports·ADR 0001·stars/commits |
| https://github.com/x2v-co/aiplans | README 전체·issues 4·stars/commits |
| https://github.com/suzhe-ai/ai-pricing-index | README 전체(1.25×/0.10× 근거 포함)·stars/commits |
| https://github.com/suzhe-ai/suzhe-ui | README 전체·rejected.md 링크·stars |
| https://wokey.ai/coding-plan-comparison | 전체 테이블·방법론·FAQ·limit changes |
| https://wokey.ai/claude-usage-limits | 전체(주간 값·캐시 분할·R² 0.965) |
| https://github.com/mahonzhan/awesome-coding-plan | README 전체(3윈도우 표·tokenizer 표)·issues 12 목록 |
| https://github.com/TYSJY/ai-subscription-prices | README 전체·issues |
| https://careinstitute.ai/blog/ai-subscription-value-per-dollar/ | 전체·frontier value score·effort curves·CSV 링크 |
| https://artificialanalysis.ai/models | Intelligence Index v5.1.1(9 evals)·FAQ·segmentation |
| https://benchlm.ai/tools/ai-subscription-check | 전체·출처 43 links |
| https://aisubscriptioncomparison.com/tools/calculator/ | 전체(affiliate·April 2026 스테일 확인) |
| https://www.the-ai-corner.com/p/which-ai-plan-to-pay-for-2026-calculator | 공개 본문 1차(계산기 본체는 paywall) |
| https://tanstack.com/table/latest/docs/framework/react/guide/virtualization | Virtualization Guide |
| https://docs.github.com/en/actions/concepts/workflows-and-actions/concurrency | concurrency 문서 |
| **로컬 코드베이스 1차 검증** | `src/App.tsx`, `src/lib/calculator.ts`, `src/lib/types.ts`, `src/lib/tiers.ts`, `src/components/ComparisonTable.tsx`, `src/components/AdSlot.tsx`, `scripts/fetch-data.ts`, `scripts/lib/parsers.ts`, `data/overrides.json`, `data/task-presets.json`, `public/data/plans-latest.json`, `public/_headers`, `.github/workflows/update-data.yml`, `vitest.config.ts`, `package.json`, `dist/assets/index-dA4rvq_8.js` |

### 5.2 간접 인용·미방문 참조 링크 (1차 검증 아님)

| 링크 | 확인 경로 | 비고 |
| --- | --- | --- |
| https://peterwwillis.github.io/calculate-ai-cost/ | 검색 스니펫 + R1 README 링크 | 직접 fetch 미실시 |
| https://aiplans.dev | R2 README 링크·기능 목록 | 직접 fetch 미실시 |
| https://suzhe-ai.github.io/ai-pricing-index/ | 검색 스니펫 + R3 README 링크 | 직접 fetch 미실시 |
| https://suzhe.ai/ai-compare · https://suzhe.ai/en/ai-compare | R3 README ecosystem 링크 | 직접 fetch 미실시 |
| https://github.com/BerriAI/litellm · https://github.com/pydantic/genai-prices | 현재 프로젝트 README 링크 + `scripts/lib/parsers.ts` 소비 코드 대조 | 상류 저장소 자체 미방문 |
| https://www.explainx.ai/blog/semianalysis-claude-vs-chatgpt-subscription-api-value-limit-testing-2026 | CARE Institute 인용 | 직접 미방문(간접) |
| https://newsletter.semianalysis.com/p/anthropic-subscriptions-offer-5x | Wokey·CARE 인용 | 직접 미방문(간접) |

**미확인 항목:** HN/Reddit 직접 스레드(R1/R3 피드백), Poe/OpenRouter 구독 페이지(제외), litellm reasoning/off-peak 필드, Wokey 데이터 라이선스, Playwright 등 E2E 도구.
