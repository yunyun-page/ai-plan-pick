import { useEffect, useRef, useState } from 'react';
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  CACHE_RATE_RANGE,
  CUTLINE_MAX_PERCENT,
  CUTLINE_MIN_PERCENT,
  INPUT_TOKENS_RANGE,
  OUTPUT_TOKENS_RANGE,
  VIEW_TABS,
} from '../lib/constants.ts';
import type {
  BillingPeriod,
  CompareMetric,
  Lang,
  SelectionMode,
  TaskConfig,
  TaskPreset,
  ViewTab,
} from '../lib/types.ts';
import { toLocale, type Translations } from '../lib/i18n.ts';

interface ControlBarProps {
  lang: Lang;
  t: Translations;
  tab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
  mode: SelectionMode;
  onModeChange: (mode: SelectionMode) => void;
  metric: CompareMetric;
  onMetricChange: (metric: CompareMetric) => void;
  billing: BillingPeriod;
  onBillingChange: (billing: BillingPeriod) => void;
  onWorstCase: () => void;
  cutlineRatio: number;
  cutlineScore: number;
  onCutlineRatioChange: (ratio: number) => void;
  presets: TaskPreset[];
  activePresetId: string;
  onPresetSelect: (preset: TaskPreset) => void;
  task: TaskConfig;
  onTaskChange: (next: TaskConfig) => void;
  isCustomized: boolean;
  onResetCustom: () => void;
}

const DESKTOP_MQ = '(min-width: 768px)';

export function ControlBar({
  lang,
  t,
  tab,
  onTabChange,
  mode,
  onModeChange,
  metric,
  onMetricChange,
  billing,
  onBillingChange,
  onWorstCase,
  cutlineRatio,
  cutlineScore,
  onCutlineRatioChange,
  presets,
  activePresetId,
  onPresetSelect,
  task,
  onTaskChange,
  isCustomized,
  onResetCustom,
}: ControlBarProps) {
  const locale = toLocale(lang);
  const [slidersOpen, setSlidersOpen] = useState(false);
  const [viewOptionsOpen, setViewOptionsOpen] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
    return window.matchMedia(DESKTOP_MQ).matches;
  });
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(DESKTOP_MQ);
    const sync = () => {
      if (mq.matches) setViewOptionsOpen(true);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % VIEW_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + VIEW_TABS.length) % VIEW_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = VIEW_TABS.length - 1;
    else return;

    e.preventDefault();
    onTabChange(VIEW_TABS[nextIdx]);
    tabRefs.current[nextIdx]?.focus();
  };

  const metricSummary = metric === 'tasks' ? t.metricTasks : t.metricApiValue;
  const modeSummary = mode === 'balanced' ? t.modeBalanced : t.modeSota;
  const billingSummary = billing === 'monthly' ? t.billingMonthly : t.billingAnnual;
  const modeHint = mode === 'balanced' ? t.modeBalancedHint : t.modeSotaHint;

  return (
    <section aria-label={t.budgetLabel} className="space-y-3.5">
      {/* Row 1: Budget Tabs + Metric & Mode Toggles */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div role="tablist" aria-label={t.budgetLabel} className="budget-tablist">
          {VIEW_TABS.map((tabKey, idx) => {
            const selected = tab === tabKey;
            return (
              <button
                key={tabKey}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${tabKey}`}
                aria-selected={selected}
                aria-controls="comparison-table"
                tabIndex={selected ? 0 : -1}
                onClick={() => onTabChange(tabKey)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="budget-tab"
              >
                {t.tabs[tabKey]}
              </button>
            );
          })}
        </div>

        <details
          className="view-options-disclosure"
          open={viewOptionsOpen}
          onToggle={(e) => setViewOptionsOpen(e.currentTarget.open)}
        >
          <summary className="view-options-summary">
            <span className="view-options-summary-label">{t.viewOptionsLabel}</span>
            <span className="view-options-summary-values">
              {metricSummary} · {modeSummary} · {billingSummary}
            </span>
            <ChevronDown className="view-options-chevron h-4 w-4 shrink-0" aria-hidden="true" />
          </summary>

          <div className="view-options-panel control-segs flex flex-wrap items-center gap-2.5">
            {/* Metric Toggle: Monthly Tasks vs API Value / $1 */}
            <div className="seg-group" role="group" aria-label={t.metricLabel}>
              <button
                type="button"
                onClick={() => onMetricChange('tasks')}
                aria-pressed={metric === 'tasks'}
                className="seg-btn"
              >
                {t.metricTasks}
              </button>
              <button
                type="button"
                onClick={() => onMetricChange('api-value')}
                aria-pressed={metric === 'api-value'}
                className="seg-btn"
              >
                {t.metricApiValue}
              </button>
            </div>

            {/* Selection Mode Toggle: Balanced (default) vs SOTA (Pareto top) */}
            <div className="mode-control min-w-0 space-y-1.5">
              <div
                className="seg-group"
                role="group"
                aria-label={t.modeLabel}
                aria-describedby="mode-hint"
              >
                <button
                  type="button"
                  onClick={() => onModeChange('balanced')}
                  aria-pressed={mode === 'balanced'}
                  className="seg-btn"
                >
                  {t.modeBalanced}
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('sota')}
                  aria-pressed={mode === 'sota'}
                  className="seg-btn"
                >
                  {t.modeSota}
                </button>
              </div>
              <p id="mode-hint" className="mode-hint text-xs leading-4 text-[var(--text-muted)]">
                {modeHint}
              </p>
            </div>

            {/* Billing period toggle: verified annual prices only */}
            <div className="seg-group" role="group" aria-label={t.billingLabel}>
              <button
                type="button"
                onClick={() => onBillingChange('monthly')}
                aria-pressed={billing === 'monthly'}
                className="seg-btn"
              >
                {t.billingMonthly}
              </button>
              <button
                type="button"
                onClick={() => onBillingChange('annual')}
                aria-pressed={billing === 'annual'}
                className="seg-btn"
              >
                {t.billingAnnual}
              </button>
            </div>
          </div>
        </details>
      </div>

      {/* Inline Cutline Slider when Balanced mode is active */}
      {mode === 'balanced' && (
        <div className="cutline-strip flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-[13px]">
          <div className="cutline-main flex flex-wrap items-center gap-3">
            <label
              htmlFor="cutline-slider"
              className="cutline-label text-xs font-bold uppercase tracking-[0.04em] text-[var(--text-muted)]"
            >
              {t.cutlineLabel}
            </label>
            <input
              id="cutline-slider"
              type="range"
              min={CUTLINE_MIN_PERCENT}
              max={CUTLINE_MAX_PERCENT}
              step={1}
              value={Math.round(cutlineRatio * 100)}
              onChange={(e) => onCutlineRatioChange(Number(e.target.value) / 100)}
              aria-describedby="cutline-readout cutline-hint"
              className="w-40 cursor-pointer sm:w-52"
            />
            <span
              id="cutline-readout"
              className="cutline-readout tabular-nums font-semibold text-[var(--text-primary)]"
            >
              ≥ {Math.round(cutlineRatio * 100)}%
              {cutlineScore > 0 ? ` (${cutlineScore.toFixed(1)}+)` : ''}
            </span>
          </div>
          <p id="cutline-hint" className="cutline-hint text-xs text-[var(--text-muted)]">
            {t.cutlineHint}
          </p>
        </div>
      )}
      {mode === 'sota' && <p className="text-xs text-[var(--text-muted)]">{t.sotaCutlineNote}</p>}

      {/* Row 2: Task Presets + Collapsible Custom Token Sliders (for Monthly Tasks metric) */}
      {metric === 'tasks' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              className="flex min-w-0 flex-wrap items-center gap-2"
              role="group"
              aria-label={t.presetLabel}
            >
              {presets.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onPresetSelect(preset)}
                    aria-pressed={active}
                    title={preset.description[lang]}
                    className={`inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer sm:min-h-9 ${
                      active
                        ? 'border-[var(--accent-winner)] bg-[var(--accent-winner-bg)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {preset.label[lang]}
                  </button>
                );
              })}
            </div>

            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
              {isCustomized && (
                <button
                  type="button"
                  onClick={onResetCustom}
                  className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer sm:min-h-9"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.resetPreset}
                </button>
              )}
              <button
                type="button"
                onClick={onWorstCase}
                title={t.worstCaseButton}
                aria-label={t.worstCaseButton}
                className="inline-flex min-h-11 items-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-primary)] cursor-pointer sm:min-h-9"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => setSlidersOpen((o) => !o)}
                aria-expanded={slidersOpen}
                aria-controls="custom-tokens-panel"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--text-primary)] cursor-pointer sm:min-h-9"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.customizeTokens}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${slidersOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {slidersOpen && (
            <div
              id="custom-tokens-panel"
              className="grid gap-5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3 sm:p-5"
            >
              <label className="block space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[var(--text-muted)]">{t.inputTokens}</span>
                  <span className="tabular-nums font-bold text-[var(--text-primary)]">
                    {task.inputTokens.toLocaleString(locale)}
                  </span>
                </div>
                <input
                  type="range"
                  min={INPUT_TOKENS_RANGE.min}
                  max={INPUT_TOKENS_RANGE.max}
                  step={INPUT_TOKENS_RANGE.step}
                  value={task.inputTokens}
                  onChange={(e) => onTaskChange({ ...task, inputTokens: Number(e.target.value) })}
                  className="w-full cursor-pointer"
                />
              </label>

              <label className="block space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[var(--text-muted)]">{t.cacheHitRate}</span>
                  <span className="tabular-nums font-bold text-[var(--text-primary)]">
                    {Math.round(task.cacheHitRate * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={CACHE_RATE_RANGE.min}
                  max={CACHE_RATE_RANGE.max}
                  step={CACHE_RATE_RANGE.step}
                  value={Math.round(task.cacheHitRate * 100)}
                  onChange={(e) =>
                    onTaskChange({ ...task, cacheHitRate: Number(e.target.value) / 100 })
                  }
                  className="w-full cursor-pointer"
                />
              </label>

              <label className="block space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[var(--text-muted)]">{t.outputTokens}</span>
                  <span className="tabular-nums font-bold text-[var(--text-primary)]">
                    {task.outputTokens.toLocaleString(locale)}
                  </span>
                </div>
                <input
                  type="range"
                  min={OUTPUT_TOKENS_RANGE.min}
                  max={OUTPUT_TOKENS_RANGE.max}
                  step={OUTPUT_TOKENS_RANGE.step}
                  value={task.outputTokens}
                  onChange={(e) => onTaskChange({ ...task, outputTokens: Number(e.target.value) })}
                  className="w-full cursor-pointer"
                />
              </label>
            </div>
          )}
        </>
      )}
    </section>
  );
}
