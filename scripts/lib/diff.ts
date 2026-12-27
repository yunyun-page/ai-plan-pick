import { isDeepStrictEqual } from 'node:util';
import type { IdePlansSnapshot, PlanEntry, PlansLatest, PricesSnapshot } from '../../src/lib/types.ts';

export interface MaterialDataDiffInput {
  previousPlans: PlansLatest | null;
  nextPlans: PlansLatest;
  previousPrices: PricesSnapshot | null;
  nextPrices: PricesSnapshot;
  previousIdePlans: IdePlansSnapshot | null;
  nextIdePlans: IdePlansSnapshot;
  snapshotMatchesLatest: boolean;
  reportsExist: boolean;
}

function normalizePlansForDiff(plans: PlanEntry[]) {
  return plans.map((plan) => ({
    ...plan,
    models: plan.models.map((model) => {
      if (model.multiplierOrigin === 'community' || model.multiplierOrigin === 'scaled') {
        const { lastVerifiedAt: _ignoredFetchDate, ...rest } = model;
        return rest;
      }
      return model;
    }),
  }));
}

/**
 * Determine whether generated outputs changed materially compared to existing artifacts.
 * Fetch timestamps (`updatedAt`, and `lastVerifiedAt` on community/scaled rows whose
 * freshness is anchored to `upstreamVerifiedAt`) are ignored so daily no-op runs do not
 * rewrite files, commit churn, or trigger redundant production deploys.
 */
export function hasMaterialDataChange(input: MaterialDataDiffInput): boolean {
  const {
    previousPlans,
    nextPlans,
    previousPrices,
    nextPrices,
    previousIdePlans,
    nextIdePlans,
    snapshotMatchesLatest,
    reportsExist,
  } = input;

  if (!previousPlans || !previousPrices || !previousIdePlans) return true;
  if (!snapshotMatchesLatest || !reportsExist) return true;
  if (previousPlans.schemaVersion !== nextPlans.schemaVersion) return true;
  if (previousPlans.sourceHash !== nextPlans.sourceHash) return true;
  if (!isDeepStrictEqual(previousPlans.dataHealth, nextPlans.dataHealth)) return true;
  if (!isDeepStrictEqual(previousPlans.measuredBasis, nextPlans.measuredBasis)) return true;
  if (!isDeepStrictEqual(previousPlans.sources, nextPlans.sources)) return true;
  if (!isDeepStrictEqual(previousPrices.models, nextPrices.models)) return true;
  if (!isDeepStrictEqual(previousIdePlans.rows, nextIdePlans.rows)) return true;

  return !isDeepStrictEqual(
    normalizePlansForDiff(previousPlans.plans),
    normalizePlansForDiff(nextPlans.plans)
  );
}
