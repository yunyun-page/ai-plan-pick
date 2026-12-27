import * as z from 'zod/mini';

export type TierBucket = '20' | '100' | '200' | 'other';
export type ViewTab = '20' | '100' | '200' | 'best-tier';
export type SelectionMode = 'sota' | 'balanced';
export type CompareMetric = 'tasks' | 'api-value';
export type MultiplierOrigin = 'override' | 'manual' | 'community' | 'scaled' | 'fallback';
export type PriceOrigin =
  | 'litellm'
  | 'litellm-estimated-cache'
  | 'genai-prices'
  | 'fallback'
  | 'override';
export type Lang = 'en' | 'ko';
export type BillingPeriod = 'monthly' | 'annual';

export interface TaskConfig {
  inputTokens: number;
  cacheHitRate: number;
  outputTokens: number;
}

const TierBucketSchema = z.enum(['20', '100', '200', 'other']);
const MultiplierOriginSchema = z.enum(['override', 'manual', 'community', 'scaled', 'fallback']);
const PriceOriginSchema = z.enum([
  'litellm',
  'litellm-estimated-cache',
  'genai-prices',
  'fallback',
  'override',
]);

const WindowMultipliersSchema = z.object({
  h5: z.optional(z.number().check(z.gte(0), z.lte(300))),
  weekly: z.optional(z.number().check(z.gte(0), z.lte(300))),
  monthly: z.optional(z.number().check(z.gte(0), z.lte(300))),
});

export type WindowMultipliers = z.infer<typeof WindowMultipliersSchema>;

const PlanModelEntrySchema = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(100)),
  displayName: z.string().check(z.minLength(1), z.maxLength(120)),
  score: z.number().check(z.gt(0), z.lte(1000)),
  scoreSource: z.optional(z.string().check(z.maxLength(120))),
  scoreVersion: z.optional(z.string().check(z.maxLength(60))),
  scoreVerifiedAt: z.optional(z.iso.date()),
  inputPer1M: z.number().check(z.gt(0), z.lt(500)),
  cachedInputPer1M: z.number().check(z.gte(0), z.lt(500)),
  outputPer1M: z.number().check(z.gt(0), z.lt(1000)),
  reasoningPer1M: z.optional(z.number().check(z.gte(0), z.lt(1000))),
  multiplier: z.number().check(z.gte(0.5), z.lte(300)),
  multiplierOrigin: MultiplierOriginSchema,
  priceOrigin: PriceOriginSchema,
  lastVerifiedAt: z.optional(z.iso.date()),
  upstreamVerifiedAt: z.optional(z.iso.date()),
  windows: z.optional(WindowMultipliersSchema),
});

export type PlanModelEntry = z.infer<typeof PlanModelEntrySchema>;

const PlanEntrySchema = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(100)),
  providerId: z.string().check(z.minLength(1), z.maxLength(100)),
  providerName: z.string().check(z.minLength(1), z.maxLength(120)),
  providerColor: z.string().check(z.minLength(1), z.maxLength(32)),
  name: z.string().check(z.minLength(1), z.maxLength(120)),
  priceUsd: z.number().check(z.gt(0), z.lte(100000)),
  /** Effective monthly equivalent when billed annually, if verified. */
  annualPriceUsd: z.optional(z.number().check(z.gt(0), z.lte(100000))),
  tierBucket: TierBucketSchema,
  models: z.array(PlanModelEntrySchema).check(z.minLength(1), z.maxLength(50)),
});

export type PlanEntry = z.infer<typeof PlanEntrySchema>;

const SourceEntrySchema = z.object({
  name: z.string().check(z.minLength(1), z.maxLength(200)),
  license: z.string().check(z.minLength(1), z.maxLength(64)),
  url: z.url().check(z.maxLength(500)),
  licenseUrl: z.optional(z.url().check(z.maxLength(500))),
  modified: z.boolean(),
});

export type SourceEntry = z.infer<typeof SourceEntrySchema>;

const LocalizedTextSchema = z.object({
  en: z.string().check(z.minLength(1)),
  ko: z.string().check(z.minLength(1)),
});

export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

const TaskPresetSchema = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(100)),
  label: LocalizedTextSchema,
  description: LocalizedTextSchema,
  inputTokens: z.int().check(z.gte(0)),
  cacheHitRate: z.number().check(z.gte(0), z.lte(1)),
  outputTokens: z.int().check(z.gte(0)),
});

export type TaskPreset = z.infer<typeof TaskPresetSchema>;

export const TaskPresetsFileSchema = z.object({
  presets: z.array(TaskPresetSchema).check(z.minLength(1), z.maxLength(20)),
});

export type TaskPresetsFile = z.infer<typeof TaskPresetsFileSchema>;

const MeasuredBasisSchema = z.object({
  source: z.string().check(z.minLength(1), z.maxLength(120)),
  observedAt: z.iso.date(),
  cacheReadShare: z.number().check(z.gte(0), z.lte(1)),
  window: z.string().check(z.minLength(1), z.maxLength(60)),
  note: z.string().check(z.maxLength(500)),
});

export type MeasuredBasis = z.infer<typeof MeasuredBasisSchema>;

const FallbackPriceSchema = z.object({
  inputPer1M: z.number().check(z.gt(0), z.lt(500)),
  cachedInputPer1M: z.number().check(z.gte(0), z.lt(500)),
  outputPer1M: z.number().check(z.gt(0), z.lt(1000)),
  reasoningPer1M: z.optional(z.number().check(z.gte(0), z.lt(1000))),
});

export type FallbackPrice = z.infer<typeof FallbackPriceSchema>;

const ProviderInfoSchema = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(100)),
  name: z.string().check(z.minLength(1), z.maxLength(120)),
  color: z.string().check(z.minLength(1), z.maxLength(32)),
});

export type ProviderInfo = z.infer<typeof ProviderInfoSchema>;

const OverrideModelConfigSchema = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(100)),
  displayName: z.string().check(z.minLength(1), z.maxLength(120)),
  priceKey: z.string().check(z.minLength(1), z.maxLength(200)),
  score: z.number().check(z.gt(0), z.lte(1000)),
  scoreSource: z.string().check(z.minLength(1), z.maxLength(120)),
  scoreVersion: z.optional(z.string().check(z.maxLength(60))),
  scoreVerifiedAt: z.optional(z.iso.date()),
  multiplierOverride: z.nullable(z.number().check(z.gte(0.5), z.lte(300))),
  multiplierFallback: z.number().check(z.gte(0.5), z.lte(300)),
  multiplierRatio: z.optional(z.number().check(z.gt(0), z.lte(300))),
  multiplierSource: z.enum(['override', 'community']),
  multiplierVerifiedAt: z.optional(z.iso.date()),
  matchTokens: z.optional(z.array(z.string().check(z.minLength(1), z.maxLength(120))).check(z.maxLength(10))),
  fallbackPrice: FallbackPriceSchema,
});

export type OverrideModelConfig = z.infer<typeof OverrideModelConfigSchema>;

const OverridePlanConfigSchema = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(100)),
  providerId: z.string().check(z.minLength(1), z.maxLength(100)),
  name: z.string().check(z.minLength(1), z.maxLength(120)),
  priceUsd: z.number().check(z.gt(0), z.lte(100000)),
  annualPriceUsd: z.optional(z.number().check(z.gt(0), z.lte(100000))),
  tierBucket: z.optional(TierBucketSchema),
  tierRatioFrom: z.nullable(
    z.object({
      planId: z.string().check(z.minLength(1), z.maxLength(100)),
      ratio: z.number().check(z.gt(0), z.lte(300)),
    })
  ),
  /** Measured monthly API value multiple (× subscription price). Overrides marketing ratios. */
  measuredMonthlyMultiplier: z.optional(z.number().check(z.gte(0.5), z.lte(300))),
  models: z.array(OverrideModelConfigSchema).check(z.maxLength(50)),
});

export type OverridePlanConfig = z.infer<typeof OverridePlanConfigSchema>;

export const OverridesFileSchema = z.object({
  providers: z.array(ProviderInfoSchema).check(z.minLength(1)),
  measuredBasis: z.optional(MeasuredBasisSchema),
  sources: z.optional(z.array(SourceEntrySchema).check(z.maxLength(20))),
  plans: z.array(OverridePlanConfigSchema).check(z.minLength(1), z.maxLength(100)),
});

export type OverridesFile = z.infer<typeof OverridesFileSchema>;

const DataHealthSchema = z.object({
  pricesStatus: z.enum(['ok', 'partial', 'fallback']),
  multipliersStatus: z.enum(['ok', 'partial', 'fallback']),
  fallbackUsedCount: z.int().check(z.gte(0), z.lte(100000)),
  staleMultiplierCount: z.int().check(z.gte(0)),
});

export type DataHealth = z.infer<typeof DataHealthSchema>;

export const PlansLatestSchema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.iso.datetime(),
  sourceHash: z.optional(z.string().check(z.regex(/^[a-f0-9]{64}$/))),
  measuredBasis: z.optional(MeasuredBasisSchema),
  dataHealth: DataHealthSchema,
  sources: z.array(SourceEntrySchema).check(z.minLength(1), z.maxLength(20)),
  plans: z.array(PlanEntrySchema).check(z.minLength(1), z.maxLength(100)),
});

export type PlansLatest = z.infer<typeof PlansLatestSchema>;

export const PricesSnapshotSchema = z.object({
  updatedAt: z.iso.datetime(),
  source: z.string().check(z.minLength(1), z.maxLength(200)),
  license: z.string().check(z.minLength(1), z.maxLength(64)),
  models: z.record(
    z.string().check(z.maxLength(200)),
    z.object({
      inputPer1M: z.number().check(z.gt(0), z.lt(500)),
      cachedInputPer1M: z.number().check(z.gte(0), z.lt(500)),
      outputPer1M: z.number().check(z.gt(0), z.lt(1000)),
      reasoningPer1M: z.optional(z.number().check(z.gte(0), z.lt(1000))),
      priceOrigin: PriceOriginSchema,
    })
  ),
});

export type PricesSnapshot = z.infer<typeof PricesSnapshotSchema>;

const IdePlanRowSchema = z.object({
  rawName: z.string().check(z.minLength(1), z.maxLength(500)),
  cleanName: z.string().check(z.minLength(1), z.maxLength(200)),
  priceUsd: z.nullable(z.number().check(z.gt(0), z.lte(100000))),
  multiplier: z.number().check(z.gte(0.5), z.lte(300)),
});

export const IdePlansSnapshotSchema = z.object({
  updatedAt: z.iso.datetime(),
  source: z.string().check(z.minLength(1), z.maxLength(200)),
  license: z.string().check(z.minLength(1), z.maxLength(64)),
  sourceUrl: z.url().check(z.maxLength(500)),
  note: z.string().check(z.maxLength(300)),
  rows: z.array(IdePlanRowSchema).check(z.maxLength(200)),
});

export type IdePlansSnapshot = z.infer<typeof IdePlansSnapshotSchema>;
