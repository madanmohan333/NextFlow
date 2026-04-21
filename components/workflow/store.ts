"use client";

import { create } from "zustand";
import { addEdge, applyEdgeChanges, applyNodeChanges, type Connection, type EdgeChange, type NodeChange, type NodeProps, type XYPosition } from "@xyflow/react";
import { canConnect, getPortType } from "@/lib/graph";
import { sampleEdges, sampleNodes } from "@/lib/sample-workflow";
import { nodeDefinitions, type FieldValues, type NextFlowEdge, type NextFlowNode, type NodeKind, type WorkflowDocument, type HistoryRun } from "@/lib/types";

type Snapshot = { nodes: NextFlowNode[]; edges: NextFlowEdge[] };

type WorkflowStore = {
  workflowId: string | null;
  name: string;
  description: string | null;
  nodes: NextFlowNode[];
  edges: NextFlowEdge[];
  history: HistoryRun[];
  past: Snapshot[];
  future: Snapshot[];
  selectedNodeIds: string[];
  setWorkflow: (workflow: WorkflowDocument) => void;
  setHistory: (runs: HistoryRun[]) => void;
  pushHistory: (run: HistoryRun) => void;
  onNodesChange: (changes: NodeChange<NextFlowNode>[]) => void;
  onEdgesChange: (changes: EdgeChange<NextFlowEdge>[]) => void;
  connect: (connection: Connection) => void;
  addNode: (kind: NodeKind, position: XYPosition) => void;
  updateNodeValues: (nodeId: string, values: FieldValues) => void;
  updateNodeOutput: (nodeId: string, outputs: FieldValues) => void;
  setNodeStatus: (nodeId: string, status: NextFlowNode["data"]["status"], error?: string | null, executionTime?: number) => void;
  deleteNode: (nodeId: string) => void;
  undo: () => void;
  redo: () => void;
  exportDocument: () => WorkflowDocument;
};

function snapshot(nodes: NextFlowNode[], edges: NextFlowEdge[]): Snapshot {
  return { nodes, edges };
}

function withHistory(state: WorkflowStore, nodes: NextFlowNode[], edges: NextFlowEdge[]) {
  return {
    nodes,
    edges,
    past: [...state.past.slice(-39), snapshot(state.nodes, state.edges)],
    future: []
  };
}

function defaultValues(kind: NodeKind): FieldValues {
  if (kind === "text") return { text: "" };
  if (kind === "uploadImage" || kind === "uploadVideo") return { url: "" };
  if (kind === "llm") return { model: "gemini-2.0-flash", system_prompt: "", user_message: "", images: [] };
  if (kind === "cropImage") return { image_url: "", x_percent: 0, y_percent: 0, width_percent: 100, height_percent: 100 };
  return { video_url: "", timestamp: 0 };
}

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  workflowId: null,
  name: "Product Marketing Kit Generator",
  description: "A multimodal LLM workflow with image, video, crop, frame extraction, and parallel branches.",
  nodes: sampleNodes,
  edges: sampleEdges,
  history: [],
  past: [],
  future: [],
  selectedNodeIds: [],
  setWorkflow: (workflow) =>
    set({
      workflowId: workflow.id,
      name: workflow.name,
      description: workflow.description,
      nodes: workflow.nodes,
      edges: workflow.edges,
      past: [],
      future: []
    }),
  setHistory: (runs) => set({ history: runs }),
  pushHistory: (run) => set((state) => ({ history: [run, ...state.history] })),
  onNodesChange: (changes) =>
    set((state) => {
      const nodes = applyNodeChanges(changes, state.nodes);
      const selectedNodeIds = nodes.filter((node) => node.selected).map((node) => node.id);
      return { ...withHistory(state, nodes, state.edges), selectedNodeIds };
    }),
  onEdgesChange: (changes) =>
    set((state) => {
      const edges = applyEdgeChanges(changes, state.edges);
      return withHistory(state, state.nodes, edges);
    }),
  connect: (connection) =>
    set((state) => {
      if (!canConnect(state.nodes, state.edges, connection)) return state;
      const source = state.nodes.find((node) => node.id === connection.source);
      const portType = source ? getPortType(source.data.kind, connection.sourceHandle, "output") : null;
      const edge: NextFlowEdge = {
        ...connection,
        id: `edge-${connection.source}-${connection.sourceHandle}-${connection.target}-${connection.targetHandle}-${Date.now()}`,
        animated: true,
        data: { portType: portType ?? "text" }
      };
      return withHistory(state, state.nodes, addEdge(edge, state.edges));
    }),
  addNode: (kind, position) =>
    set((state) => {
      const node: NextFlowNode = {
        id: `${kind}-${crypto.randomUUID()}`,
        type: kind,
        position,
        data: { label: nodeDefinitions[kind].title, kind, values: defaultValues(kind), status: "idle" }
      };
      return withHistory(state, [...state.nodes, node], state.edges);
    }),
  updateNodeValues: (nodeId, values) =>
    set((state) => ({
      nodes: state.nodes.map((node) => (node.id === nodeId ? { ...node, data: { ...node.data, values: { ...node.data.values, ...values } } } : node))
    })),
  updateNodeOutput: (nodeId, outputs) =>
    set((state) => ({
      nodes: state.nodes.map((node) => (node.id === nodeId ? { ...node, data: { ...node.data, outputs: { ...node.data.outputs, ...outputs } } } : node))
    })),
  setNodeStatus: (nodeId, status, error = null, executionTime) =>
    set((state) => ({
      nodes: state.nodes.map((node) => (node.id === nodeId ? { ...node, data: { ...node.data, status, error, executionTime } } : node))
    })),
  deleteNode: (nodeId) =>
    set((state) => withHistory(state, state.nodes.filter((node) => node.id !== nodeId), state.edges.filter((edge) => edge.source !== nodeId && edge.target !== nodeId))),
  undo: () =>
    set((state) => {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return {
        nodes: previous.nodes,
        edges: previous.edges,
        past: state.past.slice(0, -1),
        future: [snapshot(state.nodes, state.edges), ...state.future]
      };
    }),
  redo: () =>
    set((state) => {
      const next = state.future[0];
      if (!next) return state;
      return {
        nodes: next.nodes,
        edges: next.edges,
        past: [...state.past, snapshot(state.nodes, state.edges)],
        future: state.future.slice(1)
      };
    }),
  exportDocument: () => {
    const state = get();
    return {
      id: state.workflowId ?? "local",
      name: state.name,
      description: state.description,
      nodes: state.nodes,
      edges: state.edges
    };
  }
}));

export type WorkflowNodeProps = NodeProps<NextFlowNode>;
