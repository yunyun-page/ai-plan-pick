import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import {
  IdePlansSnapshotSchema,
  OverridesFileSchema,
  PlansLatestSchema,
  PricesSnapshotSchema,
  TaskPresetsFileSchema,
  type IdePlansSnapshot,
  type PlansLatest,
  type PricesSnapshot,
} from '../src/lib/types.ts';
import {
  extractGenaiPrices,
  extractLitellmPrices,
  fetchWithRetry,
  mergePlanData,
  parseAwesomeCodingPlanMarkdown,
  parseAwesomeIdePlanMarkdown,
  type ExtractedPrice,
} from './lib/parsers.ts';
import { AA_SCORE_SOURCE, mergeAaScores, parseAaIndexJson, restorePreviousAaScores } from './lib/aa-index.ts';
import { buildFreshnessRows, buildGapRows, freshnessToCsv } from './lib/reports.ts';
import { computeSourceHash } from './lib/source-hash.ts';
import { hasMaterialDataChange } from './lib/diff.ts';
import { STALE_GAP_THRESHOLD_DAYS } from '../src/lib/freshness.ts';

const LITELLM_URL =
  'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json';
const GENAI_PRICES_URL =
  'https://raw.githubusercontent.com/pydantic/genai-prices/main/prices/data.json';
const AWESOME_CODING_PLAN_URL =
  'https://raw.githubusercontent.com/mahonzhan/awesome-coding-plan/main/README.md';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

async function loadJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

async function main() {
  const overridesPath = path.join(ROOT_DIR, 'data', 'overrides.json');
  const publicDataDir = path.join(ROOT_DIR, 'public', 'data');
  const pricesOutPath = path.join(publicDataDir, 'prices.json');
  const plansOutPath = path.join(publicDataDir, 'plans-latest.json');
  const ideOutPath = path.join(publicDataDir, 'ide-plans.json');
  const freshnessOutPath = path.join(publicDataDir, 'data-freshness.csv');
  const gapsOutPath = path.join(publicDataDir, 'data-gaps.csv');
  // Bundled offline snapshot lives under src/ so Vite can import it without warnings.
  const snapshotOutPath = path.join(ROOT_DIR, 'src', 'data', 'plans-snapshot.json');

  const rawOverrides = await loadJsonFile<unknown>(overridesPath);
  const parsedOverrides = OverridesFileSchema.safeParse(rawOverrides);
  if (!parsedOverrides.success) {
    console.error(`[fetch-data] Fatal: invalid ${overridesPath}`, parsedOverrides.error);
    process.exit(1);
  }
  const overrides = parsedOverrides.data;

  const presetsPath = path.join(ROOT_DIR, 'data', 'task-presets.json');
  const rawPresets = await loadJsonFile<unknown>(presetsPath);
  const parsedPresets = TaskPresetsFileSchema.safeParse(rawPresets);
  if (!parsedPresets.success) {
    console.error(`[fetch-data] Fatal: invalid ${presetsPath}`, parsedPresets.error);
    process.exit(1);
  }
  const sourceHash = await computeSourceHash(overrides, parsedPresets.data);

  let previousPlans: PlansLatest | null = null;
  let previousSnapshot: PlansLatest | null = null;
  let previousPrices: PricesSnapshot | null = null;
  let previousIdePlans: IdePlansSnapshot | null = null;
  const [rawPrev, rawSnapshot, rawPrevPrices, rawPrevIde, hasFreshness, hasGaps] =
    await Promise.all([
      loadJsonFile<unknown>(plansOutPath),
      loadJsonFile<unknown>(snapshotOutPath),
      loadJsonFile<unknown>(pricesOutPath),
      loadJsonFile<unknown>(ideOutPath),
      fileExists(freshnessOutPath),
      fileExists(gapsOutPath),
    ]);
  if (rawPrev) {
    const parsedPrev = PlansLatestSchema.safeParse(rawPrev);
    if (parsedPrev.success) {
      previousPlans = parsedPrev.data;
    } else {
      console.warn('[fetch-data] Existing plans-latest.json failed schema validation; ignoring.');
    }
  }
  if (rawSnapshot) {
    const parsedSnapshot = PlansLatestSchema.safeParse(rawSnapshot);
    if (parsedSnapshot.success) previousSnapshot = parsedSnapshot.data;
  }
  if (rawPrevPrices) {
    const parsedPrices = PricesSnapshotSchema.safeParse(rawPrevPrices);
    if (parsedPrices.success) previousPrices = parsedPrices.data;
  }
  if (rawPrevIde) {
    const parsedIde = IdePlansSnapshotSchema.safeParse(rawPrevIde);
    if (parsedIde.success) previousIdePlans = parsedIde.data;
  }
  const snapshotMatchesLatest =
    previousPlans !== null &&
    previousSnapshot !== null &&
    isDeepStrictEqual(previousPlans, previousSnapshot);
  const reportsExist = hasFreshness && hasGaps;

  const requiredPriceKeys = Array.from(
    new Set(overrides.plans.flatMap((p) => p.models.map((m) => m.priceKey)))
  );

  const [litellmRes, markdownRes] = await Promise.all([
    fetchWithRetry(LITELLM_URL, 15000, 2),
    fetchWithRetry(AWESOME_CODING_PLAN_URL, 15000, 2),
  ]);

  let litellmPrices: Record<string, ExtractedPrice> = {};
  let pricesFetchOk = false;

  if (litellmRes.ok && litellmRes.text) {
    try {
      const parsed = JSON.parse(litellmRes.text) as Record<string, unknown>;
      litellmPrices = extractLitellmPrices(parsed, requiredPriceKeys);
      pricesFetchOk = Object.keys(litellmPrices).length > 0;
    } catch (err) {
      console.warn('[fetch-data] Failed to parse litellm JSON; using fallback.', err);
    }
  } else {
    console.warn(`[fetch-data] Failed to fetch litellm prices: ${litellmRes.error}`);
  }

  let genaiPrices: Record<string, ExtractedPrice> = {};
  const missingPriceKeys = requiredPriceKeys.filter((k) => !litellmPrices[k]);
  if (missingPriceKeys.length > 0) {
    console.warn(
      `[fetch-data] ${missingPriceKeys.length} model(s) missing from litellm; trying pydantic/genai-prices fallback...`
    );
    const genaiRes = await fetchWithRetry(GENAI_PRICES_URL, 15000, 2);
    if (genaiRes.ok && genaiRes.text) {
      try {
        const parsedGenai = JSON.parse(genaiRes.text) as unknown;
        genaiPrices = extractGenaiPrices(parsedGenai, missingPriceKeys);
        if (Object.keys(genaiPrices).length > 0) {
          pricesFetchOk = true;
        }
      } catch (err) {
        console.warn('[fetch-data] Failed to parse pydantic/genai-prices JSON.', err);
      }
    }
  }

  let parsedRows = [] as ReturnType<typeof parseAwesomeCodingPlanMarkdown>['rows'];
  let multipliersFetchOk = false;

  if (markdownRes.ok && markdownRes.text) {
    const mdResult = parseAwesomeCodingPlanMarkdown(markdownRes.text);
    parsedRows = mdResult.rows;
    multipliersFetchOk = mdResult.tableFound && parsedRows.length > 0;
    if (!multipliersFetchOk) {
      console.warn('[fetch-data] Could not parse multiplier table from awesome-coding-plan; using fallback.');
    }
  } else {
    console.warn(`[fetch-data] Failed to fetch awesome-coding-plan README: ${markdownRes.error}`);
  }

  const nowIso = new Date().toISOString();

  const mergedPlans = mergePlanData({
    overrides,
    litellmPrices,
    genaiPrices,
    parsedRows,
    previousPlans,
    nowIso,
    sourceHash,
    pricesFetchOk,
    multipliersFetchOk,
  });

  // Build prices snapshot (prefer live litellm, then genai-prices, then merged fallback)
  const snapshotModels: Record<string, ExtractedPrice> = { ...genaiPrices, ...litellmPrices };
  for (const planCfg of overrides.plans) {
    const resolvedPlan = mergedPlans.plans.find((p) => p.id === planCfg.id);
    if (!resolvedPlan) continue;
    for (const mCfg of planCfg.models) {
      if (!snapshotModels[mCfg.priceKey]) {
        const resolvedModel = resolvedPlan.models.find((m) => m.id === mCfg.id);
        if (resolvedModel) {
          snapshotModels[mCfg.priceKey] = {
            inputPer1M: resolvedModel.inputPer1M,
            cachedInputPer1M: resolvedModel.cachedInputPer1M,
            outputPer1M: resolvedModel.outputPer1M,
            ...(resolvedModel.reasoningPer1M !== undefined
              ? { reasoningPer1M: resolvedModel.reasoningPer1M }
              : {}),
            priceOrigin: resolvedModel.priceOrigin,
          };
        }
      }
    }
  }

  const pricesSnapshot = PricesSnapshotSchema.parse({
    updatedAt: nowIso,
    source: 'BerriAI/litellm (model_prices_and_context_window.json)',
    license: 'MIT',
    models: snapshotModels,
  });

  // AA scores are accepted only from HTTPS sources with the approved version/date.
  let finalPlans: PlansLatest = mergedPlans;
  const aaIndexUrl = process.env.AA_INDEX_URL;
  const verifiedAaUrl = aaIndexUrl && isHttpsUrl(aaIndexUrl) ? aaIndexUrl : null;
  if (aaIndexUrl && !verifiedAaUrl) {
    console.warn('[fetch-data] AA_INDEX_URL must be a valid HTTPS URL; skipping AA merge.');
  }
  if (verifiedAaUrl) {
    let aaApplied = false;
    const aaRes = await fetchWithRetry(verifiedAaUrl, 15000, 2);
    if (aaRes.ok && aaRes.text) {
      try {
        const scores = parseAaIndexJson(JSON.parse(aaRes.text));
        if (scores.length > 0) {
          finalPlans = PlansLatestSchema.parse(mergeAaScores(finalPlans, scores));
          aaApplied = true;
          console.log(`[fetch-data] Applied ${scores.length} verified AA score entries.`);
        } else {
          console.warn('[fetch-data] No approved AA version/date found.');
        }
      } catch (err) {
        console.warn('[fetch-data] Failed to parse AA index JSON:', err);
      }
    } else {
      console.warn(`[fetch-data] Failed to fetch AA index: ${aaRes.error}`);
    }
    if (!aaApplied) {
      finalPlans = PlansLatestSchema.parse(
        restorePreviousAaScores(finalPlans, previousPlans, sourceHash)
      );
      const restoredCount = finalPlans.plans
        .flatMap((p) => p.models)
        .filter((m) => m.scoreSource === AA_SCORE_SOURCE).length;
      console.warn(
        restoredCount > 0
          ? `[fetch-data] AA sync unavailable; preserved ${restoredCount} previous verified AA score(s).`
          : '[fetch-data] AA sync unavailable and no previous verified AA scores to restore; keeping curated scores.'
      );
    }
  }

  // Validate the final artifact after deriving health and before writing any outputs.
  const freshnessRows = buildFreshnessRows(finalPlans, nowIso);
  const staleMultiplierCount = freshnessRows.filter(
    (row) => typeof row.staleDays === 'number' && row.staleDays > STALE_GAP_THRESHOLD_DAYS
  ).length;
  finalPlans = PlansLatestSchema.parse({
    ...finalPlans,
    dataHealth: { ...finalPlans.dataHealth, staleMultiplierCount },
  });

  // IDE/Plugin rows are published separately (not mixed into monthly coding capacity rows).
  const ideRows =
    markdownRes.ok && markdownRes.text ? parseAwesomeIdePlanMarkdown(markdownRes.text) : [];
  const ideSnapshot = IdePlansSnapshotSchema.parse({
    updatedAt: nowIso,
    source: 'mahonzhan/awesome-coding-plan (AI IDE/Plugin table)',
    license: 'CC BY 4.0',
    sourceUrl: AWESOME_CODING_PLAN_URL,
    note: 'Reference-only IDE/Plugin subscription rows; excluded from main task-capacity rows because quota units differ.',
    rows: ideRows,
  });
  if (
    !hasMaterialDataChange({
      previousPlans,
      nextPlans: finalPlans,
      previousPrices,
      nextPrices: pricesSnapshot,
      previousIdePlans,
      nextIdePlans: ideSnapshot,
      snapshotMatchesLatest,
      reportsExist,
    })
  ) {
    console.log(
      `[fetch-data] No material data changes detected; keeping existing artifacts (source ${sourceHash.slice(0, 12)}).`
    );
    return;
  }

  const freshnessCsv = freshnessToCsv(freshnessRows);
  const gapCsv =
    buildGapRows(finalPlans, {
      ideRowCount: ideRows.length,
      nowIso,
      ideIngested: ideRows.length > 0,
    }).join('\n') + '\n';

  const plansJson = JSON.stringify(finalPlans, null, 2) + '\n';

  await mkdir(publicDataDir, { recursive: true });
  await mkdir(path.dirname(snapshotOutPath), { recursive: true });
  await writeFile(pricesOutPath, JSON.stringify(pricesSnapshot, null, 2) + '\n', 'utf-8');
  await writeFile(plansOutPath, plansJson, 'utf-8');
  await writeFile(snapshotOutPath, plansJson, 'utf-8');
  await writeFile(ideOutPath, JSON.stringify(ideSnapshot, null, 2) + '\n', 'utf-8');
  await writeFile(freshnessOutPath, freshnessCsv, 'utf-8');
  await writeFile(gapsOutPath, gapCsv, 'utf-8');

  console.log(
    `[fetch-data] Done. pricesStatus=${finalPlans.dataHealth.pricesStatus}, multipliersStatus=${finalPlans.dataHealth.multipliersStatus}, fallbackUsedCount=${finalPlans.dataHealth.fallbackUsedCount}, staleMultiplierCount=${finalPlans.dataHealth.staleMultiplierCount}, plans=${finalPlans.plans.length}`
  );
}

main().catch((err) => {
  console.error('[fetch-data] Unexpected fatal error:', err);
  process.exit(1);
});
