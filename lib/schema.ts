import { z } from "zod";

const nodeKindSchema = z.enum(["text", "uploadImage", "uploadVideo", "llm", "cropImage", "extractFrame"]);
const fieldValueSchema = z.union([z.string(), z.number(), z.array(z.string()), z.null()]).optional();

export const flowNodeSchema = z.object({
  id: z.string().min(1),
  type: nodeKindSchema,
  position: z.object({ x: z.number(), y: z.number() }),
  selected: z.boolean().optional(),
  dragging: z.boolean().optional(),
  data: z.object({
    label: z.string(),
    kind: nodeKindSchema,
    values: z.record(fieldValueSchema),
    outputs: z.record(fieldValueSchema).optional(),
    status: z.enum(["idle", "running", "success", "failed", "skipped"]).optional(),
    error: z.string().nullable().optional(),
    executionTime: z.number().optional()
  })
});

export const flowEdgeSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  sourceHandle: z.string().nullable().optional(),
  targetHandle: z.string().nullable().optional(),
  animated: z.boolean().optional(),
  data: z.object({ portType: z.enum(["text", "image", "video", "number"]) }).optional(),
  markerEnd: z.unknown().optional()
});

export const workflowCreateSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional().nullable(),
  nodes: z.array(flowNodeSchema),
  edges: z.array(flowEdgeSchema)
});

export const workflowUpdateSchema = workflowCreateSchema.partial().extend({
  name: z.string().min(1).max(120).optional()
});

export const workflowImportSchema = workflowCreateSchema;

export const executeWorkflowSchema = z.object({
  scope: z.enum(["full", "partial", "single"]),
  selectedNodeIds: z.array(z.string().min(1)).optional()
});
