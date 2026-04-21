import type { Connection } from "@xyflow/react";
import { nodeDefinitions, type FieldValues, type NextFlowEdge, type NextFlowNode, type NodeKind, type PortType } from "@/lib/types";

export function getPortType(kind: NodeKind, portId: string | null | undefined, direction: "input" | "output"): PortType | null {
  const ports = direction === "input" ? nodeDefinitions[kind].inputs : nodeDefinitions[kind].outputs;
  return ports.find((port) => port.id === portId)?.type ?? null;
}

export function isInputConnected(edges: NextFlowEdge[], nodeId: string, inputId: string) {
  return edges.some((edge) => edge.target === nodeId && edge.targetHandle === inputId);
}

export function hasCycle(nodes: NextFlowNode[], edges: NextFlowEdge[], candidate?: Connection) {
  const nextEdges = candidate?.source && candidate.target
    ? [...edges, { id: "candidate", source: candidate.source, target: candidate.target } as NextFlowEdge]
    : edges;
  const adjacency = new Map<string, string[]>();
  nodes.forEach((node) => adjacency.set(node.id, []));
  nextEdges.forEach((edge) => adjacency.get(edge.source)?.push(edge.target));

  const visiting = new Set<string>();
  const visited = new Set<string>();

  const visit = (nodeId: string): boolean => {
    if (visiting.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;
    visiting.add(nodeId);
    const children = adjacency.get(nodeId) ?? [];
    for (const child of children) {
      if (visit(child)) return true;
    }
    visiting.delete(nodeId);
    visited.add(nodeId);
    return false;
  };

  return nodes.some((node) => visit(node.id));
}

export function canConnect(nodes: NextFlowNode[], edges: NextFlowEdge[], connection: Connection) {
  const source = nodes.find((node) => node.id === connection.source);
  const target = nodes.find((node) => node.id === connection.target);
  if (!source || !target || !connection.sourceHandle || !connection.targetHandle || source.id === target.id) {
    return false;
  }
  const sourceType = getPortType(source.data.kind, connection.sourceHandle, "output");
  const targetType = getPortType(target.data.kind, connection.targetHandle, "input");
  if (!sourceType || !targetType || sourceType !== targetType) {
    return false;
  }
  const input = nodeDefinitions[target.data.kind].inputs.find((port) => port.id === connection.targetHandle);
  if (!input?.multiple && edges.some((edge) => edge.target === target.id && edge.targetHandle === connection.targetHandle)) {
    return false;
  }
  return !hasCycle(nodes, edges, connection);
}

export function topologicalBatches(nodes: NextFlowNode[], edges: NextFlowEdge[], selectedNodeIds?: string[]) {
  const selected = selectedNodeIds ? new Set(selectedNodeIds) : null;
  const runnableNodes = selected ? nodes.filter((node) => selected.has(node.id)) : nodes;
  const runnableIds = new Set(runnableNodes.map((node) => node.id));
  const indegree = new Map<string, number>();
  const outgoing = new Map<string, string[]>();
  runnableNodes.forEach((node) => {
    indegree.set(node.id, 0);
    outgoing.set(node.id, []);
  });
  edges.forEach((edge) => {
    if (runnableIds.has(edge.source) && runnableIds.has(edge.target)) {
      outgoing.get(edge.source)?.push(edge.target);
      indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1);
    }
  });

  const batches: NextFlowNode[][] = [];
  let ready = runnableNodes.filter((node) => (indegree.get(node.id) ?? 0) === 0);
  const seen = new Set<string>();

  while (ready.length > 0) {
    batches.push(ready);
    const next: NextFlowNode[] = [];
    ready.forEach((node) => {
      seen.add(node.id);
      outgoing.get(node.id)?.forEach((targetId) => {
        const count = (indegree.get(targetId) ?? 0) - 1;
        indegree.set(targetId, count);
        if (count === 0) {
          const target = runnableNodes.find((candidate) => candidate.id === targetId);
          if (target) next.push(target);
        }
      });
    });
    ready = next;
  }

  if (seen.size !== runnableNodes.length) {
    throw new Error("Workflow contains a cycle.");
  }

  return batches;
}

export function collectInputs(node: NextFlowNode, edges: NextFlowEdge[], results: Map<string, FieldValues>): FieldValues {
  const inputs: FieldValues = { ...node.data.values };
  const incoming = edges.filter((edge) => edge.target === node.id);
  incoming.forEach((edge) => {
    const outputs = results.get(edge.source);
    const value = outputs?.[edge.sourceHandle ?? "output"];
    if (edge.targetHandle === "images") {
      const current = inputs.images;
      const list = Array.isArray(current) ? current : [];
      if (typeof value === "string" && value.length > 0) inputs.images = [...list, value];
      return;
    }
    if (edge.targetHandle && value !== undefined) {
      inputs[edge.targetHandle] = value;
    }
  });
  return inputs;
}
