# Phase 3 심층 해부 — R3 suzhe.ai ecosystem (ai-compare + ai-pricing-index + suzhe-ui) vs 현재 프로젝트

출처: https://github.com/suzhe-ai/ai-pricing-index (CC BY 4.0, 25 commits) README + live portal; https://github.com/suzhe-ai/suzhe-ui (Apache-2.0, 47★) README; suzhe.ai/ai-compare(README ecosystem link)
대조: AiPlanPick 현재 코드베이스

---

## 1. 기능 완성도 및 엣지 케이스

| 기능 | suzhe.ai | 현재 프로젝트 |
| --- | --- | --- |
| **캐시 수학 공개** | docs/context-cliff-and-cache-math.html: Claude 5 cache floor breakeven **21.74%** (1.25× write vs 0.10× read; 유도 `(1.25 + 0.10N)/(N + 1) = 1 → N = 5/18 → N/(N + 1) = 21.74%`, N=캐시 히트 재사용 횟수), Opus 5.6 $4/$20 AA65 Holiday 2× | 현재 calculateTaskCost cachedIn×cachedInputPer1M 단순 선형(calculator.ts 63-70행). 캐시 쓰기(cache write) 비용·breakeven 개념 없음. 프리셋 cacheHitRate 0/0.3/0.7 고정 |
| **컨텍스트 클리프** | GPT-6.3 Astra 272K 2× cliff, Claude Opus 5.6 21.74% breakeven 문서화·계산기(ai-context-window-calculator) | 컨텍스트 초과 요금·클리프 미반영(task.inputTokens 단일) |
| **지역 geo 가산** | Claude +1.1× US inference_geo 옵션 | 지역 없음 |
| **Batch/Flex 할인** | Gemini 4 Helium Batch -61~66%, Flex 50% off, scheduled 2027-01-01 Flash 3.8 2× hike 사전 공지 | 할인/예정 인상 반영 없음(매일 fetch해도 공지 트래킹 없음) |
| **에러 코드 카탈로그** | 27 Claude 5.6 HTTP 400 error codes reference(ai-error-codes-reference 별도 저장소) | 없음 |
| **MCP 노출** | Free zero-auth remote MCP v1.5.0 /ai/mcp, server-card.json, MCP registry 등록, read-only MCP companion repo ai-pricing-mcp, Python CLI SDK v1.1.0 | 없음(데이터를 API/MCP로 노출하는 확장 구조) |
| **break-even estimator 인터랙티브** | tasks/day 120 → tokens 42.8M → raw API $232/mo vs fixed tier fit Plus/Pro 10X $20-100 → "subscription saves ~57%+" | break-even 없음(R1도 CSV) |
| **llms.txt** | AI crawler summary llms.txt | 없음(robots/sitemap만) |
| **16-question buying FAQ ZH/EN** | nonbrand-ai-buying-faq-2026.html | FAQ 4개 |

### R3 미해결 공백
- ai-pricing-index 저장소 루트에 google7c384c84e05706ec.html·ir-usdt-bep20-preflight.html 등 잡파일 + reseller 광고(gpt 원号直充 ¥119) 혼재 — 데이터 품질 vs 상업 혼합 안티패턴(F4 유사)
- stars 0/forks 0 — 도달 낮음

## 2. UX/UI 및 인터랙션 디자인 (suzhe-ui 방법론 대조)

| 원칙 | suzhe-ui | 현재 프로젝트 |
| --- | --- | --- |
| register 통일 | commerce register 3 backgrounds white/#f5f5f7/black alternating, one accent #0071e3 pill buttons | 현재 Signal Ledger 단일 accent winner 전용 + graphite bars — "one accent" 원칙 충돌 없음(승자 전용이 의도) |
| one signature visual per page | 비교 페이지 시그니처(bar/비교차트) | capacity bar fill winner green — 유사 |
| Less: hide unavailable | "Help text is one sentence. Result pages show the result and nothing else" | 현재 광고 슬롯 placeholder 2개 상시 노출(AdSlot label) — suzhe-ui "hide what is unavailable" 위반 |
| Timing | "Hints appear only when the user has actually missed something. Motion marks state changes; completion glows" | cutlineHint 상시 표시(cutline-hint display none only mobile 482-484), fetch 성공/실패 glow 없음 |
| Smooth on every device | "heavy effects degrade by device tier" motion-perf.md device-tiered | prefers-reduced-motion 대응만(244-248), device tier 없음 |
| rejected.md 16 실패 | 설계 반례 공개 | 없음 |
| tokens.css ready-to-copy | register tokens | index.css :root 이미 token화 — 유사 완료 |

## 3. 아키텍처 및 코드베이스 설계
- ai-pricing-index: GitHub Pages 정적 + data/*.json+CSV machine-readable endpoints + .nojekyll + Zenodo DOI(.zenodo.json) — **데이터 인용·DOI 아키텍처** 현재 없음(출처 명시만)
- docs/ 하위 수학 문서 정적 HTML 공개 — 현재 InfoSections pre 공식 블록(88-93행) 대비 깊이
- MCP 서버·SDK·CLI 3단 노출(companion read-only MCP / Python SDK repo / zero-auth endpoint) — 현재 0
- well-known MCP discovery(server-card.json·glama.json) — 현재 0

## 4. 성능 및 최적화
- live 15-minute status telemetry(서비스 uptime 인덱스) — 현재 uptime 없음
- zero-auth remote MCP 스트리밍 HTTP — 인프라 관점
- 정적 Pages + CDN JSdelivr 폰트 등 외부 의존 — 현재와 유사(Google Fonts+jsdelivr 2CDN)

## 5. 안정성·보안·운영성·라이선스
- CC BY 4.0 데이터 — 현재 상류 awesome-coding-plan CC BY 4.0과 호환(README open licenses intact 유지 조건)
- Apache-2.0 suzhe-ui 코드 차용 시 NOTICE(names and logo not covered) 준수 필요 — Phase 4 라이선스 주의
- reseller REST API agent-api USDT settlement — 상업 운영 사례이나 현재 프로젝트(비영리 비교 도구)와 무관

## 6. 사용자 피드백
- Telegram community(t.me/suzheaichat) 운영 — 직접 스레드 미확인 → **미확인**
- rejected.md 16 rejected approaches 자체가 설계 피드백 아카이브

## 7. 결론
R3 최대 격차: **캐시 쓰기·breakeven·클리프·geo·Batch 할인 등 API 과금 미시구조 반영**, **데이터 DOI/인용**, **MCP/SDK 노출**. UX 원칙 중 "unavailable hide"(광고 placeholder)는 즉시 적용 가능. ※ DOI/MCP/SDK 노출은 본 프로젝트 목적 대비 과잉 설계로 **제외 권고(00-FINAL-REVIEW.md 4 C8)**.
