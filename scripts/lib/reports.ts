import type { PlanModelEntry, PlansLatest } from '../../src/lib/types.ts';

export const STALE_GAP_THRESHOLD_DAYS = 30;

export type FreshnessBasis = 'measured' | 'manual' | 'upstream' | 'fetch' | 'unknown';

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

function daysBetween(nowMs: number, iso: string | undefined): number | '' {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  return Math.max(0, Math.floor((nowMs - ms) / 86_400_000));
}

/** Pick the date that actually backs the multiplier value. */
export function resolveFreshness(
  model: PlanModelEntry,
  nowMs: number
): { basis: FreshnessBasis; date: string; staleDays: number | '' } {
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

function csvRow(values: Array<string | number>): string {
  return values
    .map((value) => {
      const text = String(value);
      return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    })
    .join(',');
}

export function freshnessToCsv(rows: FreshnessRow[]): string {
  const header =
    'plan_id,model_id,price_origin,multiplier_origin,last_verified_at,upstream_updated_at,freshness_basis,stale_days';
  const lines = rows.map((row) =>
    csvRow([
      row.planId,
      row.modelId,
      row.priceOrigin,
      row.multiplierOrigin,
      row.lastVerifiedAt,
      row.upstreamUpdatedAt,
      row.freshnessBasis,
      String(row.staleDays),
    ])
  );
  return [header, ...lines].join('\n') + '\n';
}

export function buildGapRows(
  plans: PlansLatest,
  options: { ideRowCount: number; nowIso: string; ideIngested?: boolean }
): string[] {
  const nowMs = Date.parse(options.nowIso);
  const rows: string[] = [];
  const addGap = (planId: string, modelId: string, gapType: string, reason: string) => {
    rows.push(csvRow([planId, modelId, gapType, reason]));
  };

  for (const plan of plans.plans) {
    for (const model of plan.models) {
      if (model.priceOrigin === 'fallback') {
        addGap(plan.id, model.id, 'price', 'Upstream price key unavailable');
      }
      if (model.multiplierOrigin === 'fallback') {
        addGap(plan.id, model.id, 'multiplier', 'No current community measurement');
      }

      const needsWindows =
        model.multiplierOrigin === 'community' ||
        model.multiplierOrigin === 'scaled' ||
        model.multiplierOrigin === 'fallback';
      if (needsWindows) {
        if (!model.windows) {
          addGap(plan.id, model.id, 'windows', 'Upstream 5h/weekly/monthly multipliers unavailable');
        } else {
          if (model.windows.h5 === undefined) {
            addGap(plan.id, model.id, 'windows_h5', 'Upstream 5h multiplier unavailable');
          }
          if (model.windows.weekly === undefined) {
            addGap(plan.id, model.id, 'windows_weekly', 'Upstream weekly multiplier unavailable');
          }
          if (model.windows.monthly === undefined) {
            addGap(plan.id, model.id, 'windows_monthly', 'Upstream monthly multiplier unavailable');
          } else if (model.windows.monthly !== model.multiplier) {
            addGap(plan.id, model.id, 'windows_mismatch', 'Derived multiplier and windows.monthly differ');
          }
        }
      }

      const freshness = resolveFreshness(model, nowMs);
      if (!freshness.date) {
        addGap(plan.id, model.id, 'verification_date', 'Multiplier verification date is unknown');
      } else if (freshness.staleDays === '') {
        addGap(plan.id, model.id, 'invalid_verification_date', 'Multiplier verification date is invalid');
      } else if (freshness.staleDays > STALE_GAP_THRESHOLD_DAYS) {
        addGap(
          plan.id,
          model.id,
          'stale_multiplier',
          `Effective multiplier data is ${freshness.staleDays} days old (> ${STALE_GAP_THRESHOLD_DAYS}d)`
        );
      }
    }
  }

  if (!options.ideIngested) {
    addGap(
      'ide-plans',
      'all',
      'ide_coverage',
      options.ideRowCount === 0
        ? 'IDE/Plugin plan table not parsed; IDE plans are not ingested'
        : 'IDE/Plugin plan rows parsed but not ingested into main dataset'
    );
  } else if (options.ideRowCount === 0) {
    addGap('ide-plans', 'all', 'ide_coverage', 'IDE/Plugin plan table not parsed');
  }
  return ['plan_id,model_id,gap_type,reason', ...rows];
}
