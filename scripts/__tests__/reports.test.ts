import { describe, expect, it } from 'vitest';
import {
  buildFreshnessRows,
  buildGapRows,
  freshnessToCsv,
} from '../lib/reports.ts';
import { resolveFreshness } from '../../src/lib/freshness.ts';
import type { PlanModelEntry, PlansLatest } from '../../src/lib/types.ts';

function model(overrides: Partial<PlanModelEntry> = {}): PlanModelEntry {
  return {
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
    ...overrides,
  };
}

function plans(models: PlanModelEntry[]): PlansLatest {
  return {
    schemaVersion: 1,
    updatedAt: '2026-12-26T00:00:00.000Z',
    dataHealth: { pricesStatus: 'ok', multipliersStatus: 'ok', fallbackUsedCount: 0, staleMultiplierCount: 0 },
    sources: [
      { name: 's', license: 'MIT', url: 'https://example.com', modified: true },
    ],
    plans: [
      {
        id: 'p1',
        providerId: 'prov',
        providerName: 'Provider',
        providerColor: '#111',
        name: 'Plan 1',
        priceUsd: 20,
        tierBucket: '20',
        models,
      },
    ],
  };
}

const NOW_MS = Date.parse('2026-12-26T00:00:00.000Z');

describe('freshness and gaps reports', () => {
  it('uses measured date for overrides, upstream date for community, fetch date otherwise', () => {
    const measured = resolveFreshness(
      model({ multiplierOrigin: 'override', lastVerifiedAt: '2026-12-21', upstreamVerifiedAt: '2026-11-01' }),
      NOW_MS
    );
    expect(measured).toEqual({ basis: 'measured', date: '2026-12-21', staleDays: 5 });

    const community = resolveFreshness(
      model({ multiplierOrigin: 'community', lastVerifiedAt: '2026-12-26', upstreamVerifiedAt: '2026-11-06' }),
      NOW_MS
    );
    expect(community).toEqual({ basis: 'upstream', date: '2026-11-06', staleDays: 50 });

    const fetchOnly = resolveFreshness(
      model({ multiplierOrigin: 'scaled', lastVerifiedAt: '2026-12-20' }),
      NOW_MS
    );
    expect(fetchOnly).toEqual({ basis: 'fetch', date: '2026-12-20', staleDays: 6 });
  });

  it('emits freshness_basis column and stale_multiplier gaps over 30 days', () => {
    const data = plans([
      model({ id: 'fresh', multiplierOrigin: 'override', lastVerifiedAt: '2026-12-21' }),
      model({ id: 'stale', multiplierOrigin: 'community', upstreamVerifiedAt: '2026-11-01' }),
      model({ id: 'fallback', multiplierOrigin: 'fallback', priceOrigin: 'fallback' }),
    ]);
    const csv = freshnessToCsv(buildFreshnessRows(data, '2026-12-26T00:00:00.000Z'));
    expect(csv.split('\n')[0]).toContain('freshness_basis,stale_days');
    expect(csv).toContain('p1,fresh,litellm,override,2026-12-21,,measured,5');
    expect(csv).toContain('p1,stale,litellm,community,2026-12-26,2026-11-01,upstream,55');

    const gaps = buildGapRows(data, {
      ideRowCount: 3,
      nowIso: '2026-12-26T00:00:00.000Z',
      ideIngested: true,
    });
    expect(gaps.some((r) => r.includes('stale,stale_multiplier'))).toBe(true);
    expect(gaps.some((r) => r.includes('fresh,stale_multiplier'))).toBe(false);
    expect(gaps.some((r) => r.includes('fallback,price'))).toBe(true);
    expect(gaps.some((r) => r.includes('fallback,multiplier'))).toBe(true);
    expect(gaps.some((r) => r.includes('fallback,windows'))).toBe(true);
    expect(gaps.some((r) => r.includes('ide_coverage'))).toBe(false);
  });

  it('reports ide_coverage gap when IDE table was not parsed', () => {
    const gaps = buildGapRows(plans([model()]), { ideRowCount: 0, nowIso: '2026-12-26T00:00:00.000Z' });
    expect(gaps.some((r) => r.includes('ide-plans,all,ide_coverage'))).toBe(true);
  });

  it('distinguishes parsed-but-not-ingested IDE rows and partial windows', () => {
    const parsedButNotIngested = buildGapRows(plans([model()]), {
      ideRowCount: 2,
      nowIso: '2026-12-26T00:00:00.000Z',
    });
    expect(parsedButNotIngested.some((row) => row.includes('parsed but not ingested'))).toBe(true);

    const partialWindows = buildGapRows(
      plans([
        model({
          multiplierOrigin: 'community',
          multiplier: 20,
          windows: { weekly: 10, monthly: 20 },
        }),
      ]),
      { ideRowCount: 0, nowIso: '2026-12-26T00:00:00.000Z', ideIngested: true }
    );
    expect(partialWindows.some((row) => row.includes('windows_h5'))).toBe(true);
  });

  it('does not invent a verification date for manual values', () => {
    expect(
      resolveFreshness(model({ multiplierOrigin: 'manual', lastVerifiedAt: undefined }), NOW_MS)
    ).toEqual({ basis: 'manual', date: '', staleDays: '' });
  });
});
