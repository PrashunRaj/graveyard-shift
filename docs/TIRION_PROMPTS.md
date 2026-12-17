# Prompts for Tirion (paste one at a time, in order)

Rules for every step: Tirion writes the code, we commit after each step, Tirion fixes any SonarQube issue it finds.
Open Tirion in this folder first: `cd "C:\Users\BIT\Documents\NIght shift"` then `tirion`.
Always start a step with: "Read docs/PLAN.md first. Plan, then build only this step."

## Step 1: scaffold, logger, crash-safe checkpoint

Read docs/PLAN.md. Plan first, then build only step 1: a TypeScript Node project (Node 22+) for an Omega agent team. Install @future-agi/omega-core, @future-agi/omega-sdk and @future-agi/omega-memory from npm (never anything from the @omega scope). Use github.com/future-agi/omega examples/cookbook/39-crash-safe-workflow as the reference. Build only: src/lib/log.ts (timestamped JSONL logger writing runs/<runId>/log.jsonl, append-only, flushed on every line), src/lib/checkpoint.ts (saves task id + step number + step data to disk after every step, writes atomically, so a restarted process resumes from its last saved step) and src/index.ts with a dummy task of 6 steps that sleeps a few seconds between steps. Starting the program again after a kill must log "RESUMED task <id> at step <n>/6" and must not redo finished steps. Add vitest unit tests (with coverage) for log and checkpoint, a .env.example, a sonar-project.properties for project key PrashunRaj_graveyard-shift (organization prashunraj, lcov coverage report path coverage/lcov.info), and npm scripts: build, test, night, resume. Keep the SonarQube checks passing.

## Step 2: Scout

Build only the Scout. src/lib/sonar.ts: a small client for the SonarQube Cloud (EU, https://sonarcloud.io/api) Web API using SONAR_TOKEN from the environment, with retry and backoff. src/agents/scout.ts: for the target project (SONAR_TARGET_PROJECT_KEY) list files with the most uncovered lines (api/measures/component_tree with uncovered_lines, sorted descending), then pick candidate functions: small and pure first, skip files already done or rejected twice (read from the checkpoint store), and write the night's queue to state/queue.json. Unit tests with a mocked fetch. Never print the token.

## Step 3: Writer (Tirion headless)

Build only the Writer. src/agents/writer.ts runs Tirion headless as a child process: tirion --cd workspace/<target> --mode build --prompt-permission-mode fail-on-ask --max-model-requests 25 --timeout 600 --format result-json --result-file state/tirion/<taskId>.json --prompt "<task prompt>". The task prompt asks Tirion to write ONE test file for ONE named function in the target repo, following that repo's existing test style (mocha), and to touch nothing else. Handle exit codes: 0 ok, 1 incomplete or failed, 75 provider connection failed (retry with backoff), 130/143 interrupted. Log the command (never any secret), the exit code and the result file path. Unit tests with a fake tirion executable.

## Step 4: Verifier and mutation check

Build only the Verifier (plain code, no LLM): (1) run the new test on the original code, it must pass, run it 3 times to detect flakiness; (2) mutation check in src/lib/mutate.ts: apply small mutations one at a time to the function under test (flip a comparison, flip a boolean, change an arithmetic operator, replace a return value), run the new test after each, the test must fail for most mutations; always restore the file with git checkout -- <file> before and after, and checkpoint after every mutation so a crash mid-way resumes at the next mutation; (3) the whole suite still passes. Output a verdict: real, zombie or flaky, with the mutation score. Unit tests.

## Step 5: Night Manager

Build only the Night Manager: the run loop with a hard stop after RUN_HOURS and MAX_TASKS_PER_NIGHT, pacing between model calls, backoff on 429, checkpoint after every step, and on restart resume the same task at the same step. For a verified test: create a branch on the fork, commit, push, open a DRAFT pull request on the fork only (never upstream), wait for the SonarQube quality gate of that pull request (api/qualitygates/project_status?projectKey=<key>&pullRequest=<n>), and mark it ready for review only if the gate is OK. Never merge. Unit tests with mocked GitHub and SonarQube.

## Step 6: Morning report

Build only the morning report: runs/<runId>/morning-report.md and .html, plus an optional Discord webhook post. Contents: coverage before and after, tests ready for review with PR links, rejected tests and why, zombie tests caught, crashes and resumes with the step they resumed from, what needs a human, honest failures (rate limits, dropped tasks, gate failures). Keep it short, honest and a bit funny. Unit tests.
