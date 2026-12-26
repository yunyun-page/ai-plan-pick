import { describe, expect, it } from 'vitest';
import {
  estimateCacheRatio,
  extractLitellmPrices,
  mergePlanData,
  parseAwesomeCodingPlanMarkdown,
  parseAwesomeIdePlanMarkdown,
} from '../lib/parsers.ts';
import { mergeAaScores, parseAaIndexJson } from '../lib/aa-index.ts';
import { effectivePriceUsd } from '../../src/lib/calculator.ts';
import type { OverridesFile, PlansLatest } from '../../src/lib/types.ts';

const THREE_WINDOW_MD = `
| 厂商 | 价格(mo) | 额度倍率(5h) | 额度倍率(w) | 额度倍率(mo) |
|---|---|---|---|---|
| [Claude Pro](https://claude.ai) (claude-opus-5.5 更新于 2026-11-24) | $20.00 | 1.9 | 11.9 | 47.6 |
`;

const IDE_MD = `
## AI IDE/Plugin Plan
| 厂商 | 价格(mo) | 官方说明 | 额度价值(mo)/Tokens | 额度倍率(mo) |
|---|---|---|---|---|
| [Cursor Pro](https://cursor.com/pricing) | $20.00 | Usage-based | >=$20 | >=1 |
`;

const OVERRIDES: OverridesFile = {
  providers: [{ id: 'anthropic', name: 'Anthropic', color: '#D97757' }],
  measuredBasis: {
    source: 'Wokey',
    observedAt: '2026-12-21',
    cacheReadShare: 0.92,
    window: 'weekly',
    note: 'test',
  },
  plans: [
    {
      id: 'anthropic-pro-20',
      providerId: 'anthropic',
      name: 'Claude Pro',
      priceUsd: 20,
      annualPriceUsd: 17,
      tierRatioFrom: null,
      measuredMonthlyMultiplier: 46,
      models: [
        {
          id: 'claude-opus-5-5',
          displayName: 'Claude Opus 5.5',
          priceKey: 'claude-opus-5-5',
          score: 59.1,
          scoreSource: 'curated',
          multiplierOverride: null,
          multiplierFallback: 47.6,
          multiplierRatio: 1,
          multiplierSource: 'community',
          matchTokens: ['Claude Pro'],
          fallbackPrice: { inputPer1M: 4, cachedInputPer1M: 0.2, outputPer1M: 20 },
        },
      ],
    },
    {
      id: 'anthropic-max-200',
      providerId: 'anthropic',
      name: 'Claude Max 20x',
      priceUsd: 200,
      tierRatioFrom: { planId: 'anthropic-pro-20', ratio: 20 },
      measuredMonthlyMultiplier: 44.3,
      models: [],
    },
  ],
};

describe('extended data pipeline', () => {
  it('estimates provider-specific cache discounts and parses reasoning price', () => {
    expect(estimateCacheRatio('claude-opus-5-5')).toBe(0.05);
    expect(estimateCacheRatio('grok-4.7')).toBe(0.25);
    expect(estimateCacheRatio('unknown-model')).toBe(0.1);

    const prices = extractLitellmPrices(
      {
        'claude-opus-5-5': {
          input_cost_per_token: 0.000004,
          output_cost_per_token: 0.00002,
          reasoning_cost_per_token: 0.00003,
        },
        'xai/grok-4.7': {
          input_cost_per_token: 0.000002,
          output_cost_per_token: 0.000006,
        },
      },
      ['claude-opus-5-5', 'xai/grok-4.7']
    );
    expect(prices['claude-opus-5-5'].cachedInputPer1M).toBe(0.2);
    expect(prices['claude-opus-5-5'].reasoningPer1M).toBe(30);
    expect(prices['claude-opus-5-5'].priceOrigin).toBe('litellm-estimated-cache');
    expect(prices['xai/grok-4.7'].cachedInputPer1M).toBe(0.5);
  });

  it('captures 5h/weekly/monthly windows, upstream dates and IDE plan rows', () => {
    const parsed = parseAwesomeCodingPlanMarkdown(THREE_WINDOW_MD);
    expect(parsed.rows[0].windows).toEqual({ h5: 1.9, weekly: 11.9, monthly: 47.6 });
    expect(parsed.rows[0].upstreamUpdatedAt).toBe('2026-11-24');
    expect(parseAwesomeIdePlanMarkdown(IDE_MD)[0].cleanName).toContain('Cursor Pro');
    expect(parseAwesomeIdePlanMarkdown(THREE_WINDOW_MD)).toEqual([]);
  });

  it('replaces marketing tier ratios with measured monthly multiples', () => {
    const merged = mergePlanData({
      overrides: OVERRIDES,
      litellmPrices: {},
      parsedRows: parseAwesomeCodingPlanMarkdown(THREE_WINDOW_MD).rows,
      previousPlans: null,
      nowIso: '2026-12-26T00:00:00.000Z',
      pricesFetchOk: false,
      multipliersFetchOk: true,
    });
    const pro = merged.plans.find((p) => p.id === 'anthropic-pro-20')!;
    const ultra = merged.plans.find((p) => p.id === 'anthropic-max-200')!;
    expect(pro.models[0].multiplier).toBe(46);
    expect(pro.models[0].lastVerifiedAt).toBe('2026-12-21');
    expect(pro.models[0].windows).toBeUndefined();
    expect(ultra.models[0].multiplier).toBe(44.3);
    expect(ultra.models[0].windows).toBeUndefined();
    expect(ultra.models[0].multiplierOrigin).toBe('override');
    expect(effectivePriceUsd(pro, 'annual')).toBe(17);
    expect(effectivePriceUsd(pro, 'monthly')).toBe(20);
  });

  it('merges optional AA index scores with provenance metadata', () => {
    const base = mergePlanData({
      overrides: OVERRIDES,
      litellmPrices: {},
      parsedRows: [],
      previousPlans: null,
      nowIso: '2026-12-26T00:00:00.000Z',
      pricesFetchOk: false,
      multipliersFetchOk: false,
    });
    const scores = parseAaIndexJson({
      version: 'v5.1.1',
      updatedAt: '2026-12-26',
      models: [{ id: 'claude-opus-5-5', score: 65, effort: 'max' }],
    });
    const merged: PlansLatest = mergeAaScores(base, scores);
    expect(merged.plans[0].models[0].score).toBe(65);
    expect(merged.plans[0].models[0].scoreVersion).toBe('v5.1.1');
    expect(merged.plans[0].models[0].scoreSource).toBe('Artificial Analysis Intelligence Index');
  });

  it('rejects AA payloads without the approved version and verification date', () => {
    expect(
      parseAaIndexJson({
        version: 'v5.0.0',
        updatedAt: '2026-12-26',
        models: [{ id: 'claude-opus-5-5', score: 65 }],
      })
    ).toEqual([]);
    expect(parseAaIndexJson({ models: [{ id: 'claude-opus-5-5', score: 65 }] })).toEqual([]);
    expect(
      parseAaIndexJson({ version: 'v5.1.1', updatedAt: 'not-a-date', models: [] })
    ).toEqual([]);
  });
});
