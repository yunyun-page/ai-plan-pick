// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { AdSlot } from '../AdSlot.tsx';
import { ControlBar } from '../ControlBar.tsx';
import { DecisionTools } from '../DecisionTools.tsx';
import { ComparisonTable } from '../ComparisonTable.tsx';
import { ErrorBoundary } from '../ErrorBoundary.tsx';
import { TRANSLATIONS } from '../../lib/i18n.ts';
import { computeComparisonRows } from '../../lib/calculator.ts';
import plans from '../../data/plans-snapshot.json';
import type { PlansLatest } from '../../lib/types.ts';

const data = plans as PlansLatest;
const t = TRANSLATIONS.en;
const rows = computeComparisonRows(data.plans, {
  tab: '20',
  mode: 'balanced',
  task: { inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 },
});

describe('UI components', () => {
  afterEach(() => cleanup());

  it('hides ad slots until monetization is approved', () => {
    render(<AdSlot slotId="below-table" />);
    const slot = document.querySelector('[data-ad-slot="below-table"]');
    expect(slot).not.toBeNull();
    expect(slot?.hasAttribute('hidden')).toBe(true);
    expect(slot?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders billing toggle and worst-case button in ControlBar', () => {
    const onBillingChange = vi.fn();
    const onWorstCase = vi.fn();
    render(
      <ControlBar
        lang="en"
        t={t}
        tab="20"
        onTabChange={vi.fn()}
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
    fireEvent.click(screen.getByRole('button', { name: 'Annual' }));
    expect(onBillingChange).toHaveBeenCalledWith('annual');
    fireEvent.click(screen.getByTitle('50% cache (worst case)'));
    expect(onWorstCase).toHaveBeenCalledOnce();
  });

  it('computes keep/cancel/test-first verdicts locally', () => {
    render(
      <DecisionTools
        rows={rows}
        plans={data.plans}
        task={{ inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 }}
        mode="sota"
        metric="tasks"
        cutlineRatio={0.9}
        billing="monthly"
        t={t}
        updatedAt={data.updatedAt}
        locale="en-US"
      />
    );
    expect(screen.getByText(`${t.keepCancelVerdict}: ${t.verdictKeep}`)).toBeTruthy();
    expect(document.body.textContent).toContain('100,000k tokens');
    fireEvent.click(screen.getByLabelText(t.keepCancelCheaper));
    expect(screen.getByText(`${t.keepCancelVerdict}: ${t.verdictCancel}`)).toBeTruthy();
    fireEvent.click(screen.getByLabelText(t.keepCancelCore));
    expect(screen.getByText(`${t.keepCancelVerdict}: ${t.verdictTest}`)).toBeTruthy();
  });

  it('recommends across all price tiers in QuickFinder regardless of the active table rows', () => {
    render(
      <DecisionTools
        rows={rows}
        plans={data.plans}
        task={{ inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 }}
        mode="sota"
        metric="tasks"
        cutlineRatio={0.9}
        billing="monthly"
        t={t}
        updatedAt={data.updatedAt}
        locale="en-US"
      />
    );
    const budgetSlider = screen.getByLabelText(t.quickFinderBudget);
    fireEvent.change(budgetSlider, { target: { value: '150' } });
    expect(document.body.textContent).toMatch(
      new RegExp(`${t.quickFinderMatch}: (Claude Max 5x|ChatGPT Pro 5x)`)
    );

    fireEvent.change(budgetSlider, { target: { value: '10' } });
    expect(screen.getByText(t.quickFinderNone)).toBeTruthy();
  });

  it('updates the break-even verdict across low and high monthly token usage', () => {
    render(
      <DecisionTools
        rows={rows}
        plans={data.plans}
        task={{ inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 }}
        mode="sota"
        metric="tasks"
        cutlineRatio={0.9}
        billing="monthly"
        t={t}
        updatedAt={data.updatedAt}
        locale="en-US"
      />
    );
    fireEvent.change(screen.getByLabelText(t.breakEvenTokens), { target: { value: '1' } });
    expect(screen.getByText(t.breakEvenApi)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(t.breakEvenTokens), { target: { value: '2000' } });
    expect(screen.getByText(t.breakEvenSubscription)).toBeTruthy();
  });

  it('shows stale badges on rows whose multiplier exceeds 30 days', () => {
    render(
      <ComparisonTable
        rows={rows}
        activeTab="20"
        mode="balanced"
        metric="tasks"
        lang="en"
        t={t}
        updatedAt="2026-12-26T00:00:00.000Z"
      />
    );
    const staleBadges = document.querySelectorAll('.stale-badge');
    expect(staleBadges.length).toBeGreaterThan(0);
    expect(staleBadges[0].textContent).toContain('Stale');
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
