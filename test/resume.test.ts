import { expect, test, vi } from 'vitest';
import { spawn } from 'node:child_process';
import * as path from 'node:path';
import * as fs from 'node:fs';
import * as os from 'node:os';

test('resume after crash', async () => {
  const baseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'resume-test-'));
  const logFile = path.join(baseDir, 'runs', 'run-001', 'log.jsonl');

  const runChild = () => {
    return spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
      env: { ...process.env, GS_BASE_DIR: baseDir, GS_STEP_MS: '500' }
    });
  };

  const waitForStep3 = async () => {
    while (true) {
      if (fs.existsSync(logFile)) {
        const logs = fs.readFileSync(logFile, 'utf-8');
        if (logs.includes('Step 3/6 done')) return;
      }
      await new Promise(r => setTimeout(r, 100));
    }
  };

  // 1. Start and wait for step 3
  const child1 = runChild();
  await waitForStep3();
  child1.kill('SIGKILL');
  await new Promise(r => child1.on('exit', r));

  // 2. Start again, should resume
  const child2 = runChild();
  await new Promise(r => child2.on('exit', r));

  // 3. Check logs
  const logs = fs.readFileSync(logFile, 'utf-8');
  expect(logs.includes('RESUMED task dummy at step 4/6')).toBe(true);
  expect((logs.match(/Step \d\/6 started/g) || []).length).toBe(7);
  expect((logs.match(/Step \d\/6 done/g) || []).length).toBe(6);

  // 4. Run a second time, should finish fully without resume
  const child3 = runChild();
  await new Promise(r => child3.on('exit', r));
  const logs2 = fs.readFileSync(logFile, 'utf-8');
  // Should have exactly 12 started logs total (6+6)
  expect((logs2.match(/Step \d\/6 started/g) || []).length).toBe(13);
  
}, 60000);
