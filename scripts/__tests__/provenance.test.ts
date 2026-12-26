import { describe, expect, it } from 'vitest';
import { computeSourceHash, hashSourceJson } from '../lib/source-hash.ts';
import { AA_SCORE_SOURCE, mergeAaScores, restorePreviousAaScores } from '../lib/aa-index.ts';
import { IdePlansSnapshotSchema, type OverridesFile, type PlansLatest } from '../../src/lib/types.ts';

const OVERRIDES: OverridesFile = {
  providers: [{ id: 'anthropic', name: 'Anthropic', color: '#D97757' }],
  plans: [
    {
      id: 'anthropic-pro-20',
      providerId: 'anthropic',
      name: 'Claude Pro',
      priceUsd: 20,
      tierRatioFrom: null,
      models: [
        {
          id: 'claude-opus-5-5',
          displayName: 'Claude Opus 5.5',
          priceKey: 'claude-opus-5-5',
          score: 59.1,
          scoreSource: 'curated',
          multiplierOverride: null,
          multiplierFallback: 47.6,
          multiplierSource: 'community',
          fallbackPrice: { inputPer1M: 4, cachedInputPer1M: 0.2, outputPer1M: 20 },
        },
      ],
    },
  ],
};

const PRESETS = {
  presets: [
    {
      id: 'coding-agent',
      label: { en: 'Coding Agent', ko: '코딩 에이전트' },
      description: { en: 'Multi-turn edit', ko: '다중 턴 편집' },
      inputTokens: 15000,
      cacheHitRate: 0.7,
      outputTokens: 2000,
    },
  ],
};

function basePlans(): PlansLatest {
  return {
    schemaVersion: 1,
    updatedAt: '2026-12-26T00:00:00.000Z',
    sourceHash: 'a'.repeat(64),
    dataHealth: { pricesStatus: 'ok', multipliersStatus: 'ok', fallbackUsedCount: 0, staleMultiplierCount: 0 },
    sources: [{ name: 'BerriAI/litellm', license: 'MIT', url: 'https://github.com/BerriAI/litellm', modified: true }],
    plans: [
      {
        id: 'anthropic-pro-20',
        providerId: 'anthropic',
        providerName: 'Anthropic',
        providerColor: '#D97757',
        name: 'Claude Pro',
        priceUsd: 20,
        tierBucket: '20',
        models: [
          {
            id: 'claude-opus-5-5',
            displayName: 'Claude Opus 5.5',
            score: 59.1,
            scoreSource: 'curated',
            inputPer1M: 4,
            cachedInputPer1M: 0.2,
            outputPer1M: 20,
            multiplier: 47.6,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
          },
        ],
      },
    ],
  };
}

describe('provenance, AA fallback and IDE snapshot schemas', () => {
  it('hashes inputs deterministically and changes when curated inputs change', async () => {
    const h1 = await computeSourceHash(OVERRIDES, PRESETS);
    const h2 = await computeSourceHash(OVERRIDES, PRESETS);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(hashSourceJson({ overrides: OVERRIDES, taskPresets: PRESETS }));

    const changed: OverridesFile = {
      ...OVERRIDES,
      plans: [{ ...OVERRIDES.plans[0], priceUsd: 21 }],
    };
    expect(await computeSourceHash(changed, PRESETS)).not.toBe(h1);
  });

  it('restores previous verified AA scores only when sourceHash matches', () => {
    const current = basePlans();
    const previous = mergeAaScores(current, [
      { modelId: 'claude-opus-5-5', score: 68, effort: 'max', version: 'v5.1.1', verifiedAt: '2026-12-20' },
    ]);
    previous.sourceHash = 'a'.repeat(64);
    const currentWithNewerDate: PlansLatest = {
      ...current,
      updatedAt: '2026-12-27T00:00:00.000Z',
    };

    const restored = restorePreviousAaScores(currentWithNewerDate, previous, 'a'.repeat(64));
    expect(restored.plans[0].models[0].score).toBe(68);
    expect(restored.plans[0].models[0].scoreSource).toBe(AA_SCORE_SOURCE);
    expect(restored.plans[0].models[0].scoreVerifiedAt).toBe('2026-12-20');

    const hashChanged = restorePreviousAaScores(currentWithNewerDate, previous, 'b'.repeat(64));
    expect(hashChanged.plans[0].models[0].score).toBe(59.1);

    const nonAaPrevious = basePlans();
    nonAaPrevious.sourceHash = 'a'.repeat(64);
    const ignored = restorePreviousAaScores(currentWithNewerDate, nonAaPrevious, 'a'.repeat(64));
    expect(ignored.plans[0].models[0].score).toBe(59.1);
  });

  it('validates separate IDE plan snapshots', () => {
    const valid = IdePlansSnapshotSchema.safeParse({
      updatedAt: '2026-12-27T00:00:00.000Z',
      source: 'mahonzhan/awesome-coding-plan (AI IDE/Plugin table)',
      license: 'CC BY 4.0',
      sourceUrl: 'https://github.com/mahonzhan/awesome-coding-plan',
      note: 'Reference-only IDE rows.',
      rows: [{ rawName: 'Cursor', cleanName: 'Cursor Pro', priceUsd: 20, multiplier: 2 }],
    });
    expect(valid.success).toBe(true);
    expect(
      IdePlansSnapshotSchema.safeParse({
        updatedAt: '2026-12-27T00:00:00.000Z',
        source: 's',
        license: 'CC BY 4.0',
        sourceUrl: 'not-a-url',
        note: 'n',
        rows: [],
      }).success
    ).toBe(false);
  });
});
