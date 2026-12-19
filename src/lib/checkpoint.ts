import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, unlinkSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

export interface Checkpoint {
  taskId: string;
  step: number;
  data: any;
}

export const saveCheckpoint = (runId: string, checkpoint: Checkpoint) => {
  const dir = resolve('state', runId);
  const file = resolve(dir, 'checkpoint.json');
  const tmpFile = resolve(dir, 'checkpoint.json.tmp');
  
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  
  writeFileSync(tmpFile, JSON.stringify(checkpoint, null, 2));
  renameSync(tmpFile, file);
};

export const loadCheckpoint = (runId: string): Checkpoint | null => {
  const file = resolve('state', runId, 'checkpoint.json');
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf-8'));
};
