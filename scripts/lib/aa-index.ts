import { z } from 'zod';
import type { PlansLatest } from '../../src/lib/types.ts';

export interface AaScoreEntry {
  modelId: string;
  score: number;
  effort: string;
  version: string;
  verifiedAt: string;
}

export const APPROVED_AA_VERSION = 'v5.1.1';
export const AA_SCORE_SOURCE = 'Artificial Analysis Intelligence Index';
const DateSchema = z.iso.date();

function isVerifiedDate(value: unknown): value is string {
  return typeof value === 'string' && DateSchema.safeParse(value).success;
}

/** Parse only the explicitly approved, dated Artificial Analysis index export. */
export function parseAaIndexJson(raw: unknown): AaScoreEntry[] {
  if (!raw || typeof raw !== 'object') return [];
  const container = raw as { models?: unknown; data?: unknown; version?: unknown; updatedAt?: unknown };
  const version = container.version;
  const verifiedAt = container.updatedAt;
  if (version !== APPROVED_AA_VERSION || !isVerifiedDate(verifiedAt)) return [];

  const list = Array.isArray(container.models)
    ? container.models
    : Array.isArray(container.data)
      ? container.data
      : Array.isArray(raw)
        ? raw
        : [];

  const entries: AaScoreEntry[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const modelId = typeof rec.id === 'string' ? rec.id : typeof rec.model === 'string' ? rec.model : '';
    const score = Number(rec.score ?? rec.intelligence_index ?? rec.intelligenceIndex);
    if (!modelId || !Number.isFinite(score) || score <= 0 || score > 1000) continue;
    entries.push({
      modelId,
      score,
      effort: typeof rec.effort === 'string' ? rec.effort : 'max',
      version: APPROVED_AA_VERSION,
      verifiedAt,
    });
  }
  return entries;
}

/** Merge only verified AA scores into matching model entries. */
export function mergeAaScores(plans: PlansLatest, scores: AaScoreEntry[]): PlansLatest {
  const byId = new Map(
    scores
      .filter((entry) => entry.version === APPROVED_AA_VERSION && isVerifiedDate(entry.verifiedAt))
      .map((entry) => [entry.modelId.toLowerCase(), entry])
  );
  return {
    ...plans,
    plans: plans.plans.map((plan) => ({
      ...plan,
      models: plan.models.map((model) => {
        const entry = byId.get(model.id.toLowerCase()) ?? byId.get(model.displayName.toLowerCase());
        if (!entry) return model;
        return {
          ...model,
          score: entry.score,
          scoreSource: AA_SCORE_SOURCE,
          scoreVersion: entry.version,
          scoreVerifiedAt: entry.verifiedAt,
        };
      }),
    })),
  };
}

/** Restore previously verified AA scores when a re-fetch fails and inputs are unchanged. */
export function restorePreviousAaScores(
  currentPlans: PlansLatest,
  previousPlans: PlansLatest | null,
  sourceHash?: string
): PlansLatest {
  if (!previousPlans || !sourceHash || previousPlans.sourceHash !== sourceHash) {
    return currentPlans;
  }
  const prevAaByKey = new Map<string, { score: number; scoreVersion: string; scoreVerifiedAt: string }>();
  for (const plan of previousPlans.plans) {
    for (const model of plan.models) {
      if (
        model.scoreSource === AA_SCORE_SOURCE &&
        model.scoreVersion === APPROVED_AA_VERSION &&
        isVerifiedDate(model.scoreVerifiedAt)
      ) {
        prevAaByKey.set(`${plan.id}::${model.id}`, {
          score: model.score,
          scoreVersion: model.scoreVersion,
          scoreVerifiedAt: model.scoreVerifiedAt,
        });
      }
    }
  }

  return {
    ...currentPlans,
    plans: currentPlans.plans.map((plan) => ({
      ...plan,
      models: plan.models.map((model) => {
        const prev = prevAaByKey.get(`${plan.id}::${model.id}`);
        if (!prev) return model;
        return {
          ...model,
          score: prev.score,
          scoreSource: AA_SCORE_SOURCE,
          scoreVersion: prev.scoreVersion,
          scoreVerifiedAt: prev.scoreVerifiedAt,
        };
      }),
    })),
  };
}
