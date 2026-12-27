import { describe, expect, it } from 'vitest';
import { hasMaterialDataChange, type MaterialDataDiffInput } from '../lib/diff.ts';
import type { IdePlansSnapshot, PlansLatest, PricesSnapshot } from '../../src/lib/types.ts';

function makePlans(overrides: Partial<PlansLatest> = {}): PlansLatest {
  return {
    schemaVersion: 1,
    updatedAt: '2026-12-26T03:00:00.000Z',
    sourceHash: 'a'.repeat(64),
    dataHealth: {
      pricesStatus: 'ok',
      multipliersStatus: 'ok',
      fallbackUsedCount: 0,
      staleMultiplierCount: 1,
    },
    sources: [
      {
        name: 'BerriAI/litellm',
        license: 'MIT',
        url: 'https://github.com/BerriAI/litellm',
        modified: true,
      },
    ],
    plans: [
      {
        id: 'p-community',
        providerId: 'prov',
        providerName: 'Provider',
        providerColor: '#111',
        name: 'Plan Community',
        priceUsd: 20,
        tierBucket: '20',
        models: [
          {
            id: 'm1',
            displayName: 'Model 1',
            score: 60,
            inputPer1M: 4,
            cachedInputPer1M: 0.2,
            outputPer1M: 20,
            multiplier: 20,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-26',
            upstreamVerifiedAt: '2026-11-01',
          },
        ],
      },
      {
        id: 'p-override',
        providerId: 'prov',
        providerName: 'Provider',
        providerColor: '#111',
        name: 'Plan Override',
        priceUsd: 20,
        tierBucket: '20',
        models: [
          {
            id: 'm2',
            displayName: 'Model 2',
            score: 64,
            inputPer1M: 8,
            cachedInputPer1M: 0.4,
            outputPer1M: 40,
            multiplier: 18,
            multiplierOrigin: 'override',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-21',
          },
        ],
      },
    ],
    ...overrides,
  };
}

function makePrices(overrides: Partial<PricesSnapshot> = {}): PricesSnapshot {
  return {
    updatedAt: '2026-12-26T03:00:00.000Z',
    source: 'BerriAI/litellm',
    license: 'MIT',
    models: {
      m1: { inputPer1M: 4, cachedInputPer1M: 0.2, outputPer1M: 20, priceOrigin: 'litellm' },
    },
    ...overrides,
  };
}

function makeIdePlans(overrides: Partial<IdePlansSnapshot> = {}): IdePlansSnapshot {
  return {
    updatedAt: '2026-12-26T03:00:00.000Z',
    source: 'mahonzhan/awesome-coding-plan',
    license: 'CC BY 4.0',
    sourceUrl: 'https://github.com/mahonzhan/awesome-coding-plan',
    note: 'reference',
    rows: [{ rawName: 'Cursor', cleanName: 'Cursor Pro', priceUsd: 20, multiplier: 1 }],
    ...overrides,
  };
}

function makeInput(overrides: Partial<MaterialDataDiffInput> = {}): MaterialDataDiffInput {
  const prevPlans = makePlans();
  const nextPlans = makePlans({
    updatedAt: '2026-12-27T03:00:00.000Z',
    plans: prevPlans.plans.map((p) =>
      p.id === 'p-community'
        ? {
            ...p,
            models: [{ ...p.models[0], lastVerifiedAt: '2026-12-27' }],
          }
        : p
    ),
  });
  return {
    previousPlans: prevPlans,
    nextPlans,
    previousPrices: makePrices(),
    nextPrices: makePrices({ updatedAt: '2026-12-27T03:00:00.000Z' }),
    previousIdePlans: makeIdePlans(),
    nextIdePlans: makeIdePlans({ updatedAt: '2026-12-27T03:00:00.000Z' }),
    snapshotMatchesLatest: true,
    reportsExist: true,
    ...overrides,
  };
}

describe('hasMaterialDataChange', () => {
  it('ignores updatedAt and community/scaled fetch dates when data is unchanged', () => {
    expect(hasMaterialDataChange(makeInput())).toBe(false);
  });

  it('detects missing previous artifacts, snapshot mismatch, or missing CSV reports', () => {
    expect(hasMaterialDataChange(makeInput({ previousPlans: null }))).toBe(true);
    expect(hasMaterialDataChange(makeInput({ previousPrices: null }))).toBe(true);
    expect(hasMaterialDataChange(makeInput({ previousIdePlans: null }))).toBe(true);
    expect(hasMaterialDataChange(makeInput({ snapshotMatchesLatest: false }))).toBe(true);
    expect(hasMaterialDataChange(makeInput({ reportsExist: false }))).toBe(true);
  });

  it('detects sourceHash, dataHealth, price, and IDE row changes', () => {
    expect(hasMaterialDataChange(makeInput({ nextPlans: makePlans({ sourceHash: 'b'.repeat(64) }) }))).toBe(true);
    expect(
      hasMaterialDataChange(
        makeInput({
          nextPlans: makePlans({
            dataHealth: {
              pricesStatus: 'ok',
              multipliersStatus: 'ok',
              fallbackUsedCount: 0,
              staleMultiplierCount: 2,
            },
          }),
        })
      )
    ).toBe(true);
    expect(
      hasMaterialDataChange(
        makeInput({
          nextPrices: makePrices({
            models: {
              m1: { inputPer1M: 5, cachedInputPer1M: 0.2, outputPer1M: 20, priceOrigin: 'litellm' },
            },
          }),
        })
      )
    ).toBe(true);
    expect(
      hasMaterialDataChange(
        makeInput({
          nextIdePlans: makeIdePlans({
            rows: [{ rawName: 'Cursor', cleanName: 'Cursor Pro', priceUsd: 20, multiplier: 2 }],
          }),
        })
      )
    ).toBe(true);
  });

  it('detects upstreamVerifiedAt changes and override lastVerifiedAt changes', () => {
    const base = makePlans();
    const upstreamChanged = makePlans({
      plans: base.plans.map((p) =>
        p.id === 'p-community'
          ? { ...p, models: [{ ...p.models[0], upstreamVerifiedAt: '2026-12-20' }] }
          : p
      ),
    });
    expect(hasMaterialDataChange(makeInput({ nextPlans: upstreamChanged }))).toBe(true);

    const overrideDateChanged = makePlans({
      plans: base.plans.map((p) =>
        p.id === 'p-override'
          ? { ...p, models: [{ ...p.models[0], lastVerifiedAt: '2026-12-27' }] }
          : p
      ),
    });
    expect(hasMaterialDataChange(makeInput({ nextPlans: overrideDateChanged }))).toBe(true);
  });
});
