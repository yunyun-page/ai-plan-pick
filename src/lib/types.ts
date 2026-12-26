import { z } from 'zod';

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

export interface LocalizedText {
  en: string;
  ko: string;
}

export interface TaskPreset {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
  inputTokens: number;
  cacheHitRate: number;
  outputTokens: number;
}

export interface TaskPresetsFile {
  presets: TaskPreset[];
}

export interface TaskConfig {
  inputTokens: number;
  cacheHitRate: number;
  outputTokens: number;
}

export interface ProviderInfo {
  id: string;
  name: string;
  color: string;
}

export interface FallbackPrice {
  inputPer1M: number;
  cachedInputPer1M: number;
  outputPer1M: number;
  reasoningPer1M?: number;
}

export interface MeasuredBasis {
  source: string;
  observedAt: string;
  cacheReadShare: number;
  window: string;
  note: string;
}

export interface WindowMultipliers {
  h5?: number;
  weekly?: number;
  monthly?: number;
}

export interface OverrideModelConfig {
  id: string;
  displayName: string;
  priceKey: string;
  score: number;
  scoreSource: string;
  scoreVersion?: string;
  scoreVerifiedAt?: string;
  multiplierOverride: number | null;
  multiplierFallback: number;
  multiplierRatio?: number;
  multiplierSource: 'override' | 'community';
  multiplierVerifiedAt?: string;
  matchTokens?: string[];
  fallbackPrice: FallbackPrice;
}

export interface OverridePlanConfig {
  id: string;
  providerId: string;
  name: string;
  priceUsd: number;
  annualPriceUsd?: number;
  tierBucket?: TierBucket;
  tierRatioFrom: { planId: string; ratio: number } | null;
  /** Measured monthly API value multiple (× subscription price). Overrides marketing ratios. */
  measuredMonthlyMultiplier?: number;
  models: OverrideModelConfig[];
}

export interface OverridesFile {
  providers: ProviderInfo[];
  measuredBasis?: MeasuredBasis;
  sources?: SourceEntry[];
  plans: OverridePlanConfig[];
}

export const TierBucketSchema = z.enum(['20', '100', '200', 'other']);
export const MultiplierOriginSchema = z.enum(['override', 'manual', 'community', 'scaled', 'fallback']);
export const PriceOriginSchema = z.enum([
  'litellm',
  'litellm-estimated-cache',
  'genai-prices',
  'fallback',
  'override',
]);

export const WindowMultipliersSchema = z.object({
  h5: z.number().min(0).max(300).optional(),
  weekly: z.number().min(0).max(300).optional(),
  monthly: z.number().min(0).max(300).optional(),
});

export const PlanModelEntrySchema = z.object({
  id: z.string().min(1).max(100),
  displayName: z.string().min(1).max(120),
  score: z.number().positive().max(1000),
  scoreSource: z.string().max(120).optional(),
  scoreVersion: z.string().max(60).optional(),
  scoreVerifiedAt: z.iso.date().optional(),
  inputPer1M: z.number().gt(0).lt(500),
  cachedInputPer1M: z.number().min(0).lt(500),
  outputPer1M: z.number().gt(0).lt(1000),
  reasoningPer1M: z.number().min(0).lt(1000).optional(),
  multiplier: z.number().min(0.5).max(300),
  multiplierOrigin: MultiplierOriginSchema,
  priceOrigin: PriceOriginSchema,
  lastVerifiedAt: z.iso.date().optional(),
  upstreamVerifiedAt: z.iso.date().optional(),
  windows: WindowMultipliersSchema.optional(),
});

export type PlanModelEntry = z.infer<typeof PlanModelEntrySchema>;

export const PlanEntrySchema = z.object({
  id: z.string().min(1).max(100),
  providerId: z.string().min(1).max(100),
  providerName: z.string().min(1).max(120),
  providerColor: z.string().min(1).max(32),
  name: z.string().min(1).max(120),
  priceUsd: z.number().positive().max(100000),
  /** Effective monthly equivalent when billed annually, if verified. */
  annualPriceUsd: z.number().positive().max(100000).optional(),
  tierBucket: TierBucketSchema,
  models: z.array(PlanModelEntrySchema).min(1).max(50),
});

export type PlanEntry = z.infer<typeof PlanEntrySchema>;

export const SourceEntrySchema = z.object({
  name: z.string().min(1).max(200),
  license: z.string().min(1).max(64),
  url: z.string().url().max(500),
  licenseUrl: z.string().url().max(500).optional(),
  modified: z.boolean(),
});

export type SourceEntry = z.infer<typeof SourceEntrySchema>;

export const LocalizedTextSchema = z.object({
  en: z.string().min(1),
  ko: z.string().min(1),
});

export const TaskPresetSchema = z.object({
  id: z.string().min(1).max(100),
  label: LocalizedTextSchema,
  description: LocalizedTextSchema,
  inputTokens: z.number().int().nonnegative(),
  cacheHitRate: z.number().min(0).max(1),
  outputTokens: z.number().int().nonnegative(),
});

export const TaskPresetsFileSchema = z.object({
  presets: z.array(TaskPresetSchema).min(1).max(20),
});

export const MeasuredBasisSchema = z.object({
  source: z.string().min(1).max(120),
  observedAt: z.iso.date(),
  cacheReadShare: z.number().min(0).max(1),
  window: z.string().min(1).max(60),
  note: z.string().max(500),
});

export const FallbackPriceSchema = z.object({
  inputPer1M: z.number().gt(0).lt(500),
  cachedInputPer1M: z.number().min(0).lt(500),
  outputPer1M: z.number().gt(0).lt(1000),
  reasoningPer1M: z.number().min(0).lt(1000).optional(),
});

export const OverrideModelConfigSchema = z.object({
  id: z.string().min(1).max(100),
  displayName: z.string().min(1).max(120),
  priceKey: z.string().min(1).max(200),
  score: z.number().positive().max(1000),
  scoreSource: z.string().min(1).max(120),
  scoreVersion: z.string().max(60).optional(),
  scoreVerifiedAt: z.iso.date().optional(),
  multiplierOverride: z.number().min(0.5).max(300).nullable(),
  multiplierFallback: z.number().min(0.5).max(300),
  multiplierRatio: z.number().positive().max(300).optional(),
  multiplierSource: z.enum(['override', 'community']),
  multiplierVerifiedAt: z.iso.date().optional(),
  matchTokens: z.array(z.string().min(1).max(120)).max(10).optional(),
  fallbackPrice: FallbackPriceSchema,
});

export const OverridePlanConfigSchema = z.object({
  id: z.string().min(1).max(100),
  providerId: z.string().min(1).max(100),
  name: z.string().min(1).max(120),
  priceUsd: z.number().positive().max(100000),
  annualPriceUsd: z.number().positive().max(100000).optional(),
  tierBucket: TierBucketSchema.optional(),
  tierRatioFrom: z
    .object({
      planId: z.string().min(1).max(100),
      ratio: z.number().positive().max(300),
    })
    .nullable(),
  measuredMonthlyMultiplier: z.number().min(0.5).max(300).optional(),
  models: z.array(OverrideModelConfigSchema).max(50),
});

export const OverridesFileSchema = z.object({
  providers: z
    .array(
      z.object({
        id: z.string().min(1).max(100),
        name: z.string().min(1).max(120),
        color: z.string().min(1).max(32),
      })
    )
    .min(1),
  measuredBasis: MeasuredBasisSchema.optional(),
  sources: z.array(SourceEntrySchema).max(20).optional(),
  plans: z.array(OverridePlanConfigSchema).min(1).max(100),
});

export const DataHealthSchema = z.object({
  pricesStatus: z.enum(['ok', 'partial', 'fallback']),
  multipliersStatus: z.enum(['ok', 'partial', 'fallback']),
  fallbackUsedCount: z.number().int().min(0).max(100000),
  staleMultiplierCount: z.number().int().min(0),
});

export type DataHealth = z.infer<typeof DataHealthSchema>;

export const PlansLatestSchema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.iso.datetime(),
  sourceHash: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  measuredBasis: MeasuredBasisSchema.optional(),
  dataHealth: DataHealthSchema,
  sources: z.array(SourceEntrySchema).min(1).max(20),
  plans: z.array(PlanEntrySchema).min(1).max(100),
});

export type PlansLatest = z.infer<typeof PlansLatestSchema>;

export const PricesSnapshotSchema = z.object({
  updatedAt: z.iso.datetime(),
  source: z.string().min(1).max(200),
  license: z.string().min(1).max(64),
  models: z.record(
    z.string().max(200),
    z.object({
      inputPer1M: z.number().gt(0).lt(500),
      cachedInputPer1M: z.number().min(0).lt(500),
      outputPer1M: z.number().gt(0).lt(1000),
      reasoningPer1M: z.number().min(0).lt(1000).optional(),
      priceOrigin: PriceOriginSchema,
    })
  ),
});

export type PricesSnapshot = z.infer<typeof PricesSnapshotSchema>;

export const IdePlanRowSchema = z.object({
  rawName: z.string().min(1).max(500),
  cleanName: z.string().min(1).max(200),
  priceUsd: z.number().positive().max(100000).nullable(),
  multiplier: z.number().min(0.5).max(300),
});

export const IdePlansSnapshotSchema = z.object({
  updatedAt: z.iso.datetime(),
  source: z.string().min(1).max(200),
  license: z.string().min(1).max(64),
  sourceUrl: z.string().url().max(500),
  note: z.string().max(300),
  rows: z.array(IdePlanRowSchema).max(200),
});

export type IdePlansSnapshot = z.infer<typeof IdePlansSnapshotSchema>;
