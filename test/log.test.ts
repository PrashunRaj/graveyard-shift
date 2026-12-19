import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { log } from '../src/lib/log';
import fs from 'node:fs';
import path from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('log', () => {
  let baseDir: string;

  beforeEach(() => {
    baseDir = mkdtempSync(join(tmpdir(), 'gs-'));
  });

  afterEach(() => {
    rmSync(baseDir, { recursive: true, force: true });
  });

  it('should create a log file and append entries', () => {
    const runId = 'test-run';
    log(baseDir, runId, 'test message 1');
    log(baseDir, runId, 'test message 2');
    
    const logPath = join(baseDir, 'runs', runId, 'log.jsonl');
    expect(fs.existsSync(logPath)).toBe(true);
    
    const content = fs.readFileSync(logPath, 'utf-8');
    const lines = content.trim().split('\n');
    expect(lines.length).toBe(2);
    
    const entry1 = JSON.parse(lines[0]);
    expect(entry1.message).toBe('test message 1');
    expect(entry1.timestamp).toBeDefined();

    const entry2 = JSON.parse(lines[1]);
    expect(entry2.message).toBe('test message 2');
  });
});
