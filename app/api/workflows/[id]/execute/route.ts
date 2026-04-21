import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { executeWorkflow } from "@/lib/executor";
import { prisma } from "@/lib/prisma";
import { executeWorkflowSchema } from "@/lib/schema";
import type { NextFlowEdge, NextFlowNode, WorkflowRunScope } from "@/lib/types";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = executeWorkflowSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const workflow = await prisma.workflow.findFirst({ where: { id: params.id, userId } });
  if (!workflow) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const selectedNodeIds = parsed.data.scope === "full" ? undefined : parsed.data.selectedNodeIds ?? [];
  const scope = parsed.data.scope.toUpperCase() as WorkflowRunScope;
  const startedRun = await prisma.workflowRun.create({
    data: {
      workflowId: workflow.id,
      userId,
      status: "RUNNING",
      scope,
      duration: 0,
      nodeResults: [] as Prisma.InputJsonValue
    }
  });

  try {
    const result = await executeWorkflow(workflow.nodes as unknown as NextFlowNode[], workflow.edges as unknown as NextFlowEdge[], selectedNodeIds);
    const savedRun = await prisma.workflowRun.update({
      where: { id: startedRun.id },
      data: {
        status: result.status,
        duration: result.duration,
        nodeResults: result.nodeResults as unknown as Prisma.InputJsonValue
      }
    });
    await prisma.workflow.update({
      where: { id: workflow.id },
      data: { nodes: result.nodes as unknown as Prisma.InputJsonValue }
    });
    return NextResponse.json({
      run: {
        id: savedRun.id,
        workflowId: savedRun.workflowId,
        status: savedRun.status,
        scope: savedRun.scope,
        duration: savedRun.duration,
        createdAt: savedRun.createdAt.toISOString(),
        nodeResults: result.nodeResults
      },
      nodes: result.nodes
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Execution failed.";
    const failedRun = await prisma.workflowRun.update({
      where: { id: startedRun.id },
      data: {
        status: "FAILED",
        nodeResults: [{ nodeId: "workflow", nodeType: "text", status: "FAILED", inputs: {}, outputs: {}, executionTime: 0, error: message }] as Prisma.InputJsonValue
      }
    });
    return NextResponse.json({ error: message, run: failedRun }, { status: 500 });
  }
}
