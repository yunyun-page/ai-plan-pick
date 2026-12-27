import { useMemo, useState } from 'react';
import {
  computeComparisonRows,
  effectivePriceUsd,
  calculateTaskCost,
  type ComparisonRow,
} from '../lib/calculator.ts';
import type { Translations } from '../lib/i18n.ts';
import type {
  BillingPeriod,
  CompareMetric,
  PlanEntry,
  SelectionMode,
  TaskConfig,
  TierBucket,
} from '../lib/types.ts';

interface DecisionToolsProps {
  rows: ComparisonRow[];
  plans: PlanEntry[];
  task: TaskConfig;
  mode: SelectionMode;
  metric: CompareMetric;
  cutlineRatio: number;
  billing: BillingPeriod;
  t: Translations;
  updatedAt: string;
  locale: string;
}

type Verdict = 'keep' | 'downgrade' | 'cancel' | 'test';

export function DecisionTools({
  rows,
  plans,
  task,
  mode,
  metric,
  cutlineRatio,
  billing,
  t,
  updatedAt,
  locale,
}: DecisionToolsProps) {
  const allTierRows = useMemo(() => {
    const buckets = Array.from(
      new Set(
        plans
          .map((p) => p.tierBucket)
          .filter((b): b is Exclude<TierBucket, 'other'> => b !== 'other')
      )
    );
    const byPlanId = new Map<string, ComparisonRow>();
    for (const tab of buckets) {
      for (const row of computeComparisonRows(plans, { tab, mode, metric, task, cutlineRatio, billing })) {
        byPlanId.set(row.planId, row);
      }
    }
    return Array.from(byPlanId.values());
  }, [plans, mode, metric, task, cutlineRatio, billing]);

  return (
    <details className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
      <summary className="cursor-pointer text-[18px] font-bold text-[var(--text-primary)]">
        {t.decisionToolsTitle}
      </summary>
      <p className="mt-1 text-[13px] text-[var(--text-muted)]">{t.decisionToolsHint}</p>
      <div className="mt-4 grid gap-5 lg:grid-cols-3">
        <QuickFinder rows={allTierRows} metric={metric} billing={billing} t={t} locale={locale} />
        <KeepCancel plans={plans} billing={billing} t={t} updatedAt={updatedAt} />
        <BreakEven rows={rows} task={task} billing={billing} t={t} locale={locale} />
      </div>
    </details>
  );
}

function QuickFinder({
  rows,
  metric,
  billing,
  t,
  locale,
}: Pick<DecisionToolsProps, 'rows' | 'metric' | 'billing' | 't' | 'locale'>) {
  const maxPrice = Math.max(300, ...rows.map((r) => r.priceUsd));
  const [budget, setBudget] = useState(25);
  const match = useMemo(
    () =>
      rows
        .filter((r) => r.priceUsd <= budget)
        .sort((a, b) => {
          if (a.belowCutline !== b.belowCutline) return a.belowCutline ? 1 : -1;
          const volA = metric === 'api-value' ? a.model.multiplier : a.monthlyTasks;
          const volB = metric === 'api-value' ? b.model.multiplier : b.monthlyTasks;
          if (volB !== volA) return volB - volA;
          return b.model.score - a.model.score || a.priceUsd - b.priceUsd;
        })[0],
    [rows, budget, metric]
  );

  return (
    <section className="space-y-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
      <h3 className="text-[15px] font-bold text-[var(--text-primary)]">{t.quickFinderTitle}</h3>
      <label className="block space-y-1.5 text-[13px]">
        <span className="flex items-center justify-between">
          <span className="text-[var(--text-muted)]">{t.quickFinderBudget}</span>
          <span className="tabular-nums font-bold text-[var(--text-primary)]">
            ${budget.toLocaleString(locale)}
          </span>
        </span>
        <input
          type="range"
          aria-label={t.quickFinderBudget}
          min={0}
          max={maxPrice}
          step={5}
          value={Math.min(budget, maxPrice)}
          onChange={(e) => setBudget(Number(e.target.value))}
          className="w-full cursor-pointer"
        />
      </label>
      <div className="text-[13px]" aria-live="polite">
        {match ? (
          <span className="font-semibold text-[var(--accent-winner-deep)]">
            {t.quickFinderMatch}: {match.planName} · ${match.priceUsd}
            {billing === 'annual' ? t.perYearMonth : t.perMonth} ·{' '}
            {metric === 'api-value'
              ? `×${match.model.multiplier.toFixed(1)}`
              : t.approxTasks(match.displayMonthlyTasks.toLocaleString(locale))}
          </span>
        ) : (
          <span className="text-[var(--text-muted)]">{t.quickFinderNone}</span>
        )}
      </div>
    </section>
  );
}

function KeepCancel({
  plans,
  billing,
  t,
  updatedAt,
}: Pick<DecisionToolsProps, 'plans' | 'billing' | 't' | 'updatedAt'>) {
  const [planId, setPlanId] = useState(plans[0]?.id ?? '');
  const [core, setCore] = useState(true);
  const [bundle, setBundle] = useState(false);
  const [savedWork, setSavedWork] = useState(false);
  const [cheaper, setCheaper] = useState(false);

  const plan = plans.find((p) => p.id === planId);
  const verdict: Verdict = !core
    ? 'test'
    : bundle || savedWork
      ? 'keep'
      : cheaper
        ? 'cancel'
        : plan !== undefined &&
            plans.some(
              (p) =>
                p.providerId === plan.providerId &&
                effectivePriceUsd(p, billing) < effectivePriceUsd(plan, billing)
            )
          ? 'downgrade'
          : 'keep';
  const verdictText: Record<Verdict, string> = {
    keep: t.verdictKeep,
    downgrade: t.verdictDowngrade,
    cancel: t.verdictCancel,
    test: t.verdictTest,
  };

  return (
    <section className="space-y-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
      <h3 className="text-[15px] font-bold text-[var(--text-primary)]">{t.keepCancelTitle}</h3>
      <label className="block text-[13px]">
        <span className="text-[var(--text-muted)]">{t.keepCancelPlan}</span>
        <select
          value={planId}
          onChange={(e) => setPlanId(e.target.value)}
          className="mt-1 min-h-10 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-[var(--text-primary)]"
        >
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · ${effectivePriceUsd(p, billing)}
            </option>
          ))}
        </select>
      </label>
      {[
        { label: t.keepCancelCore, value: core, set: setCore },
        { label: t.keepCancelBundle, value: bundle, set: setBundle },
        { label: t.keepCancelSavedWork, value: savedWork, set: setSavedWork },
        { label: t.keepCancelCheaper, value: cheaper, set: setCheaper },
      ].map((item) => (
        <label key={item.label} className="flex min-h-10 items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            checked={item.value}
            onChange={(e) => item.set(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent-winner)]"
          />
          <span className="text-[var(--text-primary)]">{item.label}</span>
        </label>
      ))}
      <p className="text-[13px] font-bold text-[var(--accent-winner-deep)]" aria-live="polite">
        {t.keepCancelVerdict}: {verdictText[verdict]}
      </p>
      <p className="text-[11px] text-[var(--text-muted)]">
        {t.keepCancelSource} {updatedAt.slice(0, 10)}
      </p>
    </section>
  );
}

function BreakEven({
  rows,
  task,
  billing,
  t,
  locale,
}: Pick<DecisionToolsProps, 'rows' | 'task' | 'billing' | 't' | 'locale'>) {
  const [monthlyTokensM, setMonthlyTokensM] = useState(100);
  const row = rows[0];
  const totalTaskTokens = Math.max(1, task.inputTokens + task.outputTokens);
  const taskCost = row ? calculateTaskCost(row.model, task) : 0;
  const apiCostUsd = row ? (monthlyTokensM * 1_000_000 / totalTaskTokens) * taskCost : 0;
  const subscriptionUsd = row?.priceUsd ?? 0;
  const cheaperIsSub = apiCostUsd >= subscriptionUsd;

  return (
    <section className="space-y-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
      <h3 className="text-[15px] font-bold text-[var(--text-primary)]">{t.breakEvenTitle}</h3>
      <label className="block space-y-1.5 text-[13px]">
        <span className="flex items-center justify-between">
          <span className="text-[var(--text-muted)]">{t.breakEvenTokens}</span>
          <span className="tabular-nums font-bold text-[var(--text-primary)]">
            {monthlyTokensM}M
          </span>
        </span>
        <input
          type="range"
          aria-label={t.breakEvenTokens}
          min={1}
          max={2000}
          step={1}
          value={monthlyTokensM}
          onChange={(e) => setMonthlyTokensM(Number(e.target.value))}
          className="w-full cursor-pointer"
        />
      </label>
      <p className="tabular-nums text-[13px] text-[var(--text-muted)]">
        {t.breakEvenVsApi(row ? `${row.planName} ($${subscriptionUsd})` : '-', apiCostUsd.toFixed(2))}
      </p>
      <p className="text-[13px] font-bold text-[var(--accent-winner-deep)]" aria-live="polite">
        {cheaperIsSub ? t.breakEvenSubscription : t.breakEvenApi}
      </p>
      <p className="text-[11px] text-[var(--text-muted)]">
        {billing === 'annual' ? t.billingAnnual : t.billingMonthly} ·{' '}
        {t.breakEvenTokensCount(Math.round(monthlyTokensM * 1000).toLocaleString(locale))}
      </p>
    </section>
  );
}
