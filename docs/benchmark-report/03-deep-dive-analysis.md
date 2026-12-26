# Phase 3 — 현재 프로젝트 vs 외부 레퍼런스 6대 축 심층 해부 (인덱스)

분량 관계로 대상별 하위 파일로 분할 저장. 본 파일은 인덱스+축별 교차 요약.

---

## 파일 목록

| 파일 | 대상 | 비고 |
| --- | --- | --- |
| 03a-R1-peterwwillis.md | R1 peterwwillis/calculate-ai-cost | 오픈소스 TOP(아키텍처·운영) |
| 03b-R2-aiplans.md | R2 x2v-co/aiplans(aiplans.dev) | 상용 기능·스크래퍼 아키텍처 |
| 03c-R3-suzhe.md | R3 suzhe.ai ecosystem(ai-compare/ai-pricing-index/suzhe-ui) | 캐시 수학·디자인·MCP |
| 03d-R4-wokey.md | R4 Wokey coding-plan-comparison | 실측 배수·윈도우·미터링 |
| 03e-R5-upstream.md | R5 awesome-coding-plan/litellm/genai-prices | 상류 데이터 소스 감사 |
| 03f-R6-commercial.md | R6 aisubscriptioncomparison.com/benchlm.ai | 결정 흐름 상용 2종 |
| 03g-R7-methodology.md | R7 CARE Institute/Artificial Analysis | 점수·방법론 |
| 03h-R8-failures.md | R8 실패·안티패턴 F1~F6 | 통합 |
| 03i-adjacent-bp.md | A1~A7 인접 BP | 가상화·concurrency·cache-first |

---

## 6대 축별 최대 발견 (교차 요약)

### 축1 기능 완성도·엣지 케이스
- R4: 티어 환산 marketing ratio(5×/20×/15×/12×) vs 실측 weekly 3.7×/9.6× → Claude Ultra $19,040/mo 산출은 Wokey 실측 $8,861/mo 대비 2.15배 괴리(**apples-to-apples 아님, 전제 차이 및 원인 한정은 03d 1 참조**)
- R1: quota window min-binding·worst-case cache 50%·break-even CSV·data_gaps·freshness 14종 리포트
- R3: cache write breakeven 21.74%·context cliff 272K 2×·geo +1.1×·Batch -61~66%·scheduled hike 사전 공지
- R2: channel 분할·CNY/USD·coupon·ELO·annual toggle
- R6: keep/cancel 4상 결정·번들(storage/agents)·busy-day 복합·연간 할인
- R7: effort level별 점수·cost per task(Fable max $26.54 vs low $3.10)·unmeasured unrank 원칙
- 현재 공백 총합: 윈도우·break-even·연간·번들·결정흐름·effort·unrank 전부 부재(01-as-is 1.4)

### 축2 UX/UI
- R3 suzhe-ui: unavailable-hide(광고 placeholder 위반), timing hint, device-tier effects, rejected.md
- R4: median half range 표기·same-price pairing·PAYG share slider
- R6 benchlm: 출처 체크일 전량·browser-local privacy
- R6 aisubscriptioncomparison: 60s 추천 카드 흐름(affiliate bias F4)
- 현재: token 시스템·반응형 양호, 피드백(skeleton/error) 부족(01 3.3)

### 축3 아키텍처
- R1: fact-once id 참조·ADR·make 단일 진입·참조 무결성 테스트
- R2: scraper 분리·write-boundary·NO FALLBACK 철학(대조)
- R3: DOI/Zenodo·MCP/SDK/CLI 3단 노출·llms.txt
- R5 상류: 3윈도우 데이터 폐기·IDE 블록 미수집·갱신일 nowIso 일괄
- 현재: calculator-도메인 혼재·props drilling(01 2.6)

### 축4 성능
- A1 가상화 미도입(최악 100플랜×50모델×파레토 패널 수천 노드)
- 번들 381KB 단일 청크(01 4.1) vs R1 wizard 경량+make 생성 data.js
- fetch 8s 1회 재시도 0(01 4.2) vs A3 cache-first+cooling+rate-limit protection
- R2 DB pool/SSR 대비 정적 우위 유지

### 축5 안정성·보안·운영·라이선스
- R5: litellm cache 0.5×는 결측 시 잠재 fallback이며 **현재 배포 데이터 26/26 미발동(수치 이동 0)**, 실제 캐시 비율 `0.05~0.25×`(Claude $0.20/$4=0.05×, xAI $0.5/$2=0.250×) — 상세 03e 2·5
- R7: Grok 4.7 `46.4`(`curated`, 버전·수집일 미명시) vs CARE 2026-11-19 인용 AA v5.0.1 `35.5` — 버전·시점 상이로 **'과대' 확정 불가**, v5.1.1 재측정 필요 — 상세 03g 1
- 라이선스: MIT/Apache-2.0(NOTICE)/CC BY 4.0 호환(03e 4)
- 현재: CSP 미설정·UI/E2E 테스트 0(01 4.5)

### 축6 사용자 피드백·이탈
- R5 awesome issues #24 tokens-per-dollar 요구·#39 신뢰·#26 윈도우 소진·#42 정체
- F2 스팸·F4 affiliate 편향·F5 미측정 배수
- R4 Reddit r/ClaudeCode promo-end·FAQ drain-fast 질문군
- 현재: 피드백 채널 없음(정적 사이트), FAQ 4종 정적

---

## 다음 파일
Phase 4 최종 종합: 00-FINAL-REVIEW.md
