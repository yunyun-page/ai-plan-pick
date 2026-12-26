import type { CompareMetric, PlanEntry } from './types.ts';
import type { EvaluatedModel, SelectedModelResult } from './calculator.ts';

export type NormalizedBy = 'monthlyTasks' | 'tasksPerDollar' | 'multiplier';

export interface CandidateRow {
  plan: PlanEntry;
  selected: SelectedModelResult;
  paretoModels: EvaluatedModel[];
}

export function getRankMetric(row: CandidateRow, normalizedBy: NormalizedBy): number {
  if (normalizedBy === 'multiplier') return row.selected.model.multiplier;
  if (normalizedBy === 'tasksPerDollar') return row.selected.model.tasksPerDollar;
  return row.selected.model.monthlyTasks;
}

/** Best Tier: keep one plan per provider, preferring tasksPerDollar (or multiplier). */
export function dedupeBestByProvider(rows: CandidateRow[], metric: CompareMetric): CandidateRow[] {
  const bestByProvider = new Map<string, CandidateRow>();
  for (const row of rows) {
    const existing = bestByProvider.get(row.plan.providerId);
    if (!existing) {
      bestByProvider.set(row.plan.providerId, row);
      continue;
    }
    const curVal =
      metric === 'api-value' ? row.selected.model.multiplier : row.selected.model.tasksPerDollar;
    const prevVal =
      metric === 'api-value'
        ? existing.selected.model.multiplier
        : existing.selected.model.tasksPerDollar;
    if (
      curVal > prevVal ||
      (curVal === prevVal && row.selected.model.score > existing.selected.model.score)
    ) {
      bestByProvider.set(row.plan.providerId, row);
    }
  }
  return Array.from(bestByProvider.values());
}

/** Passing plans always rank above below-cutline plans; ties break by model score. */
export function sortCandidateRows(rows: CandidateRow[], normalizedBy: NormalizedBy): CandidateRow[] {
  return [...rows].sort((a, b) => {
    if (a.selected.belowCutline !== b.selected.belowCutline) {
      return a.selected.belowCutline ? 1 : -1;
    }
    const metricA = getRankMetric(a, normalizedBy);
    const metricB = getRankMetric(b, normalizedBy);
    if (metricB !== metricA) return metricB - metricA;
    return b.selected.model.score - a.selected.model.score;
  });
}

/** Normalize against the top passing plan (#1 = 100%); below-cutline plans get 0%. */
export function computeRelativePercent(
  row: CandidateRow,
  isFirst: boolean,
  maxMetric: number,
  firstPassing: CandidateRow | undefined,
  normalizedBy: NormalizedBy
): number {
  if (row.selected.belowCutline && firstPassing) return 0;
  if (maxMetric <= 0) return 0;
  if (isFirst) return 100;
  return Math.round((getRankMetric(row, normalizedBy) / maxMetric) * 100);
}
