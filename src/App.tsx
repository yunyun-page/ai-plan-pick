import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import presetsData from '../data/task-presets.json';
import bundledPlans from './data/plans-snapshot.json';
import { computeComparisonRows } from './lib/calculator.ts';
import {
  CACHE_RATE_RANGE,
  CUTLINE_MAX_PERCENT,
  CUTLINE_MIN_PERCENT,
  DEFAULT_CUTLINE_RATIO,
  INPUT_TOKENS_RANGE,
  OUTPUT_TOKENS_RANGE,
  VIEW_TABS,
} from './lib/constants.ts';
import { getStoredLang, toLocale, TRANSLATIONS } from './lib/i18n.ts';
import {
  PlansLatestSchema,
  TaskPresetsFileSchema,
  type BillingPeriod,
  type CompareMetric,
  type Lang,
  type PlansLatest,
  type SelectionMode,
  type TaskConfig,
  type TaskPreset,
  type ViewTab,
} from './lib/types.ts';
import { Header } from './components/Header.tsx';
import { ControlBar } from './components/ControlBar.tsx';
import { ComparisonTable } from './components/ComparisonTable.tsx';
import { AdSlot } from './components/AdSlot.tsx';
import { Footer } from './components/Footer.tsx';

const LazyInfoSections = lazy(() =>
  import('./components/InfoSections.tsx').then((m) => ({ default: m.InfoSections }))
);
const LazyDecisionTools = lazy(() =>
  import('./components/DecisionTools.tsx').then((m) => ({ default: m.DecisionTools }))
);

const FALLBACK_PRESET: TaskPreset = {
  id: 'coding-agent',
  label: { en: 'Coding Agent', ko: '코딩 에이전트' },
  description: {
    en: 'Multi-turn edit with prompt caching',
    ko: '프롬프트 캐싱 포함 다중 턴 코딩',
  },
  inputTokens: 15000,
  cacheHitRate: 0.7,
  outputTokens: 2000,
};

const parsedPresets = TaskPresetsFileSchema.safeParse(presetsData);
const PRESETS: TaskPreset[] = parsedPresets.success ? parsedPresets.data.presets : [FALLBACK_PRESET];

const MODES: SelectionMode[] = ['balanced', 'sota'];
const METRICS: CompareMetric[] = ['tasks', 'api-value'];
const BILLINGS: BillingPeriod[] = ['monthly', 'annual'];
const DATA_FETCH_TIMEOUT_MS = 8000;

interface UrlState {
  tab: ViewTab;
  mode: SelectionMode;
  metric: CompareMetric;
  cutlineRatio: number;
  billing: BillingPeriod;
  presetId: string;
  task: TaskConfig;
}

function isTaskCustomized(task: TaskConfig, preset: TaskPreset): boolean {
  return (
    task.inputTokens !== preset.inputTokens ||
    Math.abs(task.cacheHitRate - preset.cacheHitRate) > 0.001 ||
    task.outputTokens !== preset.outputTokens
  );
}

function readUrlState(): UrlState {
  const params =
    typeof window === 'undefined'
      ? new URLSearchParams()
      : new URLSearchParams(window.location.search);

  const presetParam = params.get('preset');
  const preset = PRESETS.find((p) => p.id === presetParam) ?? PRESETS[0];
  const tabParam = params.get('tab');
  const modeParam = params.get('mode');
  const metricParam = params.get('metric');

  const numberParam = (key: string, fallback: number, min: number, max: number) => {
    const raw = params.get(key);
    const value = raw === null || raw.trim() === '' ? Number.NaN : Number(raw);
    const selected = Number.isFinite(value) ? value : fallback;
    return Math.min(max, Math.max(min, selected));
  };

  const rawCutline = params.get('cutline');
  const cutlineParam = rawCutline === null || rawCutline.trim() === '' ? Number.NaN : Number(rawCutline);

  return {
    tab: VIEW_TABS.includes(tabParam as ViewTab) ? (tabParam as ViewTab) : '20',
    mode: MODES.includes(modeParam as SelectionMode) ? (modeParam as SelectionMode) : 'balanced',
    metric: METRICS.includes(metricParam as CompareMetric)
      ? (metricParam as CompareMetric)
      : 'tasks',
    cutlineRatio:
      Number.isFinite(cutlineParam) &&
      cutlineParam >= CUTLINE_MIN_PERCENT / 100 &&
      cutlineParam <= CUTLINE_MAX_PERCENT / 100
        ? cutlineParam
        : DEFAULT_CUTLINE_RATIO,
    billing: BILLINGS.includes(params.get('billing') as BillingPeriod)
      ? (params.get('billing') as BillingPeriod)
      : 'monthly',
    presetId: preset.id,
    task: {
      inputTokens: numberParam(
        'in',
        preset.inputTokens,
        INPUT_TOKENS_RANGE.min,
        INPUT_TOKENS_RANGE.max
      ),
      cacheHitRate: numberParam(
        'cache',
        preset.cacheHitRate,
        CACHE_RATE_RANGE.min / 100,
        CACHE_RATE_RANGE.max / 100
      ),
      outputTokens: numberParam(
        'out',
        preset.outputTokens,
        OUTPUT_TOKENS_RANGE.min,
        OUTPUT_TOKENS_RANGE.max
      ),
    },
  };
}

function makeUrl(state: UrlState, pathname: string, hash: string): string {
  const params = new URLSearchParams();
  params.set('tab', state.tab);
  params.set('mode', state.mode);
  params.set('metric', state.metric);
  params.set('preset', state.presetId);
  params.set('cutline', String(Math.round(state.cutlineRatio * 100) / 100));
  params.set('billing', state.billing);
  const preset = PRESETS.find((p) => p.id === state.presetId) ?? PRESETS[0];
  if (isTaskCustomized(state.task, preset)) {
    params.set('in', String(state.task.inputTokens));
    params.set('cache', String(state.task.cacheHitRate));
    params.set('out', String(state.task.outputTokens));
  }
  return `${pathname}?${params.toString()}${hash}`;
}

export default function App() {
  const parsedBundled = useMemo(() => PlansLatestSchema.safeParse(bundledPlans), []);

  if (!parsedBundled.success) {
    return <DataFallback />;
  }

  return <AppShell initialPlans={parsedBundled.data} />;
}

function AppShell({ initialPlans }: { initialPlans: PlansLatest }) {
  const [initialState] = useState(readUrlState);
  const [lang, setLang] = useState<Lang>(getStoredLang);
  const [data, setData] = useState<PlansLatest>(initialPlans);
  const [fetchError, setFetchError] = useState(false);
  const [tab, setTab] = useState<ViewTab>(initialState.tab);
  const [mode, setMode] = useState<SelectionMode>(initialState.mode);
  const [metric, setMetric] = useState<CompareMetric>(initialState.metric);
  const [cutlineRatio, setCutlineRatio] = useState<number>(initialState.cutlineRatio);
  const [billing, setBilling] = useState<BillingPeriod>(initialState.billing);
  const [activePresetId, setActivePresetId] = useState<string>(initialState.presetId);
  const [task, setTask] = useState<TaskConfig>(initialState.task);
  const [decisionToolsOpen, setDecisionToolsOpen] = useState(false);
  const viewKey = [tab, mode, metric, billing, activePresetId].join('|');
  const initialUrlSync = useRef(true);
  const previousViewKey = useRef(viewKey);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('aiplanpick-lang', lang);
    } catch {
      // ignore storage errors
    }
    if (lang === 'ko' && !document.getElementById('pretendard-font')) {
      const link = document.createElement('link');
      link.id = 'pretendard-font';
      link.rel = 'stylesheet';
      link.href =
        'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
      document.head.appendChild(link);
    }
  }, [lang]);

  // Always revalidate the latest static JSON via HTTP ETag, with a bounded request.
  const bundledUpdatedAt = initialPlans.updatedAt;
  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), DATA_FETCH_TIMEOUT_MS);
    let cancelled = false;

    setFetchError(false);
    fetch('/data/plans-latest.json', { cache: 'no-cache', signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (cancelled) return;
        const parsed = PlansLatestSchema.safeParse(json);
        if (!parsed.success) {
          setFetchError(true);
          return;
        }
        if (Date.parse(parsed.data.updatedAt) >= Date.parse(bundledUpdatedAt)) {
          setData(parsed.data);
        }
      })
      .catch(() => {
        // Keep the bundled snapshot when offline, timed out or aborted, and surface the state.
        if (!cancelled) setFetchError(true);
      })
      .finally(() => window.clearTimeout(timeoutId));

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [bundledUpdatedAt]);

  const activePreset = PRESETS.find((p) => p.id === activePresetId) ?? PRESETS[0];
  const isCustomized = isTaskCustomized(task, activePreset);

  // Normalize popstate URLs before React state updates so the sync effect never
  // pushes a second entry while restoring browser navigation.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const next = readUrlState();
      const nextUrl = makeUrl(next, window.location.pathname, window.location.hash);
      const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextUrl !== currentUrl) window.history.replaceState(null, '', nextUrl);
      setTab(next.tab);
      setMode(next.mode);
      setMetric(next.metric);
      setCutlineRatio(next.cutlineRatio);
      setBilling(next.billing);
      setActivePresetId(next.presetId);
      setTask(next.task);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Initial and continuous workload changes replace the current entry. Discrete
  // view changes push an entry so browser Back/Forward restores the prior view.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const state: UrlState = {
      tab,
      mode,
      metric,
      cutlineRatio,
      billing,
      presetId: activePresetId,
      task,
    };
    const nextUrl = makeUrl(state, window.location.pathname, window.location.hash);
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const viewChanged = previousViewKey.current !== viewKey;
    previousViewKey.current = viewKey;

    if (nextUrl === currentUrl) {
      initialUrlSync.current = false;
      return;
    }
    const shouldReplace = initialUrlSync.current || !viewChanged;
    initialUrlSync.current = false;
    if (shouldReplace) window.history.replaceState(null, '', nextUrl);
    else window.history.pushState(null, '', nextUrl);
  }, [tab, mode, metric, billing, activePresetId, cutlineRatio, task, viewKey]);

  const handlePresetSelect = (preset: TaskPreset) => {
    setActivePresetId(preset.id);
    setTask({
      inputTokens: preset.inputTokens,
      cacheHitRate: preset.cacheHitRate,
      outputTokens: preset.outputTokens,
    });
  };

  const handleResetCustom = () => {
    setTask({
      inputTokens: activePreset.inputTokens,
      cacheHitRate: activePreset.cacheHitRate,
      outputTokens: activePreset.outputTokens,
    });
  };

  const rows = useMemo(
    () =>
      computeComparisonRows(data.plans, {
        tab,
        mode,
        metric,
        task,
        cutlineRatio,
        billing,
      }),
    [data.plans, tab, mode, metric, task, cutlineRatio, billing]
  );

  const cutlineScore = rows[0]?.cutlineScore ?? 0;

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#comparison-table"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:min-h-11 focus:rounded-[10px] focus:bg-[var(--bg-surface)] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--text-primary)] focus:shadow-md"
      >
        {t.skipToTable}
      </a>

      <Header lang={lang} onLangChange={setLang} t={t} />

      <main className="mx-auto w-full min-w-0 max-w-[72rem] flex-1 space-y-6 px-4 py-6 sm:px-6">
        {fetchError && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[10px] border px-4 py-2.5 text-[13px] font-medium"
            style={{
              backgroundColor: 'var(--warn-bg)',
              color: 'var(--warn-text)',
              borderColor: 'var(--warn-text)',
            }}
          >
            {t.fetchErrorBanner}
          </div>
        )}

        <ControlBar
          lang={lang}
          t={t}
          tab={tab}
          onTabChange={setTab}
          mode={mode}
          onModeChange={setMode}
          metric={metric}
          onMetricChange={setMetric}
          billing={billing}
          onBillingChange={setBilling}
          onWorstCase={() => setTask((prev) => ({ ...prev, cacheHitRate: 0.5 }))}
          cutlineRatio={cutlineRatio}
          cutlineScore={cutlineScore}
          onCutlineRatioChange={setCutlineRatio}
          presets={PRESETS}
          activePresetId={activePresetId}
          onPresetSelect={handlePresetSelect}
          task={task}
          onTaskChange={setTask}
          isCustomized={isCustomized}
          onResetCustom={handleResetCustom}
        />

        <ComparisonTable
          rows={rows}
          activeTab={tab}
          mode={mode}
          metric={metric}
          lang={lang}
          t={t}
          updatedAt={data.updatedAt}
          onEmptyAction={() => setTab(tab === 'best-tier' ? '20' : 'best-tier')}
        />

        {/* Ad Slot 1: Below main comparison table, never above */}
        <AdSlot slotId="below-table" />

        <details
          open={decisionToolsOpen}
          onToggle={(e) => setDecisionToolsOpen(e.currentTarget.open)}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
        >
          <summary className="min-h-11 cursor-pointer text-[18px] font-bold text-[var(--text-primary)]">
            {t.decisionToolsTitle}
          </summary>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">{t.decisionToolsHint}</p>
          {decisionToolsOpen && (
            <Suspense
              fallback={<LoadingFallback label={t.loadingContent} className="mt-4 min-h-24" />}
            >
              <LazyDecisionTools
                rows={rows}
                plans={data.plans}
                task={task}
                mode={mode}
                metric={metric}
                cutlineRatio={cutlineRatio}
                billing={billing}
                t={t}
                updatedAt={data.updatedAt}
                locale={toLocale(lang)}
              />
            </Suspense>
          )}
        </details>

        <Suspense fallback={<LoadingFallback label={t.loadingContent} className="min-h-48" />}>
          <LazyInfoSections
            lang={lang}
            t={t}
            task={task}
            presets={PRESETS}
            updatedAt={data.updatedAt}
            dataHealth={data.dataHealth}
            sources={data.sources}
            measuredBasis={data.measuredBasis}
            fetchError={fetchError}
          />
        </Suspense>

        {/* Ad Slot 2: Between FAQ and Footer */}
        <AdSlot slotId="above-footer" />
      </main>

      <Footer t={t} sources={data.sources} />
    </div>
  );
}

function LoadingFallback({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-muted)] ${className}`}
    >
      {label}
    </div>
  );
}

function DataFallback() {
  const t = TRANSLATIONS[getStoredLang()];
  return (
    <div
      role="alert"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center"
    >
      <h1 className="text-[22px] font-extrabold text-[var(--text-primary)]">{t.dataErrorTitle}</h1>
      <p className="max-w-[60ch] text-sm text-[var(--text-muted)]">{t.dataErrorBody}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-11 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-winner)]"
      >
        {t.reloadAction}
      </button>
    </div>
  );
}
