# Phase 2 — 유사 서비스·오픈소스 저장소 전수 발굴 및 선정

조사일: 2026-12-26 | 기준: Phase 1 Baseline(01-as-is-baseline.md)의 제품 본질 = **"AI 구독 플랜을 실측/오픈 데이터로 정규화 비교하는 정적 웹 도구"**

---

## 0. 발굴 기준 (Phase 1 본질 문제에서 도출)

1. 도메인 동일: AI 구독 플랜 비교/가치 환산/결정 지원
2. 아키텍처 동일: 정적 사이트 + 데일리 데이터 갱신(스크래퍼/마크다운 파서/JSON)
3. UX 레퍼런스: 비교 테이블·슬라이더·의사결정 흐름·데이터 건강 피드백
4. 성능: 대량 테이블 가상화·번들·캐싱
5. 실패 교훈: 정체·외면 사례의 원인

---

## 1. 직접 경쟁 상용 서비스 (Category 1) — 발굴 목록

| # | 서비스 | URL | 특징(1차 확인) | 확인 상태 |
| --- | --- | --- | --- | --- |
| C1 | suzhe.ai AI Compare | https://suzhe.ai/ai-compare (EN/RU) | ChatGPT Plus/Pro/Business, Gemini Pro/Ultra, Claude, Grok 실시간 가격·보증(warranty) 비교. GitHub org suzhe-ai 생태계(ai-pricing-index CC BY 4.0, suzhe-ui Apache-2.0 47★) | GitHub README 1차 확인(2026-12-26) |
| C2 | aiplans.dev subscription comparison | https://aiplans.dev/en/compare/plans | 월간·연간 AI 플랜 비교 페이지. 저장소 x2v-co/aiplans(MIT, 745 commits) 상용 배포 | GitHub README 확인 |
| C3 | Wokey Coding Plan Comparison | https://wokey.ai/coding-plan-comparison | 실계정 실측 주간 한도 API 가치 랭킹(Claude Pro 46× 등). 매주 월요일 재측정, 2026-12-21 데이터 | 직접 fetch 확인 |
| C4 | AI Subscription Comparison calculator | https://aisubscriptioncomparison.com/tools/calculator/ | 메시지/일·사용목적·예산 슬라이더 추천. 단, Perspective AI $14.99 affiliate 편향 + "pricing verified as of April 2026" 스테일 | 직접 fetch 확인 |
| C5 | benchlm.ai AI Subscription Check | https://benchlm.ai/tools/ai-subscription-check | 유지/다운그레이드/해지 의사결정 + 번들 혜택(Google storage, agents) 체크. USD/CAD/EUR, 브라우저 로컬 처리, 출처 체크일 표기 | 직접 fetch 확인 |
| C6 | Artificial Analysis | https://artificialanalysis.ai/models | Intelligence Index v5.1.1(9개 eval), cost per task Pareto line, 828 models. 점수·비용 레퍼런스 | 직접 fetch 확인 |
| C7 | aipricing.guru subscriptions | https://www.aipricing.guru/subscriptions/ | 티어별 플랜 카드(credit 기반 aggregator Endless 등) | 검색 스니펫만(심층 미확인 → 후보 탈락) |
| C8 | the-ai-corner.com AI Plan Calculator | https://www.the-ai-corner.com/p/which-ai-plan-to-pay-for-2026-calculator | 32 플랜·16 API 모델 공식 페이지 체크(2026-11-01), Excel 계산기 유료(Substack paywall) | 본문 1차 확인(계산기 본체 paywall) |
| C9 | whizi.io calculator | https://whizi.io/tools/calculator | 스택 대체 월 절감 마케팅(Whizi one-plan) | 스니펫만(탈락) |
| C10 | CARE Institute 분석 | https://careinstitute.ai/blog/ai-subscription-value-per-dollar/ | frontier value score=(usage/$)×(intelligence/64.6) 방법론+CSV 공개, 측정 Oct-Nov 2026 | 본문 1차 확인 |
| C11 | unitcostai.com AI coding tool plan comparison | https://www.unitcostai.com/tools/ai-coding-tool-plan-comparison | 팀 규모·개발자 수 기업 요금 비교 | 스니펫만(탈락) |
| C12 | aicosttools.com | https://aicosttools.com/ | AI 툴 스택 중복·미사용 시트 분석 ROI | 스니펫만(탈락) |
| C13 | usagepricing.com pricing calculator | https://www.usagepricing.com/tools/pricing-calculator | 사용량 기반 월 지출 견적 | 스니펫만(탈락) |
| C14 | aisubscriptioncomparison pricing pages | /pricing/chatgpt/ 등 9 provider | 정가표 | 부분 확인 |

**선정(Category 1): C1 suzhe.ai AI Compare, C2 aiplans.dev, C3 Wokey, C4 aisubscriptioncomparison calculator, C5 benchlm.ai, C6 Artificial Analysis, C10 CARE Institute 방법론.** (C7/C9/C11/C12/C13/C14는 기능·차별성이 현재 프로젝트 대비 벤치마킹 가치 낮음 → 제외, 사유: 단순 정가표/마케팅 견적기/ROI 마케팅 페이지)

---

## 2. 최상위 오픈소스 저장소 (Category 2) — 발굴 목록

| # | 저장소 | 라이선스/활동 | 특징 | 확인 |
| --- | --- | --- | --- | --- |
| O1 | peterwwillis/calculate-ai-cost | MIT, 144 commits, stars 1 | 구독 vs API 비교 계산기+정적 wizard picker(GitHub Pages). quota window min(5h×35.2/w×4.4/mo) 바인딩 윈도우 모델, worst-case cache 50%, ADR 0001, data_gaps.csv/data_freshness.csv, make test 참조 무결성 | GitHub README 전체 확인(2026-12-26) |
| O2 | x2v-co/aiplans | MIT, 745 commits, 4★ | aiplans.dev 본체. scrapers ~20 providers, write-boundary validation, NO FALLBACK 원칙, plans.source 보호, Arena ELO ingestion, drizzle+Postgres | GitHub README 확인 |
| O3 | suzhe-ai/ai-pricing-index | CC BY 4.0, 25 commits | 2026-12-17 flagship 17모델 vs 구독 벤치마크 JSON/CSV, MCP server v1.5.0, context-cliff/cache-math docs, plan finder 연동 | GitHub README 확인 |
| O4 | suzhe-ai/suzhe-ui | Apache-2.0, 47★, 16 commits | suzhe.ai UI 설계법 Claude Skill: registers, tokens.css, rejected.md 16실패, motion-perf device-tiered | GitHub README 확인 |
| O5 | mahonzhan/awesome-coding-plan | CC BY 4.0, 3.0k★, 424 commits, issues 12 | 현재 프로젝트 배수 상류. 5h/w/mo 3윈도우 배수표, tokenizer 압축률표, issues #39/#24/#26 피드백 | GitHub README+issues 확인 |
| O6 | BerriAI/litellm model_prices_and_context_window.json | MIT | 현재 프로젝트 API 단가 상류(raw fetch scripts/fetch-data.ts 20행) | README 링크 확인(저장소 미방문 심층) |
| O7 | pydantic/genai-prices | MIT | 단가 fallback 상류(parsers extractGenaiPrices) | README 링크 확인 |
| O8 | TYSJY/ai-subscription-prices | MIT, 6 commits, 1★, issues 3 | 지역별 App Store 공개标价 조회 Workers+D1. "현재 버전은 history chart·무인 전량定时采集 미제공" 한계 명시, GitHub Pages 정적 호스팅 불가 | GitHub README 확인 |
| O9 | Muxuan2001/ai-subscription-price-guide | ? | 구독 vs API 가격 가이드 저장소 | 스니펫만(심층 미확인→탈락) |
| O10 | arikaravaev2-tech/ai-models-hub | ? | AI 구독·API 토큰 가격 가이드 정적 | 스니펫만(탈락) |

**선정(Category 2): O1 peterwwillis/calculate-ai-cost(TOP), O2 x2v-co/aiplans, O3 suzhe-ai/ai-pricing-index, O5 mahonzhan/awesome-coding-plan(상류 의존성 감사), O8 TYSJY/ai-subscription-prices(대조+실패 사례).** O4 suzhe-ui는 Category 3 UX 레퍼런스로 재분류. O6/O7은 상류 데이터 소스로 기능 축만 기록(Phase 3 03e).

---

## 3. 인접 도메인 베스트 프랙티스 (Category 3) — 발굴 목록

| # | 레퍼런스 | 도메인 | 차용 축 | 확인 |
| --- | --- | --- | --- | --- |
| A1 | TanStack Table Virtualization Guide (React) | 테이블 UI | 수천 행 가상화·overscan·dynamic row height | docs fetch 확인(tanstack.com/table/latest/docs/framework/react/guide/virtualization) |
| A2 | GitHub Actions concurrency docs | CI | concurrency group/cancel-in-progress 기본값(false), scheduled main 안전 패턴 | docs fetch 확인(docs.github.com/actions/concepts/workflows-and-actions/concurrency) |
| A3 | suzhe-ui 설계법(tokens.css/components.md/motion-perf.md/rejected.md) | UI 디자인 | register/one signature visual/less/timing/device-tiered | GitHub README 확인 |
| A4 | CARE Institute frontier value score 방법론 | 벤치마크 방법론 | usage/$ × intelligence 정규화, effort curves, ceilings caveats | 본문 확인 |
| A5 | peterwwillis ADR 0001 + data freshness/data_gaps | 데이터 운영 | ADR로 결정 기록, fact written once id 참조, freshness/gaps 리포트 | README 확인(심층 03a) |
| A6 | Wokey 측정 방법론(고정 traffic split 92% cache reads, median per account) | 실측 방법론 | 계정 중앙값·트래픽 분할 고정·재측정 주기 | 본문 확인 |
| A7 | Artificial Analysis cost per task token segmentation(cache hit/write/reasoning/answer) | 비용 모델 | 캐시 쓰기·추론 토큰 비용 분할 | 본문 확인 |

**선정: A1~A7 전부 채택(각 축 1개 이상).**

---

## 4. 실패·정체 사례 (Category 4) — 발굴 목록

| # | 사례 | 증거 | 실패 원인(1차 확인) |
| --- | --- | --- | --- |
| F1 | TYSJY/ai-subscription-prices | 6 commits/1★, README "현재 버전은 역사 price chart·무인定时采集 미제공", repo는 source/docs 전시용(GitHub Pages 정적 호스팅 불가) | Workers+D1 풀스택 과잉, 단순 가격 조회에 트랜잭션 DB, 오픈소스 노출이 reseller(gptpro20.com) 마케팅 채널로 변질 위험 |
| F2 | x2v-co/aiplans issues 스팸 | issues #541/#540/#514/#507 모두 "Provider listing: ..." SEO 스팸(2026-12下旬) | 공개 provider 등록 open → 스팸 이슈 폭주 |
| F3 | awesome-coding-plan 데이터 정체 불만 | issues #42(2026-09-20 알리윤 token plan 업데이트 요청), #39(2026-08-22 Claude Pro额度 문제 제기), #15 aliyun pro限额慎用 | 수기 markdown 테이블 유지보수 한계, 제공사 정책 급변跟不上 |
| F4 | aisubscriptioncomparison.com affiliate 편향+스테일 | calculator "pricing verified as of April 2026"(12월 현재), Perspective AI affiliate banner 전면 | 광고 수익 모델이 추천 독립성 훼손, 데이터 갱신 8개월 지연 |
| F5 | llmperks.com/subscriptions rule of thumb | CARE Institute "A rule of thumb of about 4× price (llmperks); not measured" 미측정 지표 노출 | 측정 없는 경험치 배수 노출 신뢰성 |
| F6 | Copilot credit plans 1.5~2× | CARE Institute/GitHub Docs credits $0.01 list price | "구독=저렴" 프레임 붕괴 사례(credit plan은 API 정가 근접) |

**선정: F1~F6 전부 기록(안티패턴 도출용).**

---

## 5. 자율 선정 결과 (Best Default)

### 5.1 선정 기준
1. 현재 프로젝트와 동일 문제(구독 가치 비교) 해결 + 구체적 메커니즘·수치 공개
2. 오픈소스는 설계 품질·유지보수 활성도·실전 검증(커밋 수·이슈 대응) 우선(스타 무시)
3. 6대 축 전부에 1:1 대조 가능한 충분한 1차 자료 존재
4. 라이선스 호환성(MIT/Apache/CC BY) 확인 가능

### 5.2 최종 핵심 대상 (Deep Dive 6대 축 전개)
- **R1 peterwwillis/calculate-ai-cost** — 아키텍처·성능·운영성 최강 오픈소스
- **R2 x2v-co/aiplans (+aiplans.dev)** — 스크래퍼/DB 아키텍처·상용 기능
- **R3 suzhe.ai ecosystem(ai-compare + ai-pricing-index + suzhe-ui)** — 상용 비교+오픈 데이터+디자인
- **R4 Wokey coding-plan-comparison** — 실측 방법론·랭킹 UX
- **R5 awesome-coding-plan + litellm + genai-prices(상류 3종)** — 데이터 소스 감사
- **R6 aisubscriptioncomparison.com + benchlm.ai** — 상용 결정 흐름 2종
- **R7 CARE Institute + Artificial Analysis** — 방법론·점수 레퍼런스
- **R8 TYSJY/ai-subscription-prices + x2v-co issues 스팸 + F3~F6** — 실패·안티패턴

### 5.3 제외 사유 명시
- aipricing.guru/whizi.io/unitcostai/aicosttools/usagepricing: 단순 정가 카드·마케팅 ROI 계산기, 1차 심층 자료 부족(스니펫만) → 제외
- Muxuan2001/ai-subscription-price-guide, arikaravaev2-tech/ai-models-hub: 가이드형 정적 문서, 아키텍처 대조 가치 낮음 → 제외
- the-ai-corner calculator: 유료 paywall로 메커니즘 미공개 → 부분 참조(C8)만
- Poe/OpenRouter 구독 페이지: 제품 자체(구독 판매)라 비교 도구 아님 → 제외

### 5.4 자동 결정 내역
- 비교 대상 수: 8개 R1~R8(상용 5+오픈소스 5+상류 3+실패 6 통합)로 결정(토큰 한계·파일 분할 감안)
- 심층 해부는 대상별 하위 파일 03a~03i 분할 저장, 03-deep-dive-analysis.md에서 인덱싱
- 한국어 보고서 작성(사용자 환경 AGENTS.md 규칙)
