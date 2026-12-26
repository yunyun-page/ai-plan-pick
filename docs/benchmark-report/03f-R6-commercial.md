# Phase 3 심층 해부 — R6 상용 결정 흐름 2종(aisubscriptioncomparison.com / benchlm.ai) vs 현재 프로젝트

출처: https://aisubscriptioncomparison.com/tools/calculator/ , https://benchlm.ai/tools/ai-subscription-check (직접 fetch, 2026-12-26)
대조: AiPlanPick `src/App.tsx` 흐름

---

## 1. aisubscriptioncomparison.com calculator

### 기능(1차 확인)
- 입력: messages/day(1-500) range, primary use case(6종), monthly budget slider $0-50, need image gen? file uploads? 체크박스
- 출력: Best Match(plan card) / Runner-up / Free Option + "Your matches cost ~$39.99/mo separately" 비교
- 알고리즘 공개: budget fit → use-case match rank → feature requirements eliminate; annual billing discounts where available(Claude Pro annual $17/mo factored)
- quick reference all plans by price table($0~$249.99)
- FAQ: team plans "planned for future update"; pricing updates within 48h of provider change claim vs **"Calculator uses pricing data verified as of April 2026"** 스테일(8개월)

### 현재 프로젝트 대비 격차
| 흐름 | aisubscriptioncomparison | 현재 |
| --- | --- | --- |
| 사용량 입력→추천 | messages/day + use case + budget → 추천 카드 | 없음(비교 테이블만). ControlBar 프리셋이 간접 대체 |
| 예산 제약 필터 | budget slider 필터 | 탭 고정 $20/100/200 + other 숨김(best-tier only) |
| feature requirement eliminate | image gen/file upload 체크박스 제거 로직 | 없음(가격·작업량 외 feature 비교 불가) |
| annual discount factored | Claude Pro annual $17 | 없음(월 정가) |
| free option 추천 | Free plan 카드 | free 플랜 미비교(overrides 전량 유료) |
| bias | affiliate Perspective AI 전면 배너 "save ~$25/mo" + "This never influences our neutral algorithm-driven ratings" | 광고 슬롯 placeholder(수익화 미정) — 독립성 유지 기회 |

## 2. benchlm.ai ai-subscription-check

### 기능(1차 확인)
- 질문 흐름: plan·biller·billing period 선택 → listed charge vs next bill check → tasks/required benefits → agent access·schedules·Google storage·saved work 체크 → busy-day combined workload test → one change at a time 또는 keep-only-one 비교
- 판정: Keep / Downgrade / Ready to cancel / Test first(4상)
- 통화 USD/CAD/EUR, VAT local offer, currency totals separate, annual savings = 12×extra costs minus, monthly equivalents annual/12
- privacy: "Answers stay in your browser. Only your biller can change a plan."
- 출처 체크일 전량 표기(2026-12-18, help.openai.com/articles/20001530 Dots eligibility 등 **43 links** = ChatGPT 16 + Google 13 + Claude 11 + App Store 3)
- storage 번들: 800GB 사용 시 free 15GB 부족 → downgrade Google AI Plus 2TB 체크 로직 공개

### 현재 프로젝트 대비 격차
| 흐름 | benchlm | 현재 |
| --- | --- | --- |
| 해지/유지 결정 | 4상 판정 + Test first 안전망 | 없음(구독 가치 비교 후 행동 유도 없음) |
| 번들 혜택 평가 | storage·agents·schedules·saved work 항목별 체크 | multiplier(API 가치)만. Google storage 2TB·Claude Code 포함 등 비API 혜택 0 |
| 청구 검증 | biller·period·listed charge vs bill | 없음(연간/지역 청구 미지원) |
| busy day 복합 부하 | combined workload on busy day test | 단일 preset task |
| one change at a time | 변경 격리 비교(A/B) | 전역 state 즉시 반영(비교 격리 없음) |
| 출처 체크일 | 전 row 체크일 링크 | sources list + updatedAt 1줄 |

## 3. 공통 시사(Phase 4)
- 두 서비스 모두 **"비교 → 결정 → 행동"** 흐름 보유, 현재는 "비교"에서 종료
- benchlm 출처 체크일 전량 표기는 현재 sourcesNote보다 신뢰성 높음
- aisubscriptioncomparison 스테일+affiliate = 안티패턴 F4(현재 광고 슬롯은 affiliate 도입 시 동일 리스크)
