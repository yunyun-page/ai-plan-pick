# Phase 3 심층 해부 — R2 x2v-co/aiplans (aiplans.dev) vs 현재 프로젝트

출처: https://github.com/x2v-co/aiplans (MIT, 745 commits, 4★, issues 4) + https://aiplans.dev/en/compare/plans (README 기준)
대조: AiPlanPick 현재 코드베이스

---

## 1. 기능 완성도 및 엣지 케이스

| 기능 | aiplans.dev | 현재 프로젝트 |
| --- | --- | --- |
| 채널 분할 비교 | same model across official/Azure/OpenRouter/SiliconFlow/Volcengine/Alibaba channels — api-pricing search&filter | 단일 공급사 정가 1종(priceKey→litellm/genai) |
| 다국가 결제 | USD+CNY, Alipay/WeChat domestic payment tracking | USD 단일, KRW/JPY/EUR 미지원(언어 EN/KO뿐) |
| 벤치마크 통합 | Chatbot Arena ELO alongside pricing(ARENA_LEADERBOARD_DATA.json 커밋) | score curated 단일 |
| 쿠폰 커뮤니티 | submit and vote discount codes | 없음 |
| 가이드 페이지 | per-provider pricing guides(GLM/Claude/Grok/Kimi) | Methodology/Sources/FAQ 정적 |
| 연간 플랜 비교 | compare monthly and annual AI product plans | 월 정가만(overrides.json priceUsd) |
| API price index 리포트 | aiplans.dev/en/reports/api-price-index price-change coverage | prices.json 생성만(미소비) |
| 스크레이핑 20+ provider | npm run scrape all API scrapers ~20 providers, scrape:plans ~12 providers | litellm/genai/awesome 3종 raw fetch |
| 데이터 정확성 감사 | npm run audit read-only accuracy check; fix:data:dry-run preview; idempotent migrations | outlier guard(5x/0.2x) console.warn뿐, audit 명령 없음 |

### R2 미해결 공백
- README 지원 provider 목록이 구버전(GPT-4, Claude 3.5 Sonnet 등 2026-12 기준 구모델명) — 문서 스테일 징후(실제 데이터는 최신일 수 있으나 미확인)
- issues 전량 provider-listing 스팸(Dec 2026 4건) — 커뮤니티 등록 창구 오염
- "NO FALLBACK principle" write-boundary — fetch 실패 시 이전값 유지(current project fallback)와 정반대 철학: 대조 시사(어느 쪽이 맞는가: 데이터 무결성 vs 가용성)

---

## 2. UX/UI 및 인터랙션 디자인
- Next.js 16 App Router + Tailwind v4 + Shadcn/UI — 현재 프로젝트 Tailwind v4 커스텀 토큰 대비 컴포넌트 시스템(shadcn) 차이
- subscription plan comparison 페이지(compare/plans) 월간·연간 토글 — 현재 연간 없음
- multi-currency display USD/CNY toggle with billing currency retained, normalized USD only for cross-channel ranking — 현재 정가 $ 표시 단일
- coupon vote UI — 없음
- price index page price-change coverage(변경 이력 시각화) — 현재 priceOrigin/lastVerifiedAt 문자열뿐, 변동 이력 없음

## 3. 아키텍처 및 코드베이스 설계

| 패턴 | aiplans | 현재 | 도입 패턴 |
| --- | --- | --- | --- |
| scraper 계층 | scripts/scrapers/*-dynamic.ts per provider, tsx index-dynamic.ts | fetch-data.ts 단일 3URL | provider별 스크래퍼 분리+재시도 공유(fetchWithRetry 존재) |
| DB 계층 | drizzle ORM PostgreSQL self-hosted Docker, migrations idempotent | JSON 파일 전체 | 정적 유지 시 불필요(단, 대조용) |
| write-boundary validation | "write-boundary validation, NO FALLBACK principle, plans.source protection" | Zod parse 후 write(parsers 604) | plans.source 보호 개념 없음(sources 고정 3종) |
| 채널 정규화 | vendor billing currency retained, USD only for ranking | 전부 USD 가정 | 환율·지역 구분 없음 |
| 배포 | Docker Compose VPS+host Nginx(자체) | Cloudflare Pages static | 대조용(정적 우위) |
| ELO ingestion | ARENA JSON 커밋+ingestion 파이프 | scoreSource curated | 벤치마크 데이터 파이프라인 차용 |

## 4. 성능 및 최적화
- Next.js SSR/ISR vs 현재 순수 정적 — 정적 우위 유지(현재 접근 정당)
- scrapers GitHub-hosted schedule→VPS cron cutover 계획(readme) — 현재 GitHub Actions daily 유지가 단순·안전
- DB connection pool env DB_POOL_MAX=10, DB_PREPARE=true 운영 파라미터 노출 — 현재 무상태 정적이라 해당 없음

## 5. 안정성·보안·운영성·라이선스
- MIT — 호환 안전. 단 DB 비밀번호 deploy/production/.env.production template 경고(readme "set a long random POSTGRES_PASSWORD")
- GitHub-hosted scraper "can continue using source DATABASE_URL during migration" — 시크릿 노출 주의 사례(현재 CI secrets CLOUDFLARE_* GitHub Secrets 정책 유지)
- audit read-only 원칙 — 현재 audit 부재 → 도입 후보

## 6. 사용자 피드백
- issues 4건 전부 provider listing 스팸(12/21-25) — "open listing attracts SEO spam" 안티패턴 F2
- stars 4/forks 2 소규모 — 커뮤니티 반응 제한(미확인 상세)

## 7. 결론
aiplans.dev는 채널·지역·쿠폰·ELO 통합 등 **상용 기능 완성도** 레퍼런스. 현재 프로젝트 대비 최대 격차: 채널 분할 비교·연간 결제·변경 이력. 반면 정적 SPA+Pages 단순성은 현재가 우위. NO FALLBACK vs fallback 철학 충돌은 Phase 4 안티패턴/베스트 프랙티스 양측 모두 기록.
