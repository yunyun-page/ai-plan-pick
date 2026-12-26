import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import {
  IdePlansSnapshotSchema,
  OverridesFileSchema,
  PlansLatestSchema,
  PricesSnapshotSchema,
  TaskPresetsFileSchema,
} from '../src/lib/types.ts';
import { classifyTierBucket } from '../src/lib/tiers.ts';
import { computeSourceHash } from './lib/source-hash.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

async function readJson(filePath: string): Promise<unknown> {
  return JSON.parse(await readFile(filePath, 'utf-8'));
}

async function main() {
  const [
    rawOverrides,
    rawPresets,
    rawPlans,
    rawSnapshot,
    rawPrices,
    rawIdePlans,
    freshnessCsv,
    gapsCsv,
  ] = await Promise.all([
    readJson(path.join(ROOT_DIR, 'data', 'overrides.json')),
    readJson(path.join(ROOT_DIR, 'data', 'task-presets.json')),
    readJson(path.join(ROOT_DIR, 'public', 'data', 'plans-latest.json')),
    readJson(path.join(ROOT_DIR, 'src', 'data', 'plans-snapshot.json')),
    readJson(path.join(ROOT_DIR, 'public', 'data', 'prices.json')),
    readJson(path.join(ROOT_DIR, 'public', 'data', 'ide-plans.json')),
    readFile(path.join(ROOT_DIR, 'public', 'data', 'data-freshness.csv'), 'utf-8'),
    readFile(path.join(ROOT_DIR, 'public', 'data', 'data-gaps.csv'), 'utf-8'),
  ]);

  const overrides = OverridesFileSchema.parse(rawOverrides);
  const taskPresets = TaskPresetsFileSchema.parse(rawPresets);
  const plans = PlansLatestSchema.parse(rawPlans);
  const snapshot = PlansLatestSchema.parse(rawSnapshot);
  const prices = PricesSnapshotSchema.parse(rawPrices);
  IdePlansSnapshotSchema.parse(rawIdePlans);

  const expectedHash = await computeSourceHash(overrides, taskPresets);
  if (!plans.sourceHash) throw new Error('plans-latest.json has no sourceHash');
  if (plans.sourceHash !== expectedHash) {
    throw new Error(
      'Generated plans are stale: data inputs or merge logic (parsers, AA, tiers, source-hash) changed'
    );
  }
  if (!isDeepStrictEqual(plans, snapshot)) {
    throw new Error('public/data/plans-latest.json and src/data/plans-snapshot.json differ');
  }

  const planIds = new Set<string>();
  let totalModelCount = 0;
  for (const plan of plans.plans) {
    if (planIds.has(plan.id)) throw new Error(`Duplicate plan id: ${plan.id}`);
    planIds.add(plan.id);
    const expectedTier = classifyTierBucket(plan.priceUsd);
    if (plan.tierBucket !== expectedTier) {
      throw new Error(`Tier mismatch for ${plan.id}: ${plan.tierBucket} != ${expectedTier}`);
    }
    const modelIds = new Set<string>();
    for (const model of plan.models) {
      if (modelIds.has(model.id)) throw new Error(`Duplicate model id in ${plan.id}: ${model.id}`);
      modelIds.add(model.id);
      totalModelCount++;
      if (model.windows?.monthly !== undefined && model.windows.monthly !== model.multiplier) {
        throw new Error(`Window/monthly mismatch in ${plan.id}/${model.id}`);
      }
    }
  }
  for (const overridePlan of overrides.plans) {
    if (!planIds.has(overridePlan.id)) throw new Error(`Missing generated plan: ${overridePlan.id}`);
    for (const overrideModel of overridePlan.models) {
      if (!prices.models[overrideModel.priceKey]) {
        throw new Error(
          `prices.json is missing override priceKey "${overrideModel.priceKey}" for ${overridePlan.id}`
        );
      }
    }
  }

  if (!freshnessCsv.startsWith('plan_id,model_id,price_origin,multiplier_origin,')) {
    throw new Error('data-freshness.csv header is invalid');
  }
  if (!gapsCsv.startsWith('plan_id,model_id,gap_type,reason')) {
    throw new Error('data-gaps.csv header is invalid');
  }

  const freshnessLines = freshnessCsv.trimEnd().split(/\r?\n/);
  if (freshnessLines.length !== 1 + totalModelCount) {
    throw new Error(
      `data-freshness.csv row count (${freshnessLines.length - 1}) != total model count (${totalModelCount})`
    );
  }
  const gapsLines = gapsCsv.trimEnd().split(/\r?\n/);
  const staleGapCount = gapsLines.filter((line) => /^[^,]+,[^,]+,stale_multiplier,/.test(line)).length;
  if (staleGapCount !== plans.dataHealth.staleMultiplierCount) {
    throw new Error(
      `stale_multiplier gap count (${staleGapCount}) != dataHealth.staleMultiplierCount (${plans.dataHealth.staleMultiplierCount})`
    );
  }

  console.log(
    `[validate-generated] OK (${plans.plans.length} plans, ${totalModelCount} model rows, source ${plans.sourceHash.slice(0, 12)})`
  );
}

main().catch((error) => {
  console.error('[validate-generated] Failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
