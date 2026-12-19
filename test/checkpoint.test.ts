import { describe, it, expect } from 'vitest';
import { saveCheckpoint, loadCheckpoint } from '../src/lib/checkpoint';
import fs from 'node:fs';
import path from 'node:path';

describe('checkpoint', () => {
  it('should save and load a checkpoint', () => {
    const runId = 'test-run-checkpoint';
    const checkpoint = { taskId: 'task-1', step: 2, data: { status: 'ok' } };
    
    saveCheckpoint(runId, checkpoint);
    
    const loaded = loadCheckpoint(runId);
    expect(loaded).toEqual(checkpoint);
  });
});
