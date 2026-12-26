# Phase 1 — 현재 프로젝트 정밀 진단 Baseline (AiPlanPick)

조사일: 2026-12-26 | 대상 저장소: `C:\Users\qqeew\Projects\ai-plan-pick` (branch `main`, commit 277e616 직전 트리, clean tree)

> 본 문서는 코드베이스 전체 스캔 결과를 실제 파일·모듈 경로를 근거로 기록한 기준점(Baseline)이다. 외부 조사(Phase 2~4)의 비교 축은 전부 이 문서의 항목에서 출발한다.

---

## 1. 제품 정의 및 실제 기능 인벤토리

### 1.1 제품 정의 (README.md, src/App.tsx tagline)
AiPlanPick은 **AI 구독제($20/$100/$200 티어)의 실질 월간 작업량을 정규화(1등=100%) 비교**하는 클라이언트 온리 React SPA.
- 핵심 가치: "월 구독료 대비 실제 작업량"을 오픈 API 단가 + 커뮤니티 실측 배수로 환산해 비교
- 비교 대상 제공사: OpenAI(ChatGPT Plus/Pro 5x/Pro), Anthropic(Claude Pro/Max 5x/Max 20x), Google(AI Pro/Ultra/Ultra Max), xAI(X Premium+/SuperGrok Heavy) — `data/overrides.json` plans 11개

### 1.2 현재 동작하는 기능 (실제 경로 기준)

| 기능 | 구현 위치 | 상태 |
| --- | --- | --- |
| 예산 티어 탭($20/$100/$200/Best Tier) | `src/components/ControlBar.tsx` TABS + `src/lib/tiers.ts` TIER_RANGES | 동작 |
| 모델 선발 모드 SOTA/Balanced 토글 | `src/components/ControlBar.tsx` seg-group | 동작 |
| 비교 기준 토글 Monthly Tasks / API Value per $1 | `src/components/ControlBar.tsx` | 동작 |
| 성능 컷라인 슬라이더(75~98%, 기본 90%) | `src/components/ControlBar.tsx` cutline-slider + `src/lib/constants.ts` | 동작(Balanced 모드만 노출) |
| 작업 프리셋 3종(Coding Agent/General Chat/Deep Reasoning) | `data/task-presets.json` → `src/App.tsx` PRESETS | 동작 |
| 토큰·캐시율 커스텀 슬라이더(접기 패널) | `src/components/ControlBar.tsx` custom-tokens-panel | 동작(Monthly Tasks 메트릭만 노출) |
| 비교 테이블(순위·승자 뱃지·상대 볼륨 바·파레토 확장) | `src/components/ComparisonTable.tsx` | 동작 |
| 파레토 프론티어 모델 목록 확장 패널 | `src/components/ComparisonTable.tsx` pareto-detail-row | 동작 |
| 언어 EN/KO 전환 | `src/components/Header.tsx` seg + `src/lib/i18n.ts` TRANSLATIONS | 동작 |
| 다크/라이트 테마 토글(meta color-scheme + localStorage) | `src/components/Header.tsx` toggleTheme + `src/index.css` :root light-dark() | 동작 |
| URL 상태 동기화(tab/mode/metric/preset/cutline/in/out/cache) | `src/App.tsx` readUrlState/useEffect replaceState | 동작(초기 1회 + 변경 시) |
| 실시간 데이터 재검증 fetch `/data/plans-latest.json` (8s 타임아웃, ETag no-cache) | `src/App.tsx` useEffect DATA_FETCH_TIMEOUT_MS=8000 | 동작(번들 스냅샷 fallback) |
| 데이터 건강 상태 표시(ok/partial/fallback) | `src/components/InfoSections.tsx` healthOk | 동작 |
| Methodology/Sources/FAQ 섹션 | `src/components/InfoSections.tsx` | 동작 |
| 광고 슬롯 2개(placeholder) | `src/components/AdSlot.tsx` below-table/above-footer | placeholder만 렌더 |
| 스킵 네비게이션·포커스 링 | `src/App.tsx` sr-only skip link | 동작 |
| ErrorBoundary 전역 | `src/components/ErrorBoundary.tsx` | 동작(렌더 에러) |
| 데이터 fallback 화면(번들 스냅샷 Zod 실패 시) | `src/App.tsx` DataFallback | 동작 |
| 데일리 데이터 갱신 파이프라인(03:00 UTC) | `.github/workflows/update-data.yml` | 동작(CI) |
| fetch-data 스크립트(리텔/LiteLLM+genai-prices+awesome-coding-plan 병합) | `scripts/fetch-data.ts` + `scripts/lib/parsers.ts` | 동작 |
| 단위 테스트(계산기·파서) | `src/lib/__tests__/calculator.test.ts`, `scripts/__tests__/fetch-data.test.ts` | 통과(가정) |

### 1.3 미완성·임시 처리 영역

1. **광고 슬롯이 placeholder만 존재** — `src/components/AdSlot.tsx`는 `data-ad-slot` 마커 + "Advertisement space" 텍스트만 렌더. 수익화 설계 안 됨(슬롯 2개 위치만 확보).
2. **`themeToDark/themeToLight` i18n 키는 존재**하나 토글 aria-label/title에만 사용되고 테마 전환 시 화면 전체 re-render 피드백(스켈레톤 등) 없음. `src/lib/i18n.ts` 80-81행.
3. **Best Tier 탭의 providerColor '#111827' 특수 분기** — `src/components/ComparisonTable.tsx` 92-95행: providerColor가 #111827(xAI)이면 light-dark() 재매핑. 하드코딩된 provider 색상 의존.
4. **`multiplerRatio` 필드가 override.json 일부 모델에만 존재** — Sonnet 5.5(0.7) 등. Flagship 외 모델 배수 근거(커뮤니티 매칭 재사용)가 약함.
5. **`scoreSource: "curated"` 전량** — `data/overrides.json` 모든 모델 score가 hand-curated. 외부 벤치마크(AA Intelligence Index 등) 연동 없음.
6. **404.html / robots / sitemap 정적** — `public/404.html`, `public/sitemap.xml`(생성일 기준 정적), 라우트 없음.
7. **`dist/`는 로컬 빌드 산출물로만 존재** — `git ls-files dist` 결과 0건(커밋 아님), 워크트리에 남아있는 빌드 결과물(AGENTS.md Do-not-scan 대상).

### 1.4 빠져 있는 핵심 사용자 흐름 (As-Is 갭 후보)

- 구독 "유지 vs 해지" 결정 흐름 없음(경쟁작 benchlm.ai는 cancel/keep 의사결정 흐름 제공)
- "나의 실제 사용량(메시지/토큰/세션) 입력 → 추천 플랜" 흐름 없음(aisubscriptioncomparison.com calculator 대비)
- 연간 결제(annual billing) 할인 비교 없음 — `data/overrides.json` 월 정가만 존재
- 크레딧·토큰 할당제 플랜(Copilot credits, Z.ai credits, Fire Pass) 미지원 — multiplier 모델만 지원
- 5시간/주간 롤링 윈도우 제약 시뮬레이션 없음(월간 배수 단일)
- 팀/시트(seat) 플랜 비교 없음
- 구독 번들 효과(Google storage 2TB, Claude Code 포함 등 비API 혜택) 미반영 — `src/lib/calculator.ts`는 priceUsd×multiplier/taskCost만 계산

---

## 2. 아키텍처 및 기술 스택

### 2.1 스택
Vite 6 + React 19.1 + TypeScript 5.8 + Tailwind CSS v4(@tailwindcss/vite) + Zod 4.6 + lucide-react 0.511. 테스트 Vitest 5. 데이터 파이프 tsx(Node >=24). 배포 Cloudflare Pages(`wrangler` 4.176, project aiplanpick). CI GitHub Actions daily 03:00 UTC.

### 2.2 상태 관리
- 전역 상태 없음(zustand/redux 없음). React useState만 사용: `src/App.tsx` AppShell 8개 state + `useMemo` 계산. props drilling ControlBar/ComparisonTable/InfoSections.
- i18n: `src/lib/i18n.ts` TRANSLATIONS Record<Lang, Translations> 정적 객체, lang state만 전달.
- 테마: meta color-scheme + localStorage 'color-scheme' 키, `src/index.css` light-dark() tokens + `:has(> head > meta...)` 분기(32-38행). OS 미디어쿼리 추적(addEventListener change sync).
- URL: `window.history.replaceState` 단방향(뒤로가기/공유 시 초기 readUrlState만). hash 보존.

### 2.3 데이터 모델/스키마 (`src/lib/types.ts`)
- Zod 스키마: PlansLatestSchema(schemaVersion literal 1, updatedAt, dataHealth{ok/partial/fallback×2+fallbackUsedCount}, sources[1..20], plans[1..100]) / PlanEntrySchema(models[1..50]) / PlanModelEntrySchema(id, displayName, score positive≤1000, inputPer1M(0,500), cachedInputPer1M[0,500), outputPer1M(0,1000), multiplier[0.5,300], origin enums) / PricesSnapshotSchema record.
- 런타임 경계 검증: fetch 성공 JSON을 safeParse 후 updatedAt >= bundled 비교(`src/App.tsx` 148-158행).
- **제약**: multiplier max 300 하드캡(calculator clamp Math.min(300,...) parsers.ts 456행) → Ultra 20x 실측 44×는 커버되나 스케일링 공식상 300캡 근접 시 왜곡.

### 2.4 API/통신 계층
- HTTP: `/data/plans-latest.json` 1회 fetch(8s abort), `/data/prices.json`은 미사용(스냅샷 prices.json 생성만 됨 - fetch-data.ts 166행 write). prices.json은 어디서도 소비 안 됨(확인: grep 필요 시 src/ 전역).
- CSP/보안 헤더: `public/_headers` nosniff/Referrer-Policy/X-Frame-Options, `/data/*.json` must-revalidate.
- 폰트: Google Fonts Outfit/JetBrains Mono + jsdelivr Pretendard CDN(index.html 40-50행) — 외부 CDN 2개 의존(가용성·프라이버시).

### 2.5 의존성
dependencies react/react-dom/zod/lucide-react만(4개). devDependencies 10개. **번들 381KB JS(dist/assets/index-dA4rvq_8.js 380,824B) + CSS** — 라이브러리 최소화했으나 lucide-react 아이콘 트리쉐이킹 상태 미확인.

### 2.6 모듈 결합도 및 구조적 한계
- `src/lib/calculator.ts` computeComparisonRows가 선발·정렬·정규화·랭킹 전부 담당(306행 단일 함수). ViewTab/best-tier per-provider dedupe(215-240행) 로직이 계산기 내부에 존재 → 도메인 규칙과 UI 결합.
- `src/App.tsx` AppShell이 fetch/URL/프리셋/리셋 핸들러 모두 보유(컨트롤러 역할). 컴포넌트는 props 수용기.
- tiers.ts TIER_RANGES와 overrides.json tierBucket 이중 정의(classifyTierBucket fallback).
- parser markdown 파싱이 정규식+인덱스 기반(`scripts/lib/parsers.ts` 184-353행) — 상류 README 구조 변경 내성 낮음(열 순서/단위 컬럼명 의존).
- fetch-data Pass2 scaled plans는 basePlan.models 재사용(parsers.ts 513-549) — 플랜 간 모델 id 충돌 위험(예: gemini-4-carbon이 google-ai-pro-20/ultra-100 동시 참조).

---

## 3. UX/UI 현황

### 3.1 정보 구조(IA)
단일 페이지, 수직: Header(로고·태그라인·언어·테마) → main(ControlBar 탭/토글/슬라이더/프리셋) → ComparisonTable → AdSlot1 → InfoSections(Summary Strip/Methodology/Sources/FAQ) → AdSlot2 → Footer. `index.html` SEO(JSON-LD WebApplication+FAQPage, og/twitter) 완비.

### 3.2 주요 플로우
1. 탭 선택 → 필터 plans.tierBucket === tab (best-tier 제외) → computeComparisonRows
2. 모드/metric 변경 → 재계산(useMemo deps)
3. 컷라인 슬라이더 드래그 → ratio state → cutlineScore readout
4. 프리셋 클릭 → handlePresetSelect task reset + isCustomized false
5. 커스텀 슬라이더 열기 → 값 변경 시 isCustomized true → URL에 in/cache/out 파라미터 추가
6. 파레토 확장 버튼 → expandedPlanIds 토글
7. 언어 변경 → documentElement.lang + localStorage
8. 데이터 새로고침: mount 시 fetch, 응답 updatedAt >= bundled면 setData(전체 plans 교체)

### 3.3 상태 피드백
- 로딩: fetch 중 아무 스켈레톤 없음(번들 스냅샷 즉시 렌더 후 fetch 결과로 교체 — flicker 가능, catch 시 silent keep).
- 에러: fetch 실패·타임아웃·abort → `.catch(() => {})` 무음 보존(162행). 네트워크 단절 시 UI 피드백 없음(8초 후에도 그대로). DataFallback은 번들 스냅샷 Zod 실패 시에만.
- 빈 상태: rows.length===0 → emptyState 텍스트(`src/components/ComparisonTable.tsx` 42-48행).
- 낙관적 업데이트: 없음(전부 동기 state). 테마 토글 즉시 meta/localeStorage+state.
- aria-live: liveSummary sr-only polite(381-385행) — 순위 변경 시 읽어주나 rows[0] 기준 고정 문장.
- 마이크로 인터랙션: capacity-bar-fill width transition 320ms + prefers-reduced-motion 대응(237-248행). seg-btn active translateY(-1px). budget-tab underline 3px accent.

### 3.4 디자인 일관성
- Signal Ledger 토큰(`src/index.css` 6-39행, .stitch/DESIGN.md 기반 주석): 단일 accent(Signal Green #0E7C66/#35C49C) 승자 전용, 비승자 bar graphite #454B54/#A7B0BC. light-dark() 쌍 정의.
- 폰트: Pretendard Variable + Outfit headings + JetBrains Mono 코드. tabular-nums 전역 클래스.
- 모바일: @container(width<640px) stacked card table(250-428행) + @media(max-width:767px) 컨트롤 full-width(430-484행). WCAG 2.5.8 24px/40px 터치타겟 주석(72-76, 359-363행).
- 접근성: skip link, tablist aria-selected/aria-controls, seg aria-pressed, progressbar role bar(`aria-label` 포함), caption sr-only, focus-visible accent outline 2px. 다만 `<details>` FAQ 아이콘 회전 group-open:rotate-45, `src/components/ComparisonTable.tsx` 182행 `bar-cell-label`은 `aria-hidden="true"`이므로 **스크린리더 중복 라벨이 아니라 모바일 `@container`에서만 노출되는 시각 라벨**(코드 의도 주석 부족).

### 3.5 마찰 지점 (As-Is)
- 컷라인 슬라이더가 Balanced 모드에서만 노출 → SOTA 전환 시 슬라이더 사라짐(URL cutline 파라미터 잔류).
- metric==='api-value'일 때 프리셋/커스텀 토큰 UI 전체 미노출(ControlBar 188행) — "API Value" 메트릭에서 작업량 프리셋 선택 불가(의미 없음은 맞으나 해명 UI 없음).
- 테이블 헤더 th.colRelative w-[34%] 고정 + bar-cell-label `aria-hidden="true"`(182행) — 모바일 시각 라벨만 노출(스크린리더 중복 아님).
- 파레토 확장 상태 expandedPlanIds 전역 객체 — 탭 이동 시 초기화 안 됨(다른 탭 갔다 오면 확장 유지? planId key 동일하면 유지).
- URL replaceState에 hash 보존하나 뒤로가기 미지원(history.pushState 아님) — 공유는 되나 브라우저 백버튼 상태 복원 안 됨.
- 초기 readUrlState가 initialState useState 1회 캡처(120행) → URL 직접 편집 후 reload 외 재읽기 없음.
- fetch revalidate: bundledUpdatedAt deps(170행) — plans-latest.json updatedAt이 번들보다 최신이어야 교체. 동일 날짜 재배포(updatedAt 분 단위 동일) 시 갱신 안 됨(>= 비교라 같으면 setData 안 함: Date.parse(parsed) >= Date.parse(bundled) 조건은 >= 라 같으면 true... 155행 >= 이므로 같아도 교체. 단 작으면 유지).

---

## 4. 성능·안정성 병목 후보

### 4.1 렌더링/번들
- **번들 381KB JS 단일 청크** — 코드 스플리팅 없음(vite.config.ts rollupOptions onwarn zod INVALID_ANNOTATION 억제뿐). 초기 로딩 LCP 후보: 폰트 CDN 2개(Outfit wght 400-800 + Pretendard dynamic-subset) blocking은 아니나 preconnect만.
- 테이블 rows 모두 DOM 렌더(계획 10개×모델) — 가상화 없음. 확장 파레토 렌더 시 재귀 Fragment.
- useMemo computeComparisonRows deps [data.plans, tab, mode, metric, task, cutlineRatio] — task 객체 매 슬라이더 변경 새 참조 → 재계산 빈번하나 데이터 작아 OK. formatMonthlyTasks rounding display 전용.
- z.render StrictMode 2회 마운트(개발) — fetch effect double-run dev 전용.

### 4.2 데이터/네트워크
- fetch 8s hard abort 후에도 `.finally clearTimeout` — AbortController 2중 정리 ok. 실패 시 재시도 없음(retry 0). Cloudflare must-revalidate 캐시와 충돌 시 매일 첫 방문 fetch 항상 200 fresh.
- prices.json(public/data) 생성만 되고 미소비 — 불필요한 워크플로우 출력(빌드 무관).
- awesome-coding-plan README 3MB급 HTML? markdown fetch 15s timeout retry 2 — 대형 README 파싱 O(n²) splitMarkdownRow 전체 행 스캔(blocks loop 모든 블록 검사) — 424커밋 README 수천 행 기준 매일 실행 OK.

### 4.3 쿼리/동시성
- Promise.all([litellm, markdown]) 후 genai fallback 순차 — 실패 시 fallbackUsedCount 집계 OK.
- Outlier guard 5x/0.2x only against prevVal (parsers.ts 458-461) — 첫 수집(prev 없음) 이상치 무방비.
- Scaled plan multiplierFactor = ratio/priceRatio clamp [0.5,300] — Max 20x 95.2 ok.

### 4.4 메모리
- plans-latest.json 전체 상태(10 plans×모델) 메모리 상주 작음. expandedPlanIds 객체 비제어.

### 4.5 에러 복구 및 테스트 공백
- ErrorBoundary getDerivedStateFromError only render error; fetch 에러 무음(162행 catch 빈 함수) → 사용자 인지 불가(health badge는 dataHealth 기반).
- 테스트: calculator 9개 + parsers 7개 단위테스트. **UI 컴포넌트 테스트 0개, E2E 0개, URL round-trip 테스트 0개, fallback snapshot UI(DataFallback) 0개, ErrorBoundary 0개.** CI는 test+build만(workflow 36-39행) — type-check는 build 내 tsc -b.
- 보안: 입력 검증 Zod 있으나 slider client-side only; URL 파라미터 numberParam 무한대 체크(83-86행) ok; XSS 라우트 없음(정적). CSP 헤더 없음(_headers에 CSP 미설정 — nosniff/referrer/frame만).

---

## 5. Baseline 요약 (외부 비교용 축)

| 축 | 현재 상태 핵심 |
| --- | --- |
| 기능 완성도 | 비교 테이블+계산기 core 완료, 결정 흐름/연간/크레딧/윈도우/번들 기능 없음 |
| UX/UI | 토큰 시스템+반응형+a11y 기본 양호, 피드백(skeleton/error) 부족, URL 단방향 |
| 아키텍처 | SPA 단일 컴포넌트 트리+props drilling, 계산기-도메인 혼재, 파서 정규식 의존 |
| 성능 | 번들 381KB 단일, 테이블 가상화 없음, fetch 1회 8s 타임아웃 재시도 없음 |
| 안정성/운영 | fallback 체계 양호, 테스트 단위 16개 UI/E2E 0, CSP 없음 |
