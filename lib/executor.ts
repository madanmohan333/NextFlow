import { collectInputs, topologicalBatches } from "@/lib/graph";
import type { CropImageTaskPayload, ExtractFrameTaskPayload, LlmTaskPayload, MediaTaskOutput, LlmTaskOutput } from "@/lib/task-types";
import type { ExecutionStatus, FieldValues, NextFlowEdge, NextFlowNode, NodeResult, WorkflowRunStatus } from "@/lib/types";
import { runCropImageTask, runExtractFrameTask } from "@/trigger/media";
import { runLlmTask } from "@/trigger/llm";

function asString(value: FieldValues[string], fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: FieldValues[string], fallback: number) {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return fallback;
}

function outputForPassthrough(node: NextFlowNode): FieldValues {
  if (node.data.kind === "text") return { output: asString(node.data.values.text) };
  if (node.data.kind === "uploadImage" || node.data.kind === "uploadVideo") return { output: asString(node.data.values.url) };
  return {};
}

async function executeNode(node: NextFlowNode, inputs: FieldValues): Promise<FieldValues> {
  if (node.data.kind === "text" || node.data.kind === "uploadImage" || node.data.kind === "uploadVideo") {
    return outputForPassthrough({ ...node, data: { ...node.data, values: inputs } });
  }

  if (node.data.kind === "llm") {
    const payload: LlmTaskPayload = {
      model: asString(inputs.model, "gemini-2.0-flash"),
      systemPrompt: asString(inputs.system_prompt),
      userMessage: asString(inputs.user_message),
      imageUrls: Array.isArray(inputs.images) ? inputs.images : []
    };
    const output = await runLlmTask(payload) as LlmTaskOutput;
    return { output: output.text };
  }

  if (node.data.kind === "cropImage") {
    const payload: CropImageTaskPayload = {
      imageUrl: asString(inputs.image_url),
      xPercent: asNumber(inputs.x_percent, 0),
      yPercent: asNumber(inputs.y_percent, 0),
      widthPercent: asNumber(inputs.width_percent, 100),
      heightPercent: asNumber(inputs.height_percent, 100)
    };
    const output = await runCropImageTask(payload) as MediaTaskOutput;
    return { output: output.resultUrl };
  }

  const payload: ExtractFrameTaskPayload = {
    videoUrl: asString(inputs.video_url),
    timestamp: asString(inputs.timestamp, "0")
  };
  const output = await runExtractFrameTask(payload) as MediaTaskOutput;
  return { output: output.resultUrl };
}

export async function executeWorkflow(nodes: NextFlowNode[], edges: NextFlowEdge[], selectedNodeIds?: string[]) {
  const start = Date.now();
  const results = new Map<string, FieldValues>();
  const nodeResults: NodeResult[] = [];
  const updatedNodes: NextFlowNode[] = nodes.map((node) => ({ ...node, data: { ...node.data, status: "idle" as ExecutionStatus, error: null } }));
  const batches = topologicalBatches(updatedNodes, edges, selectedNodeIds);

  for (const batch of batches) {
    await Promise.all(
      batch.map(async (node) => {
        const nodeStart = Date.now();
        const inputs = collectInputs(node, edges, results);
        try {
          const outputs = await executeNode(node, inputs);
          results.set(node.id, outputs);
          nodeResults.push({
            nodeId: node.id,
            nodeType: node.data.kind,
            status: "SUCCESS",
            inputs,
            outputs,
            executionTime: Date.now() - nodeStart,
            error: null
          });
          const target = updatedNodes.find((candidate) => candidate.id === node.id);
          if (target) target.data = { ...target.data, outputs, status: "success", executionTime: Date.now() - nodeStart, error: null };
        } catch (error) {
          const message = error instanceof Error ? error.message : "Node execution failed.";
          nodeResults.push({
            nodeId: node.id,
            nodeType: node.data.kind,
            status: "FAILED",
            inputs,
            outputs: {},
            executionTime: Date.now() - nodeStart,
            error: message
          });
          const target = updatedNodes.find((candidate) => candidate.id === node.id);
          if (target) target.data = { ...target.data, status: "failed", executionTime: Date.now() - nodeStart, error: message };
        }
      })
    );
  }

  const failed = nodeResults.some((result) => result.status === "FAILED");
  const status: WorkflowRunStatus = failed ? "FAILED" : "SUCCESS";
  return { status, duration: Date.now() - start, nodeResults, nodes: updatedNodes };
}
