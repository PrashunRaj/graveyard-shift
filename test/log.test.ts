import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { log } from '../src/lib/log';
import fs from 'node:fs';
import path from 'node:path';

describe('log', () => {
  it('should create a log file and append entries', () => {
    const runId = 'test-run';
    log(runId, 'test message');
    
    const logPath = path.resolve('runs', runId, 'log.jsonl');
    expect(fs.existsSync(logPath)).toBe(true);
    
    const content = fs.readFileSync(logPath, 'utf-8');
    const lines = content.trim().split('\n');
    const entry = JSON.parse(lines[0]);
    expect(entry.message).toBe('test message');
    expect(entry.timestamp).toBeDefined();
  });
});
