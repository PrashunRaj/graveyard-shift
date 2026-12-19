import { defineWorkflow, inputStep, toolStep, outputStep, ToolRegistry, OmegaRuntime, AgentWorkflowRunner } from '@future-agi/omega-core';
import { log } from './lib/log';
import { loadCheckpoint, saveCheckpoint } from './lib/checkpoint';

const registry = new ToolRegistry();

const dummyTool = async (input: any) => {
  await new Promise(resolve => setTimeout(resolve, 3000));
  return { status: 'completed' };
};

registry.register('dummy', dummyTool);

const workflow = defineWorkflow({
  name: 'dummy-workflow',
  steps: [
    inputStep('start'),
    toolStep('step1', 'dummy'),
    toolStep('step2', 'dummy'),
    toolStep('step3', 'dummy'),
    toolStep('step4', 'dummy'),
    toolStep('step5', 'dummy'),
    toolStep('step6', 'dummy'),
    outputStep('output'),
  ],
});

const runtime = new OmegaRuntime();
const runner = new AgentWorkflowRunner({ runtime, journal: false });

const taskId = 'task-123';
const runId = 'run-001';

async function run() {
  const checkpoint = loadCheckpoint(runId);

  if (checkpoint) {
    console.log(`RESUMED task ${taskId} at step ${checkpoint.step + 1}/6`);
    await runner.resume((workflow as any).workflow, { input: checkpoint.data }, { checkpoint: { state: { input: checkpoint.data, stepIndex: checkpoint.step } } as any });
  } else {
    await runner.run((workflow as any).workflow, { input: {} });
  }
}

// Listen for checkpoint events
(runtime as any).on('event', (event: any) => {
  if (event.kind === 'workflow.checkpointed') {
    saveCheckpoint(runId, { taskId, step: event.checkpoint.state.stepIndex, data: event.checkpoint.state.input });
  }
});

run().catch(console.error);
