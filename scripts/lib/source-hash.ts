import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { OverridesFile, TaskPresetsFile } from '../../src/lib/types.ts';

const PIPELINE_LOGIC_FILES = [
  new URL('./parsers.ts', import.meta.url),
  new URL('./aa-index.ts', import.meta.url),
  new URL('../../src/lib/tiers.ts', import.meta.url),
  new URL('./source-hash.ts', import.meta.url),
];

/** Stable hash of the hand-edited inputs used to detect stale generated artifacts. */
export function hashSourceJson(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

/** Hash hand-edited inputs together with the merge/tier logic that produced the outputs. */
export async function computeSourceHash(
  overrides: OverridesFile,
  taskPresets: TaskPresetsFile
): Promise<string> {
  const logicSources = await Promise.all(
    PIPELINE_LOGIC_FILES.map(async (fileUrl) => {
      const raw = await readFile(fileUrl, 'utf-8');
      return raw.replace(/\r\n/g, '\n');
    })
  );
  return hashSourceJson({
    overrides,
    taskPresets,
    pipelineHash: createHash('sha256').update(logicSources.join('\n\0\n')).digest('hex'),
  });
}
