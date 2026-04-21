import type { Edge, Node } from "@xyflow/react";

export type PortType = "text" | "image" | "video" | "number";
export type NodeKind = "text" | "uploadImage" | "uploadVideo" | "llm" | "cropImage" | "extractFrame";
export type ExecutionStatus = "idle" | "running" | "success" | "failed" | "skipped";
export type WorkflowRunStatus = "RUNNING" | "SUCCESS" | "FAILED" | "PARTIAL";
export type WorkflowRunScope = "FULL" | "PARTIAL" | "SINGLE";

export type FieldValues = Record<string, string | number | string[] | null | undefined>;

export type NextFlowNodeData = {
  label: string;
  kind: NodeKind;
  values: FieldValues;
  outputs?: FieldValues;
  status?: ExecutionStatus;
  error?: string | null;
  executionTime?: number;
};

export type NextFlowNode = Node<NextFlowNodeData, NodeKind>;
export type NextFlowEdge = Edge<{ portType: PortType }>;

export type NodeResultStatus = "SUCCESS" | "FAILED" | "SKIPPED";

export type NodeResult = {
  nodeId: string;
  nodeType: NodeKind;
  status: NodeResultStatus;
  inputs: FieldValues;
  outputs: FieldValues;
  executionTime: number;
  error: string | null;
};

export type WorkflowDocument = {
  id: string;
  name: string;
  description: string | null;
  nodes: NextFlowNode[];
  edges: NextFlowEdge[];
  updatedAt?: string;
};

export type HistoryRun = {
  id: string;
  workflowId: string;
  status: WorkflowRunStatus;
  scope: WorkflowRunScope;
  duration: number;
  createdAt: string;
  nodeResults: NodeResult[];
};

export type PortDefinition = {
  id: string;
  label: string;
  type: PortType;
  required?: boolean;
  multiple?: boolean;
};

export const nodeDefinitions: Record<NodeKind, { title: string; inputs: PortDefinition[]; outputs: PortDefinition[] }> = {
  text: {
    title: "Text Node",
    inputs: [],
    outputs: [{ id: "output", label: "Text", type: "text" }]
  },
  uploadImage: {
    title: "Upload Image Node",
    inputs: [],
    outputs: [{ id: "output", label: "Image", type: "image" }]
  },
  uploadVideo: {
    title: "Upload Video Node",
    inputs: [],
    outputs: [{ id: "output", label: "Video", type: "video" }]
  },
  llm: {
    title: "Run LLM Node",
    inputs: [
      { id: "system_prompt", label: "System", type: "text" },
      { id: "user_message", label: "Message", type: "text", required: true },
      { id: "images", label: "Images", type: "image", multiple: true }
    ],
    outputs: [{ id: "output", label: "Response", type: "text" }]
  },
  cropImage: {
    title: "Crop Image Node",
    inputs: [
      { id: "image_url", label: "Image", type: "image", required: true },
      { id: "x_percent", label: "X", type: "number" },
      { id: "y_percent", label: "Y", type: "number" },
      { id: "width_percent", label: "Width", type: "number" },
      { id: "height_percent", label: "Height", type: "number" }
    ],
    outputs: [{ id: "output", label: "Image", type: "image" }]
  },
  extractFrame: {
    title: "Extract Frame from Video Node",
    inputs: [
      { id: "video_url", label: "Video", type: "video", required: true },
      { id: "timestamp", label: "Time", type: "number" }
    ],
    outputs: [{ id: "output", label: "Frame", type: "image" }]
  }
};

export const quickAccessNodes: Array<{ kind: NodeKind; label: string }> = [
  { kind: "text", label: "Text Node" },
  { kind: "uploadImage", label: "Upload Image Node" },
  { kind: "uploadVideo", label: "Upload Video Node" },
  { kind: "llm", label: "Run LLM Node" },
  { kind: "cropImage", label: "Crop Image Node" },
  { kind: "extractFrame", label: "Extract Frame from Video Node" }
];
