# Phase 3 심층 해부 — R4 Wokey Coding Plan Comparison (실측 경쟁) vs 현재 프로젝트

출처: https://wokey.ai/coding-plan-comparison (+ /claude-usage-limits) 데이터 2026-12-21 갱신, 실계정 측정
대조: AiPlanPick `public/data/plans-latest.json`(2026-12-25) + `data/overrides.json` 스케일링 공식

---

## 1. 기능 완성도 및 엣지 케이스 — 가장 치명적 격차: 티어 환산 공식 vs 실측

현재 프로젝트 scaled 플랜 공식(parsers.ts 527-528행): multiplierFactor = tierRatioFrom.ratio / priceRatio; multiplier = baseModel.multiplier × factor (clamp 0.5~300).

| 플랜 | 현재 프로젝트 산출 | Wokey 실측(2026-12-21) | 오차 |
| --- | --- | --- | --- |
| Claude Pro $20 (Opus 5.5) | multiplier 47.6 → $952/mo (47.6×) | $213/wk ≈ $925/mo (46×) | +2.9% (근접) |
| Claude Max 5x $100 | ratio 5 / priceRatio 5 = factor 1.0 → 47.6× → $4,760/mo | $785/wk ≈ $3,400/mo (34×) | **+40% 과대** (실측 3.7× Pro weekly, 공식 "5×" 아님) |
| Claude Max 20x/Ultra $200 | ratio 20 / priceRatio 10 = factor 2.0 → 95.2× → $19,040/mo | $2,045/wk ≈ $8,861/mo (44×) | **+115% 과대(2.15배)** (실측 weekly 9.6× Pro, 5h window만 18×) |
| ChatGPT Plus $20 (GPT-6.3 Astra) | multiplier 24.62 community → $492/mo | $82/wk ≈ $354/mo (18×) | +39% 과대 |
| ChatGPT Pro $200 | ratio 15 / priceRatio 10 = factor 1.5 → 36.93× → $7,386/mo | $1,180/wk ≈ $5,111/mo (26×) | **+44% 과대** (OpenAI 2026-09-29 Pro $200 allowance 20×Plus→10×Plus 반으로 감소, overrides ratio 15 미반영) |
| ChatGPT Pro $100 | ratio 5 / priceRatio 5 = factor 1.0 → 24.62× → $2,462/mo | $988/wk ≈ $4,281/mo (43×) | **-42% 과소**(Codex Pro $100 실측 높음) |
| Claude Team Premium seat $125 | 미포함(other bucket? overrides에 없음) | $985/wk ≈ $4,267/mo (34×) | 플랜 누락 |

> 표의 `% 과대`는 두 월간 환산값의 직접 비교 수치이며, 아래 **apples-to-apples 전제 단서**를 반드시 함께 읽어야 한다.

### 원인(코드): data/overrides.json tierRatioFrom marketing ratios(5/20/15/12)를 usage ratio로 해석. Wokey "Ultra really is 9.6× Pro by weekly limit (Anthropic now says 10×); only the 5-hour window was near 20× (about 18×)" — **핵심 원인은 marketing ratio(20×) vs 실측 weekly 배율(9.6× Pro) 괴리**로 한정한다.

### ⚠️ apples-to-apples 전제 단서 (2026-12-26 Self-Audit 보정)
`$19,040/mo` vs Wokey `$8,861/mo`(2.15×)는 **동일 전제의 정밀 오차율이 아니다**:
- **공통점**: 둘 다 공식 API 정가 달러 기준, Claude Pro 기준선 근접(현재 `$952/mo` vs Wokey `$925/mo`, 46~47.6×)
- **전제 차이**: Wokey는 92% cache-read 고정 트래픽 분할(주간 301M total / 27.9M non-cache tokens)·주간 바인딩·Ultra model mix(Fable 5.2 12% of value, 13 accounts) 기준. 현재 프로젝트는 월간 단일 배수·Opus 5.5 단일·awesome-coding-plan Pro 기준(24.6억 tokens/mo, 47.6×) → 캐시율·윈도우·모델 구성이 상이
- **결론**: 2.15×는 데이터 모델 왜곡의 방향성·크기 진단이며, 실행 시 Wokey와 동일 트래픽·윈도우 전제로 정렬한 뒤 재측정해야 함

### 윈도우 바인딩(R1 동일) — 현재 월간 단일 배수로 5h/w/mo 3윈도우 무시
Wokey: Claude Pro weekly ≈ 7.4 full 5h windows; Max 5x ≈ 12 windows; Ultra ≈ 4 windows(verified no 5h limit). effective min-window 개념 없음.

### 캐시 미터링 정책 차이(현재 단일 cacheHitRate 슬라이더)
- Claude: cache-read token barely counts(Pro 91% cache reads, 301M total vs 27.9M non-cache); cache writes ≈ uncached input; output 4-7× input limit weight; Opus 5.5 0.6× limit of other models
- Volcengine: cache hits counted in full; Zhipu ~25%; Kimi hardly at all → "long sessions drain Volcengine fastest"
- 현재 calculateTaskCost는 price만 캐시 반영, 한도 소모 가중치 없음(한도=API value 환산에 캐시 read 무료 가정)

### A/B 테스트 한도 변동
"Vendors A/B-test limits (SemiAnalysis found one of three identical accounts about 20% lower)" — 현재 단일 multiplier 상수 가정 리스크. 계정 중앙값 half range ±11%(Pro) ±25%(Codex Pro $200).

### 한도 변경 이력 트래킹
Wokey week-over-week 라인(09-24→12-21) + Limit changes 캘린더(2026-09-13 promo end, 09-22 Opus 5.5 launch raise, 09-29 OpenAI halve, 12-11 GPT-6.3 Astra 3× raise, 12-21 holiday 2× half-count until 2027-01-03). 현재 lastVerifiedAt 문자열만, 이력 없음.

---

## 2. UX/UI
- 랭킹 테이블: Plan/Vendor/Price/Weekly value/×price/Non-cached tokens/wk/5-hour window/Accounts 컬럼 + "middle half of accounts" small print — 현재 테이블 컬럼 Plan/Model/Score/Relative/Volume 대비 **분산(±) 표기** 없음(현재 단일값)
- Same price grouping($20/$100/$200) — 현재 탭과 동일 개념이나 "About $100: ChatGPT Pro $100 $988 vs Claude Max $785" 실측 페어링
- Chinese plans separate section "not ranked" with cache policy column — 현재 중국 플랜 없음
- Subscription or pay-as-you-go share slider 결과("if you use less than 7% of weekly limit, PAYG costs less") — 현재 없음
- Calculator tool(Claude API cost calculator /tools/) — 현재 계산기 페이지 없음(App 내 슬라이더뿐)

## 3. 아키텍처
- 측정 방법론 공개: limit-change spans, ≥10 requests/span, <5% failed, gateway traffic ≥70% of limit, median per account then median across accounts, fixed traffic split 92% cache reads week 11-02, per-model limit-weight regression R² 0.965(09-28), remeasure Monday 04:00 UTC, publish ≥5 accounts, >15% move hand-checked — **측정 파이프라인 ADR급 문서** 현재 없음
- vendor별 페이지 분리(claude-usage-limits/codex-usage-limits/glm-coding-plan-limits...) — 현재 단일 plans-latest.json

## 4. 성능
- 매주 재측정 Monday 04:00 UTC cron — 현재 daily 03:00 UTC fetch와 주기 철학 차이(측정 vs 수집)
- >15% 변동 hand-check gate — 현재 outlier guard 자동 5x/0.2x only

## 5. 안정성·운영성
- commercial gateway(Wokey pay-as-you-go upsell) — 비교 콘텐츠가 상업 전환 채널(이탈 트리거: "use less than X% → PAYG cheaper" 자사 서비스 마케팅) — 독립성 주의 사례
- 라이선스: 측정 데이터 공개 페이지(CSV 링크 careinstitute 제공) — CC 명시 없음 **미확인**

## 6. 사용자 피드백
- Reddit r/ClaudeCode promo-end thread 인용(2026-09-13 summer promotion ended) — 커뮤니티 불만 채널 존재
- FAQ "Why does my Claude limit drain so fast?" 실사용자 질문군 — 현재 FAQ "Why can my actual usage limits differ?" 이미 유사(4개 FAQ)

## 7. 결론 매트릭스
| 항목 | Wokey | 현재 | 격차 |
| --- | --- | --- | --- |
| 티어 실측 배수 | 3.7×/9.6× weekly | marketing ratio 5×/20× | **대(marketing ratio vs 실측 weekly 괴리, 전제 상이)** |
| 윈도우 | min bind + windows count | 월간 단일 | 대 |
| 캐시 미터링 | read free/write=uncached/output 4-7× | price only | 대 |
| 분산 표기 | median half range | 단일값 | 중 |
| 한도 이력 | week-over-week calendar | lastVerifiedAt | 대 |
