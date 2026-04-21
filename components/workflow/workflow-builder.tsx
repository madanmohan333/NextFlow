"use client";

import { Background, Controls, MiniMap, ReactFlow, type NodeMouseHandler, useReactFlow } from "@xyflow/react";
import { Download, FolderOpen, Play, Redo2, Save, Upload, Wand2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlowProvider } from "@/components/providers/react-flow-provider";
import { HistoryPanel } from "@/components/workflow/history-panel";
import { LeftSidebar } from "@/components/workflow/left-sidebar";
import { nodeTypes } from "@/components/workflow/nodes";
import { useWorkflowStore } from "@/components/workflow/store";
import { canConnect } from "@/lib/graph";
import type { HistoryRun, NodeKind, WorkflowDocument } from "@/lib/types";
import { asErrorMessage } from "@/lib/utils";

function BuilderCanvas() {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();
  const [contextNode, setContextNode] = useState<{ id: string; x: number; y: number } | null>(null);
  const store = useWorkflowStore();

  const addAtCenter = useCallback(
    (kind: NodeKind) => {
      const rect = wrapperRef.current?.getBoundingClientRect();
      const point = screenToFlowPosition({ x: (rect?.left ?? 0) + (rect?.width ?? 800) / 2, y: (rect?.top ?? 0) + (rect?.height ?? 600) / 2 });
      store.addNode(kind, point);
    },
    [screenToFlowPosition, store]
  );

  async function loadInitial() {
    const workflowsResponse = await fetch("/api/workflows");
    if (workflowsResponse.ok) {
      const workflows = (await workflowsResponse.json()) as { workflows: WorkflowDocument[] };
      if (workflows.workflows[0]) {
        store.setWorkflow(workflows.workflows[0]);
      } else {
        await saveWorkflow(true);
      }
    }
    const historyResponse = await fetch("/api/history");
    if (historyResponse.ok) {
      const payload = (await historyResponse.json()) as { runs: HistoryRun[] };
      store.setHistory(payload.runs);
    }
  }

  async function saveWorkflow(createIfMissing = false) {
    const document = store.exportDocument();
    const body = JSON.stringify({ name: document.name, description: document.description, nodes: document.nodes, edges: document.edges });
    const method = store.workflowId && !createIfMissing ? "PUT" : "POST";
    const url = store.workflowId && !createIfMissing ? `/api/workflows/${store.workflowId}` : "/api/workflows";
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body });
    if (response.ok) {
      const payload = (await response.json()) as { workflow: WorkflowDocument };
      store.setWorkflow(payload.workflow);
    }
  }

  async function run(scope: "full" | "partial" | "single", selectedNodeIds?: string[]) {
    if (!store.workflowId) await saveWorkflow(true);
    const workflowId = useWorkflowStore.getState().workflowId;
    if (!workflowId) return;
    selectedNodeIds?.forEach((nodeId) => store.setNodeStatus(nodeId, "running"));
    const response = await fetch(`/api/workflows/${workflowId}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope, selectedNodeIds })
    });
    if (response.ok) {
      const payload = (await response.json()) as { run: HistoryRun; nodes: WorkflowDocument["nodes"] };
      store.pushHistory(payload.run);
      payload.nodes.forEach((node) => {
        store.setNodeStatus(node.id, node.data.status, node.data.error ?? null, node.data.executionTime);
        if (node.data.outputs) store.updateNodeOutput(node.id, node.data.outputs);
      });
    }
  }

  function exportWorkflow() {
    const blob = new Blob([JSON.stringify(store.exportDocument(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "nextflow-workflow.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importWorkflow(file: File) {
    try {
      const parsed = JSON.parse(await file.text()) as WorkflowDocument;
      store.setWorkflow({ id: store.workflowId ?? "local", name: parsed.name, description: parsed.description, nodes: parsed.nodes, edges: parsed.edges });
      await saveWorkflow();
    } catch (error) {
      console.error(asErrorMessage(error));
    }
  }

  const onNodeContextMenu: NodeMouseHandler = useCallback((event, node) => {
    event.preventDefault();
    setContextNode({ id: node.id, x: event.clientX, y: event.clientY });
  }, []);

  useEffect(() => {
    void loadInitial();
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void saveWorkflow();
    }, 1000);
    return () => window.clearTimeout(handle);
  }, [store.nodes, store.edges]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") store.undo();
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "y") store.redo();
      if (event.key === "Delete" || event.key === "Backspace") store.selectedNodeIds.forEach((id) => store.deleteNode(id));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [store]);

  const minimapNodeColor = useCallback((node: WorkflowDocument["nodes"][number]) => {
    if (node.data.status === "failed") return "#ff4d67";
    if (node.data.status === "success") return "#28d17c";
    return "#8b5cf6";
  }, []);

  const stableNodeTypes = useMemo(() => nodeTypes, []);

  return (
    <div className="flex h-screen bg-ink-950 text-white" onClick={() => setContextNode(null)}>
      <LeftSidebar onAddNode={addAtCenter} />
      <main className="relative min-w-0 flex-1">
        <div className="absolute left-4 right-4 top-4 z-10 flex items-center justify-between">
          <div className="rounded-lg border border-white/10 bg-ink-850/90 px-4 py-3 shadow-krea backdrop-blur">
            <p className="text-sm font-medium">{store.name}</p>
            <p className="text-xs text-white/42">{store.description}</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-ink-850/90 p-2 shadow-krea backdrop-blur">
            <button className="rounded-md p-2 text-white/65 hover:bg-white/10 hover:text-white" onClick={store.undo} title="Undo"><Undo2 className="h-4 w-4" /></button>
            <button className="rounded-md p-2 text-white/65 hover:bg-white/10 hover:text-white" onClick={store.redo} title="Redo"><Redo2 className="h-4 w-4" /></button>
            <button className="rounded-md p-2 text-white/65 hover:bg-white/10 hover:text-white" onClick={() => fitView()} title="Fit view"><Wand2 className="h-4 w-4" /></button>
            <button className="rounded-md p-2 text-white/65 hover:bg-white/10 hover:text-white" onClick={() => void saveWorkflow()} title="Save"><Save className="h-4 w-4" /></button>
            <button className="rounded-md p-2 text-white/65 hover:bg-white/10 hover:text-white" onClick={exportWorkflow} title="Export"><Download className="h-4 w-4" /></button>
            <button className="rounded-md p-2 text-white/65 hover:bg-white/10 hover:text-white" onClick={() => fileRef.current?.click()} title="Import"><Upload className="h-4 w-4" /></button>
            <button className="rounded-md bg-white px-3 py-2 text-xs font-medium text-black hover:bg-white/90" onClick={() => void run("partial", store.selectedNodeIds)}><FolderOpen className="mr-2 inline h-3.5 w-3.5" />Run selected</button>
            <button className="rounded-md bg-violetEdge px-3 py-2 text-xs font-medium text-white hover:bg-violetEdge/90" onClick={() => void run("full")}><Play className="mr-2 inline h-3.5 w-3.5" />Run full</button>
            <input ref={fileRef} className="hidden" type="file" accept="application/json" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importWorkflow(file);
            }} />
          </div>
        </div>
        <div
          ref={wrapperRef}
          className="h-full"
          onDrop={(event) => {
            event.preventDefault();
            const kind = event.dataTransfer.getData("application/nextflow-node") as NodeKind;
            if (kind) store.addNode(kind, screenToFlowPosition({ x: event.clientX, y: event.clientY }));
          }}
          onDragOver={(event) => event.preventDefault()}
        >
          <ReactFlow
            nodes={store.nodes}
            edges={store.edges}
            nodeTypes={stableNodeTypes}
            onNodesChange={store.onNodesChange}
            onEdgesChange={store.onEdgesChange}
            onConnect={store.connect}
            isValidConnection={(connection) =>
              canConnect(store.nodes, store.edges, {
                source: connection.source,
                target: connection.target,
                sourceHandle: connection.sourceHandle ?? null,
                targetHandle: connection.targetHandle ?? null
              })
            }
            onNodeContextMenu={onNodeContextMenu}
            fitView
            panOnDrag
            selectionOnDrag
          >
            <Background gap={22} size={1} color="rgba(255,255,255,0.16)" />
            <Controls position="bottom-left" showInteractive={false} />
            <MiniMap position="bottom-right" nodeColor={minimapNodeColor} pannable zoomable />
          </ReactFlow>
        </div>
        {contextNode ? (
          <div className="fixed z-50 rounded-lg border border-white/10 bg-ink-800 p-1 shadow-krea" style={{ left: contextNode.x, top: contextNode.y }}>
            <button className="rounded-md px-3 py-2 text-xs text-white/80 hover:bg-white/10" onClick={() => void run("single", [contextNode.id])}>Run this node</button>
          </div>
        ) : null}
      </main>
      <HistoryPanel runs={store.history} />
    </div>
  );
}

export function WorkflowBuilder() {
  return (
    <FlowProvider>
      <BuilderCanvas />
    </FlowProvider>
  );
}
