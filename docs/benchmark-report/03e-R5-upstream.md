# Phase 3 심층 해부 — R5 상류 데이터 소스 3종(awesome-coding-plan / litellm / genai-prices) vs 현재 프로젝트

출처: https://github.com/mahonzhan/awesome-coding-plan (CC BY 4.0, 3.0k★, 424 commits, issues 12) README+issues; BerriAI/litellm model_prices_and_context_window.json(README 링크); pydantic/genai-prices prices/data.json(README 링크)
대조: AiPlanPick `scripts/lib/parsers.ts` 소비 코드

---

## 1. awesome-coding-plan — 배수 상류 감사

### 현재 프로젝트 소비 방식(parsers.ts 253-353, 607-617)
- markdown table block 감지 → header 정규화(emoji 제거) → multiplierCol 월간 컬럼 우선(mo/月/month) → fallback last multiplier col
- extractMultiplier: 美区 보정 regex("美区...$99.99 为 13.68" → US-price converted multiplier 우선) → paren 제거 후 첫 숫자
- findMatchingRow: matchTokens every() 포함 매칭(cleanName lowercase)

### 상류 실제 구조(README 2026-12-26 확인)
- 컬럼: 厂商/价格(mo)/官方说明/模型请求数-Tokens(5h)/额度价值(5h)/额度倍率(5h)/…(w)…(mo) — **3윈도우(5h/w/mo)별 요청수·가치·배수** 전부 존재. 현재 프로젝트는 mo 컬럼만 추출(5h/w 폐기) → R4 윈도우 바인딩 구현 시 상류 데이터로 즉시 가능
- 플랜 행 업데이트 노트: "(Codex gpt-6.3-astra 更新于 2026-12-18)" — 모델별 갱신일 상이. 현재 lastVerifiedAt는 fetch 실행일(nowIso.slice(0,10)) 전량 동일 → 상류 갱신일 반영 안 됨(parsers 445행 verifiedDate=nowIso)
- 지역 가격 주석: "₺1989.99 (折合 $39.99，美区 $99.99)" CNY/TRY 혼재 → 현재 extractUsdPrice 美区 우선 regex로 $99.99 선택 — Google AI Ultra 5x $99.99 처리 정상(plans-latest google-ai-ultra-100 priceUsd 99.99)
- AI IDE/Plugin Plan 섹션 별도 테이블(Cursor/Windsurf/Copilot credits $0.01 등) — 현재 파서는 첫 매칭 블록 반환(return rows tableFound true 348행) → IDE 플랜 블록 미수집
- tokenizer 압축률표(gpt-5.4 100% baseline, claude 계열 150-204% ⚠️) — 현재 미사용. R3 suzhe context cliff와 결합 시 task 토큰 보정 가능

### 상류 이슈 피드백(사용자 불만 Top)
- #24(2026-05-23) "[建议] 新增「每元Token数」或者「每亿Token成本」，让普通开发者10秒看懂哪个套餐最划算" → **tokens-per-dollar 메트릭 요구 = 현재 프로젝트 tasksPerDollar 존재하나 UI 2차 라벨뿐**
- #39(2026-08-22) "Claude Pro 的额度是不是有点问题" (1 comment) → 상류 데이터 신뢰성 이슈 제기
- #26(2026-05-27) 火山40元lite 5h额度 3分钟 소진(2 comments) → 윈도우 바인딩 중요성
- #42(2026-09-20) 请求更新阿里云token plan对比 → 상류 정체(스테일) 요청
- #15(2026-05-06) aliyun coding plan pro 经常被限额慎用
- #1(2026-04-01) 申请收录京东云 Coding Plan → 수기 추가 요청 채널

## 2. litellm model_prices_and_context_window.json 감사
- 현재 extractLitellmPrices(parsers 73-118): input_cost_per_token×1e6 round6, outlier gate input≥500||output≥1000 skip, **cache_read_input_token_cost 결측 시에만** input×0.5로 대체하고 priceOrigin='litellm-estimated-cache'(101-107행)
- **감사 정정(2026-12-26)**: 이 0.5×는 **코드상 결측 시 잠재 fallback이며, 현재 배포 데이터(`public/data/plans-latest.json` 26/26 모델 전부 `priceOrigin: "litellm"`)에서는 미발동(현재 수치 이동 0)**. 실제 캐시 단가 비율은 Anthropic/OpenAI/Google `0.050×`(예: Claude $0.20/M ÷ $4/M = 0.05×), xAI `grok-4.7` `0.250×`($0.5/M ÷ $2/M)로 **0.05~0.25×** 범위이며 현재 데이터와 모순 없음. R3 suzhe의 0.05× 캐시 할인 논의와 기존 가정이 충돌하는 것은 **향후 litellm 키가 누락될 경우에만** 발생할 잠재 리스크로 한정
- 추론 토큰(reasoning) 요금: litellm 별도 키 있으나 현재 미소비(outputPer1M만) → R3 AA cost per task reasoning segmentation 미반영
- 배치/off-peak: DeepSeek peak/off-peak(R1 문서) litellm 필드 미확인 → **미확인**

## 3. pydantic/genai-prices 감사
- extractGenaiPrices(parsers 128-181): providers[].models[].id lowercase map, prices.input_mtok {base} readNumericPrice, cache_read_mtok 결측 시 input×0.5 잠재 fallback, priceOrigin='genai-prices' 일괄(179행) — 채널 구분 없음. **현재 plans-latest.json에는 genai-prices origin 모델 0개이므로 이 fallback도 미발동**
- fallback 순서: litellm → genai(missing keys only, fetch-data 89-106) → prev → fallbackPrice(overrides) — 4단 fallback 체계 양호
- **gap**: genai-prices channel(provider별) 무시, bare id 매칭(key.indexOf('/')+1) 충돌 위험(gemini/gemini-4-carbon vs xai/grok...) 낮음

## 4. 라이선스 호환성(Phase 4 차용)
- litellm MIT, genai-prices MIT, awesome-coding-plan CC BY 4.0 — 현재 README open licenses intact 유지 조건 충족. awesome-coding-plan 수정·재가공 표시 이미 sources.modified true
- CC BY 4.0 attribution 요구: README "Open Data Licenses" 섹션 유지 필요(현재 있음)

## 5. 결론
상류 감사 최대 발견: **(1) 3윈도우 데이터 폐기, (2) 캐시 0.5×는 결측 시 잠재 fallback일 뿐 현재 배포 데이터 26/26 미발동(실제 비율 0.05~0.25×, 현재 수치 이동 0), (3) 추론 토큰 미반영, (4) 갱신일 nowIso 일괄, (5) IDE/크레딧 플랜 블록 미수집**.
