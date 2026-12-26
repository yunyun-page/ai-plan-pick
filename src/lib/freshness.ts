import type { PlanModelEntry } from './types.ts';

export const STALE_GAP_THRESHOLD_DAYS = 30;

export type FreshnessBasis = 'measured' | 'manual' | 'upstream' | 'fetch' | 'unknown';

export interface FreshnessResult {
  basis: FreshnessBasis;
  date: string;
  staleDays: number | '';
}

function daysBetween(nowMs: number, iso: string | undefined): number | '' {
  if (!iso || !Number.isFinite(nowMs)) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  return Math.max(0, Math.floor((nowMs - ms) / 86_400_000));
}

/** Pick the date that actually backs the multiplier value. */
export function resolveFreshness(model: PlanModelEntry, nowMs: number): FreshnessResult {
  if (model.multiplierOrigin === 'override') {
    const date = model.lastVerifiedAt ?? '';
    return { basis: 'measured', date, staleDays: daysBetween(nowMs, date) };
  }
  if (model.multiplierOrigin === 'manual') {
    const date = model.lastVerifiedAt ?? '';
    return { basis: 'manual', date, staleDays: daysBetween(nowMs, date) };
  }
  if (model.upstreamVerifiedAt) {
    return {
      basis: 'upstream',
      date: model.upstreamVerifiedAt,
      staleDays: daysBetween(nowMs, model.upstreamVerifiedAt),
    };
  }
  if (model.lastVerifiedAt) {
    return {
      basis: 'fetch',
      date: model.lastVerifiedAt,
      staleDays: daysBetween(nowMs, model.lastVerifiedAt),
    };
  }
  return { basis: 'unknown', date: '', staleDays: '' };
}

export function isStaleFreshness(freshness: FreshnessResult): boolean {
  return freshness.staleDays !== '' && freshness.staleDays > STALE_GAP_THRESHOLD_DAYS;
}
