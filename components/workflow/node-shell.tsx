"use client";

import { Handle, Position } from "@xyflow/react";
import { Check, Trash2, X } from "lucide-react";
import { isInputConnected } from "@/lib/graph";
import { cn } from "@/lib/utils";
import { nodeDefinitions, type NodeKind } from "@/lib/types";
import { useWorkflowStore, type WorkflowNodeProps } from "@/components/workflow/store";

type ShellProps = WorkflowNodeProps & {
  children: React.ReactNode;
};

export function NodeShell(props: ShellProps) {
  const { id, data, children, selected } = props;
  const edges = useWorkflowStore((state) => state.edges);
  const deleteNode = useWorkflowStore((state) => state.deleteNode);
  const definition = nodeDefinitions[data.kind];

  return (
    <div
      className={cn(
        "w-[286px] rounded-lg border bg-ink-800/95 shadow-krea backdrop-blur",
        selected ? "border-violetEdge" : "border-white/10",
        data.status === "running" && "animate-pulseGlow",
        data.status === "failed" && "border-danger/70",
        data.status === "success" && "border-success/50"
      )}
    >
      {definition.inputs.map((input, index) => (
        <Handle
          key={input.id}
          id={input.id}
          type="target"
          position={Position.Left}
          style={{ top: 58 + index * 28 }}
          data-port-type={input.type}
          className={isInputConnected(edges, id, input.id) ? "!bg-success" : ""}
        />
      ))}
      {definition.outputs.map((output, index) => (
        <Handle key={output.id} id={output.id} type="source" position={Position.Right} style={{ top: 58 + index * 28 }} data-port-type={output.type} />
      ))}
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div>
          <p className="text-[13px] font-medium text-white">{data.label}</p>
          <p className="text-[11px] text-white/42">{definition.title}</p>
        </div>
        <div className="flex items-center gap-1.5">
          {data.status === "success" ? <Check className="h-4 w-4 text-success" /> : null}
          {data.status === "failed" ? <X className="h-4 w-4 text-danger" /> : null}
          <button className="rounded-md p-1 text-white/45 hover:bg-white/10 hover:text-white" onClick={() => deleteNode(id)} aria-label="Delete node">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="space-y-3 p-3">{children}</div>
      {data.error ? <div className="border-t border-danger/30 px-3 py-2 text-[11px] text-danger">{data.error}</div> : null}
    </div>
  );
}

export function connectedInputClass(disabled: boolean) {
  return cn(
    "w-full rounded-md border px-2.5 py-2 text-xs outline-none transition",
    disabled ? "border-white/5 bg-white/[0.035] text-white/35" : "border-white/10 bg-black/25 text-white focus:border-violetEdge"
  );
}

export function inputDisabled(kind: NodeKind, nodeId: string, inputId: string) {
  const edges = useWorkflowStore.getState().edges;
  return nodeDefinitions[kind].inputs.some((input) => input.id === inputId) && isInputConnected(edges, nodeId, inputId);
}
