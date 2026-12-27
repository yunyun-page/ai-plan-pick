# AiPlanPick

Last updated: 2026-12-27

Compare real monthly task capacity across **$20, $100, and $200 AI subscription plans** in a single normalized comparison table (**best plan = 100%**).

- Normalized monthly task comparison across ChatGPT, Claude, Gemini, and Grok plans
- **Balanced** (score cutline, default 90%) and **SOTA** model selection modes
- Two metrics: estimated **Monthly Tasks** and **API Value / $1**, with task presets (Coding Agent, General Chat, Deep Reasoning) and custom token/cache inputs
- Budget tier tabs (`$20` / `$100` / `$200`) plus **Best Tier** across all plans
- English/Korean UI, URL-synced view state, daily automated data refresh with schema validation and fallback safety

## Tech Stack

- **Frontend**: Vite + React 19 + TypeScript + Tailwind CSS v4 + Zod + lucide-react
- **Testing**: Vitest
- **Data script**: tsx (`scripts/fetch-data.ts`)
- **Hosting**: Cloudflare Pages (static `dist/` build), deployed via pinned `npx wrangler@4.176.0` in CI
- **Automation**: GitHub Actions daily sync (`03:00 UTC`) with no-op skip + consolidated CI/deploy workflow

## Prerequisites & Setup

- **Node.js**: `>=24` (per `package.json` `engines`; CI uses Node 24)
- **Install**: `npm install`
- **Environment variables**: none required locally. Deployment uses repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (GitHub Actions only).

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Fetch & merge latest open-license pricing & multiplier data
npm run fetch-data

# Run unit tests (calculator + markdown parser / fallback safety)
npm test

# Type-check and build static production bundle
npm run build
```

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and build static bundle to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | Run TypeScript project references check (`tsc -b`) |
| `npm test` | Run Vitest suite once (`vitest run`) |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run fetch-data` | Refresh pricing/plan/IDE data from upstream sources |
| `npm run validate:data` | Validate schemas, source hash (inputs + merge logic), snapshot consistency, tiers, price keys and report counts |

No standalone lint script is defined.

## Project Structure

```text
src/            React app (main.tsx, App.tsx), components/ (incl. DecisionTools.tsx), lib/ (calculator, ranking, tiers, freshness, types, i18n)
src/data/       plans-snapshot.json (bundled offline data snapshot, generated)
scripts/        fetch-data.ts + validate-generated.ts + lib/{parsers,aa-index,reports,source-hash}.ts + tests
data/           overrides.json (plans/models/scores/multipliers/measuredBasis), task-presets.json
public/         static assets, theme-init.js, _headers, 404.html, data/ (generated JSON incl. ide-plans.json, CSV reports), robots/sitemap
docs/           Design / benchmark reference documents
.github/        workflows/update-data.yml (daily data update + conditional deploy), ci.yml (PR/push verify + main deploy)
```

## Manual Calibration (`data/overrides.json`)

`data/overrides.json` is the source of truth for plans, model mappings, benchmark scores, official tier scaling ratios, measured plan multipliers, annual pricing, and manual overrides.

- **Override a multiplier**: Set `multiplierOverride` to a number (e.g., `25.0`) instead of `null`. Manual values are labeled `Manual` (`수동`), not `Measured`. Set `multiplierVerifiedAt` to the real verification date; if omitted, the date is reported as unknown instead of being refreshed automatically.
- **Measured tier multipliers (`measuredMonthlyMultiplier` + `measuredBasis`)**: Set a plan-level `measuredMonthlyMultiplier` (monthly-equivalent API value multiple of the subscription price) to replace marketing tier ratios. For base plans it becomes the flagship model multiplier (secondary models scale by `multiplierRatio`); for scaled plans the base plan's models are re-based on the measured flagship multiplier. Top-level `measuredBasis` records the measurement source/date, cache-read share, and window, and is emitted into `plans-latest.json` and shown in the UI. Weekly measurements must be converted to a monthly equivalent before being stored; the conversion is a manual calibration step. Plans without it fall back to `tierRatioFrom` scaling.
- **Annual pricing (`annualPriceUsd`)**: Optional verified monthly-equivalent price when billed annually; used by the Billing period toggle and `effectivePriceUsd()`. Annual billing lowers only the effective subscription price paid (improving tasks-per-dollar), **not** monthly task capacity or API value, which are computed from `priceUsd * multiplier`. Omit `annualPriceUsd` when no verified annual price exists (monthly price is kept).
- **Map a model's API price**: Set `priceKey` to the exact model key in `BerriAI/litellm`'s `model_prices_and_context_window.json`, and provide a `fallbackPrice` for offline/error safety.
- **Scale a higher tier automatically**: Set `tierRatioFrom: { "planId": "<base-plan-id>", "ratio": <usage-ratio> }` with `"models": []`. The fetcher automatically scales the base plan's models using `baseMultiplier * (ratio / (planPrice / basePrice))` and labels them `Scaled` (`환산`).
- **Task presets**: Edit `data/task-presets.json` to adjust default input tokens, prompt cache hit rates, or output tokens.
- **Score provenance**: Optional `scoreVersion` and `scoreVerifiedAt` fields preserve the actual score source date. Curated scores are not stamped with the fetch date automatically.
- **Additional sources**: Add measured-source entries to top-level `sources` with `name`, `license`, `url`, `modified`, and optionally `licenseUrl`. Unknown licenses must be marked `Unverified` rather than inferred.

After editing `data/overrides.json` or `data/task-presets.json` (or merge logic), run `npm run fetch-data` to regenerate `public/data/prices.json`, `public/data/plans-latest.json`, `public/data/ide-plans.json`, `public/data/data-freshness.csv`, `public/data/data-gaps.csv` (plus `src/data/plans-snapshot.json`), then run `npm run validate:data`. The generated `sourceHash` covers both the hand-edited inputs and the merge logic files (`parsers.ts`, `aa-index.ts`, `tiers.ts`, `source-hash.ts`) so changed logic also prevents stale previous values from being reused.

**Provenance caveats**:
- `windows` (`h5` / `weekly` / `monthly`) keep upstream community window multiples for provenance; they are not mixed into monthly capacity math because the upstream window unit bases differ (`windows.monthly` is aligned to `multiplier` only for community/scaled rows).
- IDE/Plugin rows from the upstream README are parsed and published separately as `public/data/ide-plans.json` (CC BY 4.0, reference only) and are not mixed into the monthly task-capacity table.
- Curated scores default to `scoreSource: curated` with the real `scoreVersion`/`scoreVerifiedAt` (never auto-stamped with fetch date). The optional `AA_INDEX_URL` sync is opt-in and currently inactive unless the GitHub Actions Variable is set to a verified HTTPS export. If a configured AA sync later fails and `sourceHash` is unchanged, previous verified AA scores are preserved instead of silently reverting.

## Budget Tiers

The `$20` / `$100` / `$200` tabs group plans by subscription price (single source of truth: `src/lib/tiers.ts`):

| Tab | Price range |
| :--- | :--- |
| `$20` | $19.99 – $30 |
| `$100` | $90 – $120 |
| `$200` | $190 – $300 |

Plans outside these ranges are bucketed as `other` and appear only in **Best Tier**.

## Deployment

Production deploys use pinned `npx --yes wrangler@4.176.0` in CI to push static `dist/` to Cloudflare Pages project `aiplanpick` (Direct Upload) at `https://aiplanpick.yunyun.page/`.

- **Push & PR workflow** (`.github/workflows/ci.yml`): runs `validate:data`, `npm test`, and `npm run typecheck` in parallel, builds `dist/` with `vite build`, skips docs-only changes via `paths-ignore`, and uploads `dist/` to the `deploy` job on `push` to `main` (and `workflow_dispatch`). Commits pushed by `GITHUB_TOKEN` in the daily data job do not re-trigger `push` workflows, avoiding double deploys.
- **Daily scheduled deploys** (`.github/workflows/update-data.yml`): the `update` job fetches and merges data, skips writing/committing/deploying when `hasMaterialDataChange()` finds no material change (ignoring `updatedAt` and fetch-only dates on community/scaled rows), and otherwise commits generated files and uploads `dist/` to the conditional `deploy` job (`changed == 'true'`). Both `ci.yml` and `update-data.yml` share a `production-deploy` concurrency group (`cancel-in-progress: false`).
- **Required repository secrets**: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
- **Deploy command**: `npx --yes wrangler@4.176.0 pages deploy dist --project-name=aiplanpick --branch=main`
- **Release protection**: deploy jobs use the GitHub `production` environment restricted to the `main` branch policy (no required reviewer gate, so scheduled daily deploys run unattended). Classic branch protection on `main` blocks force-pushes and branch deletion without requiring PR reviews or status checks that would block `GITHUB_TOKEN` data commits.

Security and caching headers are preconfigured in `public/_headers` (including `Cache-Control: public, max-age=0, must-revalidate` for `/data/*.json`, which keeps the daily data fresh, and `script-src 'self'`), and unknown paths return `public/404.html` with a real 404 status. The theme bootstrap is same-origin and there is no executable inline script (JSON-LD is non-executable data); there is no SPA fallback because the app has no client-side routes.

After attaching a custom domain, enable **Always Use HTTPS** and update every absolute URL together: canonical/OG/Twitter/JSON-LD URLs in `index.html`, `public/robots.txt`, and `public/sitemap.xml`.

## Data Independence & Advertising Policy

- AiPlanPick does not sell subscriptions, reseller access, or affiliate links. Ad slots are hidden until an independent monetization policy is approved (`src/components/AdSlot.tsx`), so rankings are not influenced by commissions.
- Data freshness is shown in the UI (`Data updated`, `Live sync OK` / `Fallback active` / `Stale data (count)`) and in `public/data/data-freshness.csv` (with `freshness_basis`: measured/manual/upstream/fetch/unknown); missing or stale facts (>30 days) are enumerated in `public/data/data-gaps.csv` (`stale_multiplier`).
- Measured plan multipliers use independent weekly API-value measurements (`data/overrides.json` `measuredBasis`, 92% cache-read traffic split) rather than marketing tier ratios. Values stored in `measuredMonthlyMultiplier` must be monthly equivalents of those measurements. Unmeasured plans retain community or scaled values and are labeled accordingly.
- Model scores are `curated` by default (`scoreSource`, optional `scoreVersion`/`scoreVerifiedAt`); an Artificial Analysis Intelligence Index sync via `AA_INDEX_URL` requires HTTPS, the approved `v5.1.1` version and a valid verification date, followed by final schema validation.

## Open Data Licenses

- **API Prices**: [BerriAI/litellm](https://github.com/BerriAI/litellm) (MIT) / [pydantic/genai-prices](https://github.com/pydantic/genai-prices) (MIT)
- **Subscription Multipliers**: [mahonzhan/awesome-coding-plan](https://github.com/mahonzhan/awesome-coding-plan) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) — modified and reprocessed by AiPlanPick with outlier guards and manual overrides.
- **Measured Comparison Data**: [Wokey coding-plan comparison](https://wokey.ai/coding-plan-comparison) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) — the dataset JSON-LD declares this license; modified and reprocessed by AiPlanPick with attribution.
