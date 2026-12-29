import type { Lang, MultiplierOrigin, ViewTab } from './types.ts';

export function getStoredLang(): Lang {
  try {
    return localStorage.getItem('aiplanpick-lang') === 'ko' ? 'ko' : 'en';
  } catch {
    return 'en';
  }
}

export function toLocale(lang: Lang): string {
  return lang === 'ko' ? 'ko-KR' : 'en-US';
}

export interface Translations {
  tagline: string;
  skipToTable: string;
  themeToDark: string;
  themeToLight: string;
  tabs: Record<ViewTab, string>;
  budgetLabel: string;
  languageLabel: string;
  modeLabel: string;
  modeSota: string;
  modeSotaHint: string;
  modeBalanced: string;
  modeBalancedHint: string;
  viewOptionsLabel: string;
  billingLabel: string;
  billingMonthly: string;
  billingAnnual: string;
  worstCaseButton: string;
  decisionToolsTitle: string;
  decisionToolsHint: string;
  loadingContent: string;
  quickFinderTitle: string;
  quickFinderBudget: string;
  quickFinderMatch: string;
  quickFinderNone: string;
  keepCancelTitle: string;
  keepCancelPlan: string;
  keepCancelCore: string;
  keepCancelBundle: string;
  keepCancelSavedWork: string;
  keepCancelCheaper: string;
  keepCancelVerdict: string;
  verdictKeep: string;
  verdictDowngrade: string;
  verdictCancel: string;
  verdictTest: string;
  keepCancelSource: string;
  breakEvenTitle: string;
  breakEvenTokens: string;
  breakEvenSubscription: string;
  breakEvenApi: string;
  metricLabel: string;
  metricTasks: string;
  metricApiValue: string;
  colApiValue: string;
  monthlyApiValueSub: (usd: string) => string;
  multiplierSub: (m: string) => string;
  cutlineLabel: string;
  cutlineHint: string;
  sotaCutlineNote: string;
  paretoFrontierTitle: (plan: string, price: string) => string;
  paretoFrontierTitleMobile: (n: number) => string;
  cutlineScoreNote: (score: string) => string;
  showModels: (n: number) => string;
  costPerTask: string;
  selectedBadge: string;
  presetLabel: string;
  customizeTokens: string;
  resetPreset: string;
  inputTokens: string;
  cacheHitRate: string;
  outputTokens: string;
  tableCaption: string;
  liveSummary: (planCount: number, winner: string, percent: number) => string;
  colPlan: string;
  colModel: string;
  colScore: string;
  colRelative: string;
  colMonthlyTasks: string;
  winnerBadge: string;
  belowCutline: string;
  staleBadge: (days: number) => string;
  verifiedAtLabel: string;
  unknownVerifiedLabel: string;
  origins: Record<MultiplierOrigin, string>;
  approxTasks: (n: string) => string;
  perDollarSub: (n: string) => string;
  perMonth: string;
  perYearMonth: string;
  measuredBasisNote: (source: string, observedAt: string, cachePct: number, window: string) => string;
  breakEvenVsApi: (planLabel: string, apiCost: string) => string;
  breakEvenTokensCount: (kTokens: string) => string;
  emptyState: string;
  emptyStateActionBestTier: string;
  emptyStateActionTier20: string;
  dataErrorTitle: string;
  dataErrorBody: string;
  reloadAction: string;
  summaryPrefix: string;
  summaryUpdated: string;
  summaryHealthOk: string;
  summaryHealthFallback: string;
  summaryHealthStale: string;
  fetchErrorBanner: string;
  methodologyTitle: string;
  methodologyIntro: string;
  methodologyFormulaTitle: string;
  methodologyParetoTitle: string;
  methodologyParetoBody: string;
  methodologyPresetsTitle: string;
  methodologyTierNote: string;
  sourcesTitle: string;
  sourcesNote: string;
  modifiedBadge: string;
  faqTitle: string;
  faqs: Array<{ q: string; a: string }>;
  footerApiPrices: string;
  footerMultipliers: string;
  footerModifiedNote: string;
  footerDisclaimer: string;
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  en: {
    tagline: 'Compare real task volume across $20, $100, and $200 AI plans — best plan = 100%',
    skipToTable: 'Skip to comparison table',
    themeToDark: 'Switch to dark theme',
    themeToLight: 'Switch to light theme',
    tabs: {
      '20': '$20',
      '100': '$100',
      '200': '$200',
      'best-tier': 'Best Tier',
    },
    budgetLabel: 'Budget tier',
    languageLabel: 'Language',
    modeLabel: 'Model selection',
    modeSota: 'SOTA',
    modeSotaHint: 'Top of Pareto frontier',
    modeBalanced: 'Balanced',
    modeBalancedHint: 'Best volume above cutline',
    viewOptionsLabel: 'View options',
    billingLabel: 'Billing period',
    billingMonthly: 'Monthly',
    billingAnnual: 'Annual',
    worstCaseButton: '50% cache (worst case)',
    decisionToolsTitle: 'Decision tools',
    decisionToolsHint: 'Local, browser-only checks: quick pick, keep/cancel, subscription vs API break-even.',
    loadingContent: 'Loading…',
    quickFinderTitle: 'Quick pick by budget',
    quickFinderBudget: 'Monthly budget',
    quickFinderMatch: 'Best fit',
    quickFinderNone: 'No plan fits this budget.',
    keepCancelTitle: 'Keep, downgrade or cancel?',
    keepCancelPlan: 'Plan to review',
    keepCancelCore: 'Covers my core work on a busy day',
    keepCancelBundle: 'I rely on included extras (storage, agents, schedules)',
    keepCancelSavedWork: 'Saved projects or automations depend on this plan',
    keepCancelCheaper: 'A cheaper option passed my checks',
    keepCancelVerdict: 'Recommendation',
    verdictKeep: 'Keep',
    verdictDowngrade: 'Downgrade',
    verdictCancel: 'Ready to cancel',
    verdictTest: 'Test first',
    keepCancelSource: 'Answers stay in your browser. Data checked:',
    breakEvenTitle: 'Subscription vs pay-as-you-go API',
    breakEvenTokens: 'Monthly tokens at the selected workload',
    breakEvenSubscription: 'Cheaper: subscription',
    breakEvenApi: 'Cheaper: pay-as-you-go API',
    metricLabel: 'Compare by',
    metricTasks: 'Monthly Tasks',
    metricApiValue: 'API Value / $1',
    colApiValue: 'API Value / $1',
    monthlyApiValueSub: (usd) => `$${usd}/mo API value`,
    multiplierSub: (m) => `×${m} API value`,
    cutlineLabel: 'Min score cutline',
    cutlineHint: 'Models below threshold are marked amber',
    sotaCutlineNote: 'SOTA mode always picks the top-of-frontier model; the cutline is preserved in the URL and applies in Balanced mode.',
    paretoFrontierTitle: (plan, price) => `Pareto Frontier Models — ${plan} (${price})`,
    paretoFrontierTitleMobile: (n) => `Pareto Frontier (${n} models)`,
    cutlineScoreNote: (score) => `Cutline: ≥ ${score} score`,
    showModels: (n) => `${n} models`,
    costPerTask: 'Cost / task',
    selectedBadge: 'Selected',
    presetLabel: 'Task workload',
    customizeTokens: 'Customize tokens & cache',
    resetPreset: 'Reset',
    inputTokens: 'Input tokens',
    cacheHitRate: 'Cache hit rate',
    outputTokens: 'Output tokens',
    tableCaption: 'AI subscription plan comparison by estimated monthly task volume',
    liveSummary: (planCount, winner, percent) =>
      `${planCount} plans shown. #1 ${winner} at ${percent}%.`,
    colPlan: 'Plan / Provider',
    colModel: 'Pareto-Optimal Model',
    colScore: 'Score',
    colRelative: 'Relative Volume',
    colMonthlyTasks: 'Est. Monthly Tasks',
    winnerBadge: '#1 Best',
    belowCutline: 'Below cutline',
    staleBadge: (days) => `Stale (${days}d)`,
    verifiedAtLabel: 'Multiplier verified',
    unknownVerifiedLabel: 'Verification date unknown',
    origins: {
      override: 'Measured',
      manual: 'Manual',
      scaled: 'Scaled',
      community: 'Community',
      fallback: 'Cached',
    },
    approxTasks: (n) => `~${n} tasks`,
    perDollarSub: (n) => `${n} tasks / $1`,
    perMonth: '/mo',
    perYearMonth: '/yr-mo',
    measuredBasisNote: (source, observedAt, cachePct, window) =>
      `Measured basis: ${source} (${observedAt}, ${cachePct}% cache reads, ${window} window). Measured weekly multiples replace marketing tier ratios.`,
    breakEvenVsApi: (planLabel, apiCost) => `${planLabel} vs API ≈ $${apiCost}`,
    breakEvenTokensCount: (kTokens) => `${kTokens}k tokens`,
    emptyState: 'No plans match the selected tier.',
    emptyStateActionBestTier: 'View Best Tier',
    emptyStateActionTier20: 'View $20 plans',
    dataErrorTitle: 'Data could not be loaded',
    dataErrorBody:
      'The bundled plan snapshot is invalid or unavailable. Reload to try again, or check that public/data/plans-latest.json is up to date.',
    reloadAction: 'Reload',
    summaryPrefix: 'Active workload:',
    summaryUpdated: 'Data updated',
    summaryHealthOk: 'Live sync OK',
    summaryHealthFallback: 'Fallback active',
    summaryHealthStale: 'Stale data',
    fetchErrorBanner: 'Could not refresh the latest data. Showing the last verified snapshot.',
    methodologyTitle: 'Methodology',
    methodologyIntro:
      'AiPlanPick converts monthly AI subscription plans into comparable task capacity using open API token prices and observed subscription value multipliers.',
    methodologyFormulaTitle: 'Core formulas',
    methodologyParetoTitle: 'Automatic Pareto model selection',
    methodologyParetoBody:
      'Within each subscription tier, inferior models (lower score and lower volume/multiplier than another model in the same plan) are automatically removed. SOTA mode picks the top-of-frontier flagship model per plan; Balanced mode picks the highest-volume/value model meeting your configurable score cutline (default 90% of the tab leader). Switch between Monthly Tasks (workload-adjusted) and API Value / $1 (raw subscription multiplier) at any time.',
    methodologyPresetsTitle: 'Standard task presets',
    methodologyTierNote:
      'Budget tabs group plans by subscription price: $20 = $19.99–$30, $100 = $90–$120, $200 = $190–$300. Plans outside these ranges appear only in Best Tier.',
    sourcesTitle: 'Data Sources & Open Licenses',
    sourcesNote:
      'Pricing, community multiplier, and measured datasets are derived from open-licensed sources, validated with Zod schemas, and reprocessed by AiPlanPick. Source and license links are provided below.',
    modifiedBadge: 'Modified / reprocessed',
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'How are subscription API multipliers calculated?',
        a: 'Each plan has an effective monthly API budget estimated as subscription price multiplied by its multiplier (sourced from community coding-plan benchmarks, official tier scaling ratios, or manual measurements). Dividing that budget by the per-task API cost yields estimated monthly tasks.',
      },
      {
        q: 'Why can my actual usage limits differ?',
        a: 'Provider rate limits depend on rolling 5-hour or weekly windows, prompt cache hit rates, long-context overhead, peak-time throttling, and policy updates. Treat these numbers as directional benchmarks rather than contractual guarantees.',
      },
      {
        q: 'What is the difference between SOTA and Balanced mode, and Monthly Tasks vs API Value / $1?',
        a: 'SOTA compares the top model on each plan’s Pareto frontier (highest performance). Balanced selects the highest-volume model meeting your score cutline (default 90%, adjustable). Monthly Tasks factors in token pricing for your chosen workload, while API Value / $1 compares raw list-price API dollars received per subscription dollar.',
      },
      {
        q: 'How often is the data refreshed?',
        a: 'A scheduled GitHub Actions workflow runs daily at 03:00 UTC to fetch updated API prices and community multipliers. If an upstream source changes format or fails, AiPlanPick safely retains the last verified values.',
      },
    ],
    footerApiPrices: 'API Prices:',
    footerMultipliers: 'Subscription Multipliers:',
    footerModifiedNote: 'Modified and reprocessed by AiPlanPick for normalized comparison.',
    footerDisclaimer:
      'Disclaimer: Estimated task volumes are approximations and may vary with usage patterns, prompt cache hit rates, and provider policy changes.',
  },
  ko: {
    tagline: '$20 / $100 / $200 AI 구독제의 실제 월간 작업량을 1등 = 100% 막대로 한눈에 비교',
    skipToTable: '비교 표로 바로가기',
    themeToDark: '다크 모드로 전환',
    themeToLight: '라이트 모드로 전환',
    tabs: {
      '20': '$20',
      '100': '$100',
      '200': '$200',
      'best-tier': 'Best Tier',
    },
    budgetLabel: '예산 티어',
    languageLabel: '언어',
    modeLabel: '모델 선발 모드',
    modeSota: 'SOTA (파레토 최상단)',
    modeSotaHint: '각 서비스 파레토 라인 최상단 모델',
    modeBalanced: 'Balanced (가성비)',
    modeBalancedHint: '성능 컷라인 이상 최다 작업량/효율',
    viewOptionsLabel: '보기 옵션',
    billingLabel: '결제 주기',
    billingMonthly: '월 결제',
    billingAnnual: '연 결제',
    worstCaseButton: '캐시 50% (보수적)',
    decisionToolsTitle: '의사결정 도구',
    decisionToolsHint: '브라우저 로컬에서만 동작: 예산 추천, 유지/해지, 구독 vs API 손익분기.',
    loadingContent: '불러오는 중…',
    quickFinderTitle: '예산별 빠른 추천',
    quickFinderBudget: '월 예산',
    quickFinderMatch: '추천 플랜',
    quickFinderNone: '해당 예산에 맞는 플랜이 없습니다.',
    keepCancelTitle: '유지, 다운그레이드, 해지?',
    keepCancelPlan: '검토할 플랜',
    keepCancelCore: '바쁜 날에도 핵심 작업을 커버한다',
    keepCancelBundle: '포함 혜택(저장 공간·에이전트·예약 작업)에 의존한다',
    keepCancelSavedWork: '저장 프로젝트·자동화가 이 플랜에 연결되어 있다',
    keepCancelCheaper: '더 저렴한 대안을 검증했다',
    keepCancelVerdict: '권장 판정',
    verdictKeep: '유지',
    verdictDowngrade: '다운그레이드',
    verdictCancel: '해지 가능',
    verdictTest: '먼저 테스트',
    keepCancelSource: '입력값은 브라우저에만 저장됩니다. 데이터 확인일:',
    breakEvenTitle: '구독 vs API 종량제 손익분기',
    breakEvenTokens: '선택 작업 기준 월 토큰 환산량',
    breakEvenSubscription: '더 저렴: 구독',
    breakEvenApi: '더 저렴: API 종량제',
    metricLabel: '비교 기준',
    metricTasks: '월 작업량',
    metricApiValue: '$1당 API 배수',
    colApiValue: '$1당 API 배수',
    monthlyApiValueSub: (usd) => `월 $${usd} API 가치`,
    multiplierSub: (m) => `API ×${m}배`,
    cutlineLabel: '최소 성능 컷라인',
    cutlineHint: '컷라인 미만 모델은 앰버로 표시됩니다',
    sotaCutlineNote: 'SOTA 모드는 항상 파레토 최상단 모델을 선택합니다. 컷라인 값은 URL에 보존되며 Balanced 모드에서 적용됩니다.',
    paretoFrontierTitle: (plan, price) => `파레토 프론티어 모델 — ${plan} (${price})`,
    paretoFrontierTitleMobile: (n) => `파레토 프론티어 (모델 ${n}개)`,
    cutlineScoreNote: (score) => `컷라인: ≥ ${score}점`,
    showModels: (n) => `모델 ${n}개`,
    costPerTask: '작업당 비용',
    selectedBadge: '선택됨',
    presetLabel: '작업 프리셋',
    customizeTokens: '토큰 수 · 캐시율 직접 조정',
    resetPreset: '초기화',
    inputTokens: '입력 토큰',
    cacheHitRate: '캐시 적중률',
    outputTokens: '출력 토큰',
    tableCaption: '월 예상 작업량 기준 AI 구독제 비교 표',
    liveSummary: (planCount, winner, percent) =>
      `플랜 ${planCount}개 표시. 1위 ${winner}, ${percent}%.`,
    colPlan: '플랜 / 제공사',
    colModel: '파레토 최적 모델',
    colScore: '성능 지수',
    colRelative: '상대 제공량',
    colMonthlyTasks: '월 예상 작업량',
    winnerBadge: '1등',
    belowCutline: '컷라인 미달',
    staleBadge: (days) => `${days}일 경과`,
    verifiedAtLabel: '배수 검증일',
    unknownVerifiedLabel: '검증일 미상',
    origins: {
      override: '실측',
      manual: '수동',
      scaled: '환산',
      community: '커뮤니티',
      fallback: '보존값',
    },
    approxTasks: (n) => `약 ${n}회`,
    perDollarSub: (n) => `$1당 약 ${n}회`,
    perMonth: '/월',
    perYearMonth: '/월(연)',
    measuredBasisNote: (source, observedAt, cachePct, window) =>
      `실측 보정 근거: ${source} (${observedAt}, 캐시 적중률 ${cachePct}%, ${window} 기준). 마케팅 티어 배수 대신 실측 주간 배율을 사용합니다.`,
    breakEvenVsApi: (planLabel, apiCost) => `${planLabel} vs API 약 $${apiCost}`,
    breakEvenTokensCount: (kTokens) => `${kTokens}k 토큰`,
    emptyState: '선택한 예산대에 해당하는 요금제가 없습니다.',
    emptyStateActionBestTier: 'Best Tier 보기',
    emptyStateActionTier20: '$20 요금제 보기',
    dataErrorTitle: '데이터를 불러오지 못했습니다',
    dataErrorBody:
      '번들 요금제 스냅샷이 유효하지 않거나 없습니다. 새로고침해 다시 시도하거나 public/data/plans-latest.json 최신 여부를 확인하세요.',
    reloadAction: '새로고침',
    summaryPrefix: '적용 기준:',
    summaryUpdated: '최종 갱신',
    summaryHealthOk: '정상 동기화',
    summaryHealthFallback: '폴백 유지',
    summaryHealthStale: '오래된 데이터',
    fetchErrorBanner: '최신 데이터를 갱신하지 못했습니다. 마지막으로 검증된 스냅샷을 표시합니다.',
    methodologyTitle: '계산 방법론 (Methodology)',
    methodologyIntro:
      'AiPlanPick은 오픈 라이선스 API 토큰 단가와 커뮤니티 실측 구독 배수를 결합해 각 AI 구독제의 실질 월간 작업량을 계산합니다.',
    methodologyFormulaTitle: '핵심 계산 공식',
    methodologyParetoTitle: '파레토 프론티어 자동 선발',
    methodologyParetoBody:
      '각 요금제 내에서 성능과 효율이 모두 뒤처지는 열등 모델을 자동으로 제외합니다. SOTA 모드는 각 서비스 파레토 라인 최상단(최고 성능) 모델 1개를, Balanced 모드는 설정한 성능 컷라인(기본 90%)을 통과한 모델 중 작업량/배수가 가장 높은 모델을 선택합니다. 상단 토글로 월 예상 작업량 기준과 $1당 API 배수 기준을 즉시 전환할 수 있습니다.',
    methodologyPresetsTitle: '표준 작업 프리셋',
    methodologyTierNote:
      '예산 탭은 구독 가격대로 묶입니다: $20 = $19.99–$30, $100 = $90–$120, $200 = $190–$300. 범위 밖 요금제는 Best Tier에서만 표시됩니다.',
    sourcesTitle: '데이터 출처 및 라이선스',
    sourcesNote:
      'API 단가, 커뮤니티 배수, 실측 데이터는 오픈 라이선스 출처에서 수집·검증·재가공됩니다. 출처와 라이선스 링크를 아래에 제공합니다.',
    modifiedBadge: '변경/재가공됨',
    faqTitle: '자주 묻는 질문 (FAQ)',
    faqs: [
      {
        q: '구독제 API 배수는 어떻게 계산하나요?',
        a: '월 구독료에 커뮤니티 실측 배수(또는 공식 티어 환산 배수)를 곱해 월간 API 환산 예산을 산출한 뒤, 선택된 작업 1회당 API 토큰 비용으로 나누어 월 예상 작업량을 계산합니다.',
      },
      {
        q: '실제 사용량(할당량)과 차이가 있을 수 있나요?',
        a: '네. 실제 할당량은 5시간·주간 롤링 제한, 프롬프트 캐시 적중률, 컨텍스트 길이, 피크 시간대 동적 제한 및 제공사 정책 변경에 따라 달라질 수 있습니다.',
      },
      {
        q: 'SOTA / Balanced 모드와 월 작업량 / $1당 API 배수 기준의 차이는 무엇인가요?',
        a: 'SOTA 모드는 각 구독제의 파레토 최상단(최고 성능) 모델을 비교하며, Balanced 모드는 최소 성능 컷라인(기본 90%, 슬라이더 조절 가능)을 넘는 모델 중 가장 효율이 좋은 모델을 선택합니다. 월 작업량은 선택한 프리셋 토큰 단가를 반영하고, $1당 API 배수는 구독료 $1당 제공되는 API 정가 가치를 직접 비교합니다.',
      },
      {
        q: '데이터는 얼마나 자주 갱신되나요?',
        a: 'GitHub Actions가 매일 UTC 03:00(한국 시간 낮 12:00)에 최신 단가와 배수 데이터를 자동 수집·검증합니다. 외부 문서 구조가 바뀌어도 기존 정상 값을 안전하게 유지합니다.',
      },
    ],
    footerApiPrices: 'API 단가:',
    footerMultipliers: '구독 배수:',
    footerModifiedNote: '원본 데이터를 AiPlanPick 기준에 맞게 변경 및 재가공하여 사용합니다.',
    footerDisclaimer:
      '면책 고지: 표시된 월 예상 작업량은 추정치이며 실제 할당량은 사용 패턴, 캐시 적중률, 제공사 정책 변경에 따라 달라질 수 있습니다.',
  },
};
