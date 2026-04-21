import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sampleEdges, sampleNodes } from "@/lib/sample-workflow";
import { workflowCreateSchema } from "@/lib/schema";
import type { NextFlowEdge, NextFlowNode, WorkflowDocument } from "@/lib/types";

function serialize(workflow: { id: string; name: string; description: string | null; nodes: unknown; edges: unknown; updatedAt: Date }): WorkflowDocument {
  return {
    id: workflow.id,
    name: workflow.name,
    description: workflow.description,
    nodes: workflow.nodes as NextFlowNode[],
    edges: workflow.edges as NextFlowEdge[],
    updatedAt: workflow.updatedAt.toISOString()
  };
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let workflows = await prisma.workflow.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" }
  });

  if (workflows.length === 0) {
    const sample = await prisma.workflow.create({
      data: {
        userId,
        name: "Product Marketing Kit Generator",
        description: "A sample multimodal LLM workflow with parallel branches.",
        nodes: sampleNodes as unknown as Prisma.InputJsonValue,
        edges: sampleEdges as unknown as Prisma.InputJsonValue
      }
    });
    workflows = [sample];
  }

  return NextResponse.json({ workflows: workflows.map(serialize) });
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = workflowCreateSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const workflow = await prisma.workflow.create({
    data: {
      userId,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      nodes: parsed.data.nodes as unknown as Prisma.InputJsonValue,
      edges: parsed.data.edges as unknown as Prisma.InputJsonValue
    }
  });

  return NextResponse.json({ workflow: serialize(workflow) }, { status: 201 });
}
