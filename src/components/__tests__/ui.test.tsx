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
