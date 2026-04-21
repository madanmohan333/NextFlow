"use client";

import { Play } from "lucide-react";
import { useMemo } from "react";
import { NodeShell, connectedInputClass } from "@/components/workflow/node-shell";
import { useWorkflowStore, type WorkflowNodeProps } from "@/components/workflow/store";
import { UploadField } from "@/components/workflow/upload-field";
import { isInputConnected } from "@/lib/graph";

function useNodeActions(id: string) {
  const edges = useWorkflowStore((state) => state.edges);
  const updateNodeValues = useWorkflowStore((state) => state.updateNodeValues);
  return { edges, updateNodeValues, disabled: (inputId: string) => isInputConnected(edges, id, inputId) };
}

export function TextNode(props: WorkflowNodeProps) {
  const { id, data } = props;
  const { updateNodeValues } = useNodeActions(id);
  const text = typeof data.values.text === "string" ? data.values.text : "";
  return (
    <NodeShell {...props}>
      <textarea className={connectedInputClass(false)} rows={5} value={text} placeholder="Write text..." onChange={(event) => updateNodeValues(id, { text: event.target.value })} />
    </NodeShell>
  );
}

export function UploadImageNode(props: WorkflowNodeProps) {
  const { id, data } = props;
  const { updateNodeValues } = useNodeActions(id);
  const url = typeof data.values.url === "string" ? data.values.url : "";
  return (
    <NodeShell {...props}>
      <UploadField accept=".jpg,.jpeg,.png,.webp,.gif" mediaType="image" value={url} onChange={(next) => updateNodeValues(id, { url: next })} />
    </NodeShell>
  );
}

export function UploadVideoNode(props: WorkflowNodeProps) {
  const { id, data } = props;
  const { updateNodeValues } = useNodeActions(id);
  const url = typeof data.values.url === "string" ? data.values.url : "";
  return (
    <NodeShell {...props}>
      <UploadField accept=".mp4,.mov,.webm,.m4v" mediaType="video" value={url} onChange={(next) => updateNodeValues(id, { url: next })} />
    </NodeShell>
  );
}

export function LlmNode(props: WorkflowNodeProps) {
  const { id, data } = props;
  const { updateNodeValues, disabled } = useNodeActions(id);
  const model = typeof data.values.model === "string" ? data.values.model : "gemini-2.0-flash";
  const systemPrompt = typeof data.values.system_prompt === "string" ? data.values.system_prompt : "";
  const userMessage = typeof data.values.user_message === "string" ? data.values.user_message : "";
  const response = typeof data.outputs?.output === "string" ? data.outputs.output : "";
  const models = useMemo(() => ["gemini-2.0-flash", "gemini-1.5-pro", "gemini-1.5-flash", "gemini-1.0-pro"], []);

  async function runSingle() {
    await fetch(`/api/workflows/${useWorkflowStore.getState().workflowId}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "single", selectedNodeIds: [id] })
    });
  }

  return (
    <NodeShell {...props}>
      <select className={connectedInputClass(false)} value={model} onChange={(event) => updateNodeValues(id, { model: event.target.value })}>
        {models.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <textarea className={connectedInputClass(disabled("system_prompt"))} disabled={disabled("system_prompt")} rows={2} value={systemPrompt} placeholder="System prompt" onChange={(event) => updateNodeValues(id, { system_prompt: event.target.value })} />
      <textarea className={connectedInputClass(disabled("user_message"))} disabled={disabled("user_message")} rows={3} value={userMessage} placeholder="User message" onChange={(event) => updateNodeValues(id, { user_message: event.target.value })} />
      <button className="flex w-full items-center justify-center gap-2 rounded-md bg-white px-3 py-2 text-xs font-medium text-black hover:bg-white/90" onClick={() => void runSingle()}>
        <Play className="h-3.5 w-3.5" />
        Run
      </button>
      {response ? <div className="max-h-44 overflow-auto rounded-md border border-white/10 bg-black/30 p-2 text-xs leading-5 text-white/85">{response}</div> : null}
    </NodeShell>
  );
}

export function CropImageNode(props: WorkflowNodeProps) {
  const { id, data } = props;
  const { updateNodeValues, disabled } = useNodeActions(id);
  const numberValue = (key: string, fallback: number) => (typeof data.values[key] === "number" ? data.values[key] : fallback);
  return (
    <NodeShell {...props}>
      {[
        ["x_percent", "X %", 0],
        ["y_percent", "Y %", 0],
        ["width_percent", "Width %", 100],
        ["height_percent", "Height %", 100]
      ].map(([key, label, fallback]) => (
        <label key={key} className="block text-[11px] text-white/45">
          {label}
          <input
            className={connectedInputClass(disabled(String(key)))}
            disabled={disabled(String(key))}
            type="number"
            value={numberValue(String(key), Number(fallback))}
            onChange={(event) => updateNodeValues(id, { [String(key)]: Number(event.target.value) })}
          />
        </label>
      ))}
    </NodeShell>
  );
}

export function ExtractFrameNode(props: WorkflowNodeProps) {
  const { id, data } = props;
  const { updateNodeValues, disabled } = useNodeActions(id);
  const timestamp = typeof data.values.timestamp === "string" || typeof data.values.timestamp === "number" ? data.values.timestamp : 0;
  return (
    <NodeShell {...props}>
      <label className="block text-[11px] text-white/45">
        Timestamp
        <input className={connectedInputClass(disabled("timestamp"))} disabled={disabled("timestamp")} value={timestamp} placeholder="10 or 50%" onChange={(event) => updateNodeValues(id, { timestamp: event.target.value })} />
      </label>
    </NodeShell>
  );
}

export const nodeTypes = {
  text: TextNode,
  uploadImage: UploadImageNode,
  uploadVideo: UploadVideoNode,
  llm: LlmNode,
  cropImage: CropImageNode,
  extractFrame: ExtractFrameNode
};
