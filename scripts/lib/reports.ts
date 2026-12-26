import type { PlanModelEntry, PlansLatest } from '../../src/lib/types.ts';

export const STALE_GAP_THRESHOLD_DAYS = 30;

export type FreshnessBasis = 'measured' | 'upstream' | 'fetch';

export interface FreshnessRow {
  planId: string;
  modelId: string;
  priceOrigin: string;
  multiplierOrigin: string;
  lastVerifiedAt: string;
  upstreamUpdatedAt: string;
  freshnessBasis: FreshnessBasis;
  staleDays: number | '';
}

function daysBetween(nowMs: number, iso: string): number | '' {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  return Math.max(0, Math.floor((nowMs - ms) / 86_400_000));
}

/**
 * Pick the date that actually backs the multiplier value:
 * measured overrides use lastVerifiedAt, community/scaled values use the upstream
 * measurement date when available so delayed upstream tables are not shown as fresh.
 */
export function resolveFreshness(
  model: PlanModelEntry,
  nowMs: number
): { basis: FreshnessBasis; date: string; staleDays: number | '' } {
  if (model.multiplierOrigin === 'override' && model.lastVerifiedAt) {
    const staleDays = daysBetween(nowMs, model.lastVerifiedAt);
    return { basis: 'measured', date: model.lastVerifiedAt, staleDays };
  }
  if (model.upstreamVerifiedAt) {
    const staleDays = daysBetween(nowMs, model.upstreamVerifiedAt);
    return { basis: 'upstream', date: model.upstreamVerifiedAt, staleDays };
  }
  const staleDays = daysBetween(nowMs, model.lastVerifiedAt);
  return { basis: 'fetch', date: model.lastVerifiedAt ?? '', staleDays };
}

export function buildFreshnessRows(plans: PlansLatest, nowIso: string): FreshnessRow[] {
  const nowMs = Date.parse(nowIso);
  const rows: FreshnessRow[] = [];
  for (const plan of plans.plans) {
    for (const model of plan.models) {
      const freshness = resolveFreshness(model, nowMs);
      rows.push({
        planId: plan.id,
        modelId: model.id,
        priceOrigin: model.priceOrigin,
        multiplierOrigin: model.multiplierOrigin,
        lastVerifiedAt: model.lastVerifiedAt ?? '',
        upstreamUpdatedAt: model.upstreamVerifiedAt ?? '',
        freshnessBasis: freshness.basis,
        staleDays: freshness.staleDays,
      });
    }
  }
  return rows;
}

export function freshnessToCsv(rows: FreshnessRow[]): string {
  const header =
    'plan_id,model_id,price_origin,multiplier_origin,last_verified_at,upstream_updated_at,freshness_basis,stale_days';
  const lines = rows.map((r) =>
    [
      r.planId,
      r.modelId,
      r.priceOrigin,
      r.multiplierOrigin,
      r.lastVerifiedAt,
      r.upstreamUpdatedAt,
      r.freshnessBasis,
      String(r.staleDays),
    ].join(',')
  );
  return [header, ...lines].join('\n') + '\n';
}

export function buildGapRows(
  plans: PlansLatest,
  options: { ideRowCount: number; nowIso: string }
): string[] {
  const nowMs = Date.parse(options.nowIso);
  const rows: string[] = [];
  for (const plan of plans.plans) {
    for (const model of plan.models) {
      if (model.priceOrigin === 'fallback') {
        rows.push(`${plan.id},${model.id},price,Upstream price key unavailable`);
      }
      if (model.multiplierOrigin === 'fallback') {
        rows.push(`${plan.id},${model.id},multiplier,No current community measurement`);
      }
      if (!model.windows) {
        rows.push(`${plan.id},${model.id},windows,Upstream 5h/weekly multipliers unavailable`);
      }
      const { staleDays } = resolveFreshness(model, nowMs);
      if (staleDays !== '' && staleDays > STALE_GAP_THRESHOLD_DAYS) {
        rows.push(
          `${plan.id},${model.id},stale_multiplier,Effective multiplier data is ${staleDays} days old (> ${STALE_GAP_THRESHOLD_DAYS}d)`
        );
      }
    }
  }
  if (options.ideRowCount === 0) {
    rows.push('ide-plans,all,ide_coverage,IDE/Plugin plan table not ingested into main dataset');
  }
  return ['plan_id,model_id,gap_type,reason', ...rows];
}
