import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { saveCheckpoint, loadCheckpoint } from '../src/lib/checkpoint';
import fs from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('checkpoint', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'gs-'));
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  it('should save and load a checkpoint', () => {
    const runId = 'test-run-checkpoint';
    const checkpoint = { taskId: 'task-1', step: 2, data: { status: 'ok' } };
    
    saveCheckpoint(baseDir, runId, checkpoint);
    
    const loaded = loadCheckpoint(baseDir, runId);
    expect(loaded).toEqual(checkpoint);
    expect(fs.existsSync(join(baseDir, 'state', runId, 'checkpoint.json.tmp'))).toBe(false);
  });

  it('should return null if checkpoint does not exist', () => {
    const loaded = loadCheckpoint(baseDir, 'non-existent');
    expect(loaded).toBeNull();
  });

  it('should overwrite existing checkpoint', () => {
    const runId = 'test-overwrite';
    const c1 = { val: 1 };
    const c2 = { val: 2 };
    
    saveCheckpoint(baseDir, runId, c1);
    saveCheckpoint(baseDir, runId, c2);
    
    const loaded = loadCheckpoint(baseDir, runId);
    expect(loaded).toEqual(c2);
    expect(fs.existsSync(join(baseDir, 'state', runId, 'checkpoint.json.tmp'))).toBe(false);
  });
});
