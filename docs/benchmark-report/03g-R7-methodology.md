# Phase 3 심층 해부 — R7 방법론·점수 레퍼런스(CARE Institute / Artificial Analysis) vs 현재 프로젝트

출처: https://careinstitute.ai/blog/ai-subscription-value-per-dollar/ (2026-11-19, data 9-16 Nov 2026 측정, next review Feb 2027) ; https://artificialanalysis.ai/models (Intelligence Index v5.1.1)
대조: AiPlanPick `data/overrides.json` score 필드 + `src/lib/calculator.ts`

---

## 1. 점수 체계 대조

| 모델 | 현재 프로젝트 score(curated) | AA Intelligence Index(1차 확인) | 차이 |
| --- | --- | --- | --- |
| Claude Opus 5.5 | 59.0 (overrides.json) | 59.1 (max, careinstitute AA v5.0.1 인용) | 근접 |
| GPT-6.3 Astra | 64.0 | 61 (max, AA v5.1.1 FAQ top4) | +3 |
| Grok 4.7 | 46.4 (`scoreSource: "curated"`, 출처·버전·수집일 미명시) | 35.5 (CARE Institute 2026-11-19 인용, **AA Intelligence Index v5.0.1**) | 수치차 10.9이나 **버전·시점 불일치로 '과대' 확정 불가** — 현재 `v5.1.1` 기준 재측정 필요 |
| Claude Fable 5.2 | 미포함(플랜 모델 목록에 없음) | 62 (max)/64.6(v5.0.1 top) | 플랜 누락(Ultra 최강 모델) |
| Gemini 4 Neon | 62.0 | 61.4 (xhigh, careinstitute) | 근접 |
| Claude Sonnet 5.5 | 55.5 | 미확인 | 미확인 |

- scoreSource 전량 "curated"(overrides.json) — AA index v5.1.1(9 evals: AA-Briefcase v1.1, AutomationBench-AA v1.5, Terminal-Bench 4.1, FrontierCode-AA 2.0, AA-Omniscience v1.1, GDP.pdf v1.1, HLE-Diamond, FrontierPhysics, Terminal-Bench-Science 0.1) 연동 없음
- **버전·시점 주의(2026-12-26 Self-Audit 보정)**: 위 표의 35.5는 CARE Institute가 2026-11-19 접근한 **AA v5.0.1** 수치이며, 직접 확인한 현재 사이트는 **AA v5.1.1**(FAQ에 Grok 4.7 point score 미게재). 따라서 Grok 4.7 `46.4 vs 35.5`는 동일 지표·버전·시점 비교가 아니며, '과대' 확정 결론은 보류하고 v5.1.1 기준 재측정이 선행되어야 함
- **effort level 미반영**: AA는 effort별(max/xhigh/high/low) 점수 분리(Opus 5.6 max 65/xhigh 62/high 61). 현재 score 단일 — Fable 5.2 max effort $26.54/task vs low $3.10 (2.9× cost for +2.7 points) 같은 tradeoff UI 없음

## 2. 가치 점수 방법론 대조
CARE frontier value score = (API-priced usage ÷ price) × (intelligence index ÷ 64.6). 현재 project relativePercent = value/maxMetric×100 (rank 1=100%) — 정규화 대상 다름(타 플랜 최대 vs 고정 ceiling). CARE 방식 채용 시 intelligence ceiling 반영 "frontier value" 도입 가능.

CARE ceilings caveats(8): full-allowance 가정·캐싱 인플레·API dollars≠tasks·best model credited to whole allowance·index broad average·limits change often·ToS·sensitive data — 현재 disclaimer 1줄 대비.

## 3. effort curves (AA cost per task)
| model effort | index | cost/task | source |
| Fable 5.2 low 53.9 $3.10 → max 64.6 $26.54 | | |
현재 preset outputTokens 2000 고정 등 effort 개념 없음(추론 토큰=outputTokens 일괄).

## 4. unmeasured plans handling
CARE "What we don't know yet" 표: Claude Max derived unconfirmed, Google rule of thumb 4× llmperks **not measured**, Muse multipliers only, X community 10×+ span(>10× spread), Kimi/GLM/Kiro none → **rank only hard numbers** 원칙. 현재 multiplierFallback·community 매칭 실패 시 prev/fallback 값 표시(origin fallback badge)는 유사하나 "unranked" 분리 없음(belowCutline amber는 성능 컷라인, 데이터 신뢰 컷라인 아님).

## 5. AA cost segmentation
cost per Intelligence Index task segmented answer/reasoning/cache write/cache hit/input — 현재 calculateTaskCost input(uncached+cached)+output only. cache write·reasoning 미반영(03e litellm reasoning 미소비 동일).

## 6. 결론
최대 격차: score provenance(curated vs AA per-effort, **동일 버전 재측정 필요**), Grok 4.7 수치차 10.9(버전 상이로 과대 미확정), Fable 누락, effort UI, unmeasured unrank 원칙, cache write/reasoning cost.
