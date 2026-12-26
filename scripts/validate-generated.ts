import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import {
  OverridesFileSchema,
  PlansLatestSchema,
  PricesSnapshotSchema,
  TaskPresetsFileSchema,
} from '../src/lib/types.ts';
import { classifyTierBucket } from '../src/lib/tiers.ts';
import { hashSourceJson } from './lib/source-hash.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

async function readJson(filePath: string): Promise<unknown> {
  return JSON.parse(await readFile(filePath, 'utf-8'));
}

async function main() {
  const [rawOverrides, rawPresets, rawPlans, rawSnapshot, rawPrices, freshnessCsv, gapsCsv] =
    await Promise.all([
      readJson(path.join(ROOT_DIR, 'data', 'overrides.json')),
      readJson(path.join(ROOT_DIR, 'data', 'task-presets.json')),
      readJson(path.join(ROOT_DIR, 'public', 'data', 'plans-latest.json')),
      readJson(path.join(ROOT_DIR, 'src', 'data', 'plans-snapshot.json')),
      readJson(path.join(ROOT_DIR, 'public', 'data', 'prices.json')),
      readFile(path.join(ROOT_DIR, 'public', 'data', 'data-freshness.csv'), 'utf-8'),
      readFile(path.join(ROOT_DIR, 'public', 'data', 'data-gaps.csv'), 'utf-8'),
    ]);

  const overrides = OverridesFileSchema.parse(rawOverrides);
  const taskPresets = TaskPresetsFileSchema.parse(rawPresets);
  const plans = PlansLatestSchema.parse(rawPlans);
  const snapshot = PlansLatestSchema.parse(rawSnapshot);
  PricesSnapshotSchema.parse(rawPrices);

  const expectedHash = hashSourceJson({ overrides, taskPresets });
  if (!plans.sourceHash) throw new Error('plans-latest.json has no sourceHash');
  if (plans.sourceHash !== expectedHash) {
    throw new Error('Generated plans are stale: data/overrides.json or data/task-presets.json changed');
  }
  if (!isDeepStrictEqual(plans, snapshot)) {
    throw new Error('public/data/plans-latest.json and src/data/plans-snapshot.json differ');
  }

  const planIds = new Set<string>();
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
      if (model.windows?.monthly !== undefined && model.windows.monthly !== model.multiplier) {
        throw new Error(`Window/monthly mismatch in ${plan.id}/${model.id}`);
      }
    }
  }
  for (const overridePlan of overrides.plans) {
    if (!planIds.has(overridePlan.id)) throw new Error(`Missing generated plan: ${overridePlan.id}`);
  }

  if (!freshnessCsv.startsWith('plan_id,model_id,price_origin,multiplier_origin,')) {
    throw new Error('data-freshness.csv header is invalid');
  }
  if (!gapsCsv.startsWith('plan_id,model_id,gap_type,reason')) {
    throw new Error('data-gaps.csv header is invalid');
  }
  console.log(`[validate-generated] OK (${plans.plans.length} plans, source ${plans.sourceHash.slice(0, 12)})`);
}

main().catch((error) => {
  console.error('[validate-generated] Failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
