import { AgentWorkflowRunner, OmegaRuntime, ToolRegistry, defineWorkflow, inputStep, toolStep, outputStep, tool, AgentWorkflowStreamEvent } from '@future-agi/omega-core';
import { log } from './lib/log';
import { loadCheckpoint, saveCheckpoint } from './lib/checkpoint';

const baseDir = process.env.GS_BASE_DIR || process.cwd();
const delay = Number(process.env.GS_STEP_MS || 3000);
const runId = 'run-001';

type Checkpoint = NonNullable<AgentWorkflowStreamEvent['checkpoint']>;

type State = { finished: boolean; checkpoint: Checkpoint };

const t = tool({ name: 'work', description: 'one step', inputSchema: { step: 'number' }, execute: async ({ step }) => {
  log(baseDir, runId, `Step ${step}/6 started`);
  await new Promise(resolve => setTimeout(resolve, delay));
  log(baseDir, runId, `Step ${step}/6 done`);
  return { step };
} });
const tools = new ToolRegistry(); tools.register(t);
const runtime = new OmegaRuntime({ tools });

const onEvent = (event: AgentWorkflowStreamEvent) => {
  if (event.kind !== 'workflow.checkpointed' || !event.checkpoint) return;
  saveCheckpoint<State>(baseDir, runId, { finished: false, checkpoint: event.checkpoint });
};
const runner = new AgentWorkflowRunner({ runtime, agents: [], onEvent });
const { workflow } = defineWorkflow({ id: 'dummy', name: 'Dummy', steps: [
    inputStep(),
    toolStep('step1', 'work', { arguments: { step: 1 } }),
    toolStep('step2', 'work', { arguments: { step: 2 } }),
    toolStep('step3', 'work', { arguments: { step: 3 } }),
    toolStep('step4', 'work', { arguments: { step: 4 } }),
    toolStep('step5', 'work', { arguments: { step: 5 } }),
    toolStep('step6', 'work', { arguments: { step: 6 } }),
    outputStep('final', { inputFrom: 'nodes.step6.content' })
] });

async function run() {
  const saved = loadCheckpoint<State>(baseDir, runId);

  if (saved && !saved.finished) {
    log(baseDir, runId, `RESUMED task dummy at step ${saved.checkpoint.nextNodeIds[0].replace('step', '')}/6`);
    await runner.resume(workflow, { input: saved.checkpoint.state.input }, { checkpoint: saved.checkpoint });
  } else {
    await runner.run(workflow, { input: {} });
  }
  saveCheckpoint<State>(baseDir, runId, { finished: true, checkpoint: saved?.checkpoint || ({} as Checkpoint) });
}

run().catch(console.error);
