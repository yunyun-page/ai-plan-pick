# Phase 3 심층 해부 — 인접 도메인 베스트 프랙티스(A1~A7) vs 현재 프로젝트

출처: TanStack Table Virtualization Guide(React) https://tanstack.com/table/latest/docs/framework/react/guide/virtualization ; GitHub Actions concurrency docs https://docs.github.com/en/actions/concepts/workflows-and-actions/concurrency ; TYSJY README cache/cooldown 패턴; suzhe-ui(03c cross-ref); peterwwillis data ops(03a cross-ref)
대조: AiPlanPick 현재 코드베이스

---

## A1 테이블 가상화 (TanStack Table Virtualization)
- verified: row virtualizer count: rows.length, row height estimate, scroll container, overscan value; dynamic vs fixed row height examples; "Virtualize thousands of rows or columns without changing any table logic"(TanStack Virtual composition, overview)
- 현재: `src/components/ComparisonTable.tsx` 전체 DOM 렌더(플랜 10×모델+파레토 확장 시 Fragment 추가). 계획 플랜 수 100 max(schema plans max 100, models max 50) → 최악 100행×50모델 파레토 패널 = 수천 DOM 노드. 가상화 미도입 시 모바일 저사양 프레임 드랍 후보
- 도입: TanStack Virtual row virtualizer overscan 5-10, estimate 56px(현재 tbody td padding 14px×2+content) — Breaking Change 낮음(테이블 구조 유지)

## A2 GitHub Actions concurrency (운영)
- verified docs: default one pending per group, older pending cancelled; cancel-in-progress true cancels running; expression 지원
- 현재 `.github/workflows/update-data.yml` concurrency group update-ai-plan-data cancel-in-progress false — scheduled daily 중복 방지에는 OK(동일 그룹 pending 교체). starsling 주의: bare cancel-in-progress true on main 금지 — 현재 false라 안전. 단 workflow_dispatch 수동 트리거 동시 2회 시 queueing(한 pending) — 재실행 대기 UX 미고려
- 도입 후보: 없음(유지). 기록용

## A3 TYSJY cache-first + cooling + rate-limit protection (데이터 fetch 운영)
- verified README: "默认读取 D1 缓存，不自动查询全部地区；可手动更新或启用每 30 分钟更新，保留冷却及限流保护" / "外部来源不可达时会显示缺失或失败状态，不会补入虚构价格"
- 현재: fetch-data 매일 3URL 무조건 fetch(retry 2 backoff 1s/3s). provider별 cooling 없음, rate-limit protection 없음(raw.githubusercontent OK but awesome-coding-plan 대형 README 매일 15s×3). 실패 상태 UI: dataHealth fallback badge 존재(표시는 함) — "不会补入虚构价格"는 outlier guard로 부분 충족
- 도입: fetch 실패 시 missing/failed 상태 노출(현재 console.warn+health badge OK) + 재시도 cooling per-source

## A4 suzhe-ui design method — 03c 참조(광고 placeholder hide, timing hint)
## A5 peterwwillis data ops(ADR/fact-once/id-unique/freshness/gaps) — 03a 참조
## A6 Wokey measurement methodology(median per account/fixed traffic split/hand-check gate) — 03d 참조
## A7 AA cost segmentation(cache hit/write/reasoning/answer) — 03g 참조

## 결론
인접 BP 중 즉시 적용: A1 가상화(성능), A3 cache-first+cooling(운영), suzhe-ui unavailable-hide(UX). A2 유지.
