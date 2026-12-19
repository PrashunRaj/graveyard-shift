import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';

export const saveCheckpoint = <T>(baseDir: string, runId: string, value: T) => {
  const dir = resolve(baseDir, 'state', runId);
  const file = resolve(dir, 'checkpoint.json');
  const tmpFile = resolve(dir, 'checkpoint.json.tmp');

  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  writeFileSync(tmpFile, JSON.stringify(value, null, 2));
  renameSync(tmpFile, file);
};

export const loadCheckpoint = <T>(baseDir: string, runId: string): T | null => {
  const file = resolve(baseDir, 'state', runId, 'checkpoint.json');
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf-8'));
};
