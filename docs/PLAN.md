# Graveyard Shift — build plan

> Night Shift hackathon (WeMakeDevs × Sonar × Future AGI), Dec 17–23 2026.
> Built with **Tirion**, runs on **Omega**, every change gated by **SonarQube**.

## One line

Every night, a crew of Omega agents finds the code that has no tests, has Tirion write tests for it,
throws away "zombie tests" (tests that still pass when the code is broken), and opens a pull request
only when the tests are real and the SonarQube quality gate passes. In the morning you get an honest report.

## Repos

| Repo | What it is | SonarQube Cloud project |
|---|---|---|
| `graveyard-shift` (this repo) | The agent crew | Yes — gate must pass on `main` |
| `<you>/<target>` (a fork) | The real codebase the crew writes tests for | Yes — the crew reads coverage from it and checks every PR against its gate |

The crew only ever pushes branches and opens PRs on **the fork**. It never pushes to `main`, never merges,
never touches the upstream project. A human approves in the morning.

## The crew (Omega agents)

| Agent | Role | LLM? | Hands off to |
|---|---|---|---|
| **Scout** | Pulls per-file uncovered lines from the SonarQube Web API for the target project, ranks candidates (small, pure, many uncovered lines first), skips anything already done or rejected twice, writes the night's queue | Gemini Flash, only to rank/explain | Writer |
| **Writer** | Runs Tirion headless in the target workspace to write a test file for one target function. Tirion has SonarQube (Vortex) checks on | via Tirion | Verifier |
| **Verifier** | 1. New test passes on the original code. 2. **Mutation check**: apply small mutations to the function under test (flip comparison, flip boolean, change arithmetic operator, replace return value); the test must FAIL on most of them. 3. Whole suite still passes. Fails → back to Writer once with the reason, then dropped as "zombie" or "flaky" | No (plain code) | Night Manager |
| **Night Manager** | Owns the run: checkpoints, pacing, retries, budget caps. Pushes the branch, opens a **draft** PR on the fork, waits for the SonarQube Cloud quality gate on that PR, marks it "ready for review" only if it passed. Writes the morning report | Gemini Flash, for the report text | — |

## The pipeline for one task (6 steps, each one checkpointed)

```
1 pick      Scout chooses target function            -> checkpoint
2 write     Writer runs tirion --prompt               -> checkpoint (test file path, tirion session id)
3 pass      Verifier runs the new test on original    -> checkpoint
4 mutate    Verifier runs mutations, one at a time    -> checkpoint AFTER EACH MUTATION
5 gate      Manager pushes branch, opens draft PR,
            polls SonarQube quality gate for the PR   -> checkpoint (PR number, gate status)
6 report    Manager records the outcome               -> checkpoint, task done
```

On restart the crew reads the checkpoint store and resumes **the same task at the same step**
(mid-mutation it resumes at the next mutation). Finished tasks are never redone. The log shows
`RESUMED task #8 at step 4/6 (mutation 3/7)`.

Safety on restart: before resuming step 4, the Verifier restores the source file from git
(`git checkout -- <file>`) so a crash mid-mutation can never leave broken code behind.

## Headless Tirion call (Writer)

```
tirion --cd workspace/<target> \
       --mode build \
       --prompt-permission-mode fail-on-ask \
       --max-model-requests 25 \
       --timeout 600 \
       --format result-json --result-file state/tirion/<taskId>.json \
       --prompt "<task prompt>"
```
Exit codes: 0 ok, 1 incomplete/failed, 75 provider connection failed (retry with backoff), 130/143 interrupted.

## Files

```
src/
  agents/scout.ts           SonarQube coverage -> ranked queue
  agents/writer.ts          tirion headless wrapper
  agents/verifier.ts        run test, mutation check
  agents/manager.ts         run loop, PR, quality gate, report
  lib/sonar.ts              SonarQube Cloud Web API client
  lib/github.ts             branch / draft PR / ready-for-review via gh or REST
  lib/mutate.ts             tiny mutation engine (no external mutation framework)
  lib/checkpoint.ts         Omega memory / disk checkpoint store
  lib/log.ts                timestamped JSONL logger -> runs/<runId>/log.jsonl
  lib/pace.ts               rate-limit pacing, 429 backoff, nightly caps
  report/morning.ts         markdown + HTML + Discord webhook
  index.ts                  `npm run night` / `npm run resume` / `npm run report`
test/                       our own unit tests (the gate on THIS repo needs coverage too)
runs/                       committed run logs + morning reports (proof of the 6-hour run)
state/                      checkpoints (git-ignored)
workspace/                  clone of the target fork (git-ignored)
```

## Config (.env)

```
GEMINI_API_KEY=            # Omega agents (gemini-2.5-flash)
GITHUB_TOKEN=              # fine-grained, access to the fork only
SONAR_TOKEN=               # SonarQube Cloud user token
SONAR_ORG=
SONAR_TARGET_PROJECT_KEY=  # the fork's project key
TARGET_REPO=               # owner/name of the fork
DISCORD_WEBHOOK_URL=       # optional, morning report
MAX_TASKS_PER_NIGHT=40
MIN_SECONDS_BETWEEN_LLM_CALLS=8
RUN_HOURS=7
```

## Morning report (runs/<runId>/morning-report.md + .html, and Discord)

- Coverage before → after (from SonarQube)
- Tests ready for review (PR links), tests rejected and why
- **Zombie tests caught** (passed even with the code broken)
- Crashes and resumes, with times and the step they resumed from
- What needs a human (odd behaviour the tests revealed, PRs to approve)
- Honest failures: rate limits hit, tasks dropped, gate failures

## Rules we keep

- No secrets committed; `.env.example` only.
- Never weaken the SonarQube gate (on either project).
- Logs are real and append-only; the 6-hour run is real.
- Code in this repo is written with Tirion; commit often so the history shows it.

## Schedule

| Day | Goal |
|---|---|
| Wed 17 | Setup, repos, SonarQube projects, Tirion+Vortex connected, scaffold + checkpoint + logger |
| Thu 18 | Scout (SonarQube API) + Writer (tirion headless) working on one task end to end |
| Fri 19 | Verifier + mutation engine, PR + quality-gate step |
| Sat 20 | Crash-safety tested hard, pacing, morning report; 1–2 h trial run. **Night: first 6-hour run** |
| Sun 21 | Fix what broke. **Night: second (backup) 6-hour run** |
| Mon 22 | README, own-repo test coverage, gate green, record demo video |
| Tue 23 | Submit (deadline 11:59 PM IST), feedback form, X + LinkedIn posts |
