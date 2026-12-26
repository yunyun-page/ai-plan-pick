import type { PlansLatest } from '../../src/lib/types.ts';

export interface AaScoreEntry {
  modelId: string;
  score: number;
  effort: string;
  version: string;
  verifiedAt: string;
}

/**
 * Parse an Artificial Analysis Intelligence Index JSON export.
 * Only used when AA_INDEX_URL is explicitly configured; the public index version
 * must be verified before overwriting curated scores (see report 03g / C6).
 */
export function parseAaIndexJson(raw: unknown): AaScoreEntry[] {
  if (!raw || typeof raw !== 'object') return [];
  const container = raw as { models?: unknown; data?: unknown; version?: unknown; updatedAt?: unknown };
  const list = Array.isArray(container.models)
    ? container.models
    : Array.isArray(container.data)
      ? container.data
      : Array.isArray(raw)
        ? raw
        : [];
  const version = typeof container.version === 'string' ? container.version : 'unverified';
  const verifiedAt =
    typeof container.updatedAt === 'string' ? container.updatedAt.slice(0, 10) : '';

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
      version,
      verifiedAt,
    });
  }
  return entries;
}

/** Merge verified AA scores into matching model entries without touching missing models. */
export function mergeAaScores(plans: PlansLatest, scores: AaScoreEntry[]): PlansLatest {
  const byId = new Map(scores.map((s) => [s.modelId.toLowerCase(), s]));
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
          scoreSource: 'Artificial Analysis Intelligence Index',
          scoreVersion: entry.version,
          scoreVerifiedAt: entry.verifiedAt || model.scoreVerifiedAt,
        };
      }),
    })),
  };
}
