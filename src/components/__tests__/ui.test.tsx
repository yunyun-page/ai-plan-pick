// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ControlBar } from '../ControlBar.tsx';
import { DecisionTools } from '../DecisionTools.tsx';
import { ComparisonTable } from '../ComparisonTable.tsx';
import { ErrorBoundary } from '../ErrorBoundary.tsx';
import { TRANSLATIONS } from '../../lib/i18n.ts';
import { computeComparisonRows } from '../../lib/calculator.ts';
import type { PlanEntry } from '../../lib/types.ts';

const FIXTURE_UPDATED_AT = '2026-12-26T00:00:00.000Z';

const FIXTURE_PLANS: PlanEntry[] = [
  {
    id: 'alpha-pro-20',
    providerId: 'alpha',
    providerName: 'Alpha AI',
    providerColor: '#10A37F',
    name: 'Alpha Pro',
    priceUsd: 20,
    annualPriceUsd: 17,
    tierBucket: '20',
    models: [
      {
        id: 'alpha-flagship',
        displayName: 'Alpha Flagship',
        score: 64,
        inputPer1M: 4,
        cachedInputPer1M: 0.2,
        outputPer1M: 20,
        multiplier: 40,
        multiplierOrigin: 'override',
        priceOrigin: 'litellm',
        lastVerifiedAt: '2026-12-21',
      },
      {
        id: 'alpha-fast',
        displayName: 'Alpha Fast',
        score: 58,
        inputPer1M: 1,
        cachedInputPer1M: 0.05,
        outputPer1M: 5,
        multiplier: 30,
        multiplierOrigin: 'override',
        priceOrigin: 'litellm',
        lastVerifiedAt: '2026-12-21',
      },
    ],
  },
  {
    id: 'alpha-max-100',
    providerId: 'alpha',
    providerName: 'Alpha AI',
    providerColor: '#10A37F',
    name: 'Alpha Max 5x',
    priceUsd: 100,
    tierBucket: '100',
    models: [
      {
        id: 'alpha-flagship',
        displayName: 'Alpha Flagship',
        score: 64,
        inputPer1M: 4,
        cachedInputPer1M: 0.2,
        outputPer1M: 20,
        multiplier: 45,
        multiplierOrigin: 'override',
        priceOrigin: 'litellm',
        lastVerifiedAt: '2026-12-21',
      },
    ],
  },
  {
    id: 'beta-pro-20',
    providerId: 'beta',
    providerName: 'Beta AI',
    providerColor: '#4285F4',
    name: 'Beta Pro',
    priceUsd: 20,
    tierBucket: '20',
    models: [
      {
        id: 'beta-core',
        displayName: 'Beta Core',
        score: 60,
        inputPer1M: 3,
        cachedInputPer1M: 0.15,
        outputPer1M: 15,
        multiplier: 20,
        multiplierOrigin: 'community',
        priceOrigin: 'litellm',
        lastVerifiedAt: '2026-12-26',
        upstreamVerifiedAt: '2026-11-01',
      },
    ],
  },
  {
    id: 'gamma-pro-20',
    providerId: 'gamma',
    providerName: 'Gamma AI',
    providerColor: '#D97757',
    name: 'Gamma Pro',
    priceUsd: 20,
    tierBucket: '20',
    models: [
      {
        id: 'gamma-core',
        displayName: 'Gamma Core',
        score: 59,
        inputPer1M: 2,
        cachedInputPer1M: 0.1,
        outputPer1M: 10,
        multiplier: 15,
        multiplierOrigin: 'fallback',
        priceOrigin: 'litellm',
      },
    ],
  },
];

const t = TRANSLATIONS.en;
const rows = computeComparisonRows(FIXTURE_PLANS, {
  tab: '20',
  mode: 'balanced',
  task: { inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 },
});

describe('UI components', () => {
  afterEach(() => cleanup());

  it('supports keyboard tab navigation, billing toggle, and worst-case action in ControlBar', () => {
    const onTabChange = vi.fn();
    const onBillingChange = vi.fn();
    const onWorstCase = vi.fn();
    render(
      <ControlBar
        lang="en"
        t={t}
        tab="20"
        onTabChange={onTabChange}
        mode="balanced"
        onModeChange={vi.fn()}
        metric="tasks"
        onMetricChange={vi.fn()}
        billing="monthly"
        onBillingChange={onBillingChange}
        onWorstCase={onWorstCase}
        cutlineRatio={0.9}
        cutlineScore={57.6}
        onCutlineRatioChange={vi.fn()}
        presets={[]}
        activePresetId="coding-agent"
        onPresetSelect={vi.fn()}
        task={{ inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 }}
        onTaskChange={vi.fn()}
        isCustomized={false}
        onResetCustom={vi.fn()}
      />
    );
    const tab20 = screen.getByRole('tab', { name: '$20' });
    fireEvent.keyDown(tab20, { key: 'ArrowRight' });
    expect(onTabChange).toHaveBeenCalledWith('100');
    fireEvent.keyDown(tab20, { key: 'End' });
    expect(onTabChange).toHaveBeenCalledWith('best-tier');
    fireEvent.keyDown(tab20, { key: 'Home' });
    expect(onTabChange).toHaveBeenCalledWith('20');

    fireEvent.click(screen.getByRole('button', { name: 'Annual' }));
    expect(onBillingChange).toHaveBeenCalledWith('annual');
    fireEvent.click(screen.getByTitle('50% cache (worst case)'));
    expect(onWorstCase).toHaveBeenCalledOnce();
  });

  it('computes keep/downgrade/cancel/test-first verdicts locally', () => {
    render(
      <DecisionTools
        rows={rows}
        plans={FIXTURE_PLANS}
        task={{ inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 }}
        mode="sota"
        metric="tasks"
        cutlineRatio={0.9}
        billing="monthly"
        t={t}
        updatedAt={FIXTURE_UPDATED_AT}
        locale="en-US"
      />
    );
    expect(screen.getByText(`${t.keepCancelVerdict}: ${t.verdictKeep}`)).toBeTruthy();
    expect(document.body.textContent).toContain('100,000k tokens');
    fireEvent.change(screen.getByLabelText(t.keepCancelPlan), { target: { value: 'alpha-max-100' } });
    expect(screen.getByText(`${t.keepCancelVerdict}: ${t.verdictDowngrade}`)).toBeTruthy();
    fireEvent.click(screen.getByLabelText(t.keepCancelCheaper));
    expect(screen.getByText(`${t.keepCancelVerdict}: ${t.verdictCancel}`)).toBeTruthy();
    fireEvent.click(screen.getByLabelText(t.keepCancelCore));
    expect(screen.getByText(`${t.keepCancelVerdict}: ${t.verdictTest}`)).toBeTruthy();
  });

  it('recommends across all price tiers in QuickFinder regardless of the active table rows', () => {
    render(
      <DecisionTools
        rows={rows}
        plans={FIXTURE_PLANS}
        task={{ inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 }}
        mode="sota"
        metric="tasks"
        cutlineRatio={0.9}
        billing="monthly"
        t={t}
        updatedAt={FIXTURE_UPDATED_AT}
        locale="en-US"
      />
    );
    const budgetSlider = screen.getByLabelText(t.quickFinderBudget);
    fireEvent.change(budgetSlider, { target: { value: '150' } });
    expect(document.body.textContent).toContain(`${t.quickFinderMatch}: Alpha Max 5x`);

    fireEvent.change(budgetSlider, { target: { value: '10' } });
    expect(screen.getByText(t.quickFinderNone)).toBeTruthy();
  });

  it('updates the break-even verdict across low and high monthly token usage', () => {
    render(
      <DecisionTools
        rows={rows}
        plans={FIXTURE_PLANS}
        task={{ inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 }}
        mode="sota"
        metric="tasks"
        cutlineRatio={0.9}
        billing="monthly"
        t={t}
        updatedAt={FIXTURE_UPDATED_AT}
        locale="en-US"
      />
    );
    fireEvent.change(screen.getByLabelText(t.breakEvenTokens), { target: { value: '1' } });
    expect(screen.getByText(t.breakEvenApi)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(t.breakEvenTokens), { target: { value: '2000' } });
    expect(screen.getByText(t.breakEvenSubscription)).toBeTruthy();
  });

  it('shows stale and unknown verification badges based on deterministic dates', () => {
    render(
      <ComparisonTable
        rows={rows}
        activeTab="20"
        mode="balanced"
        metric="tasks"
        lang="en"
        t={t}
        updatedAt={FIXTURE_UPDATED_AT}
      />
    );
    const staleBadges = document.querySelectorAll('.stale-badge');
    expect(staleBadges).toHaveLength(1);
    expect(staleBadges[0].textContent).toContain('Stale (55d)');
    expect(document.querySelectorAll('.unknown-date-badge')).toHaveLength(1);
  });

  it('expands Pareto frontier models without React key warnings', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ComparisonTable
        rows={rows}
        activeTab="20"
        mode="balanced"
        metric="tasks"
        lang="en"
        t={t}
        updatedAt={FIXTURE_UPDATED_AT}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: t.showModels(2) }));
    const paretoList = document.querySelector('.pareto-list');
    expect(paretoList?.textContent).toContain('Alpha Flagship');
    expect(paretoList?.textContent).toContain('Alpha Fast');
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('keeps the comparison anchor available in the empty state', () => {
    render(
      <ComparisonTable
        rows={[]}
        activeTab="20"
        mode="balanced"
        metric="tasks"
        lang="en"
        t={t}
      />
    );
    expect(document.getElementById('comparison-table')).not.toBeNull();
    expect(document.getElementById('comparison-table')?.getAttribute('tabindex')).toBe('-1');
  });

  it('offers a Best Tier empty-state action when provided', () => {
    const onEmptyAction = vi.fn();
    render(
      <ComparisonTable
        rows={[]}
        activeTab="20"
        mode="balanced"
        metric="tasks"
        lang="en"
        t={t}
        onEmptyAction={onEmptyAction}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: t.emptyStateActionBestTier }));
    expect(onEmptyAction).toHaveBeenCalledTimes(1);
  });

  it('catches render errors in ErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Boom = () => {
      throw new Error('boom');
    };
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByRole('alert').textContent).toContain('Something went wrong');
    spy.mockRestore();
  });
});
