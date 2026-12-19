import { appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export const log = (runId: string, message: string) => {
  const dir = resolve('runs', runId);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  const logFile = resolve(dir, 'log.jsonl');
  const entry = {
    timestamp: new Date().toISOString(),
    message
  };
  appendFileSync(logFile, JSON.stringify(entry) + '\n');
};
