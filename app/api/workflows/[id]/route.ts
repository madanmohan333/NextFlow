import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { workflowUpdateSchema } from "@/lib/schema";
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

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const workflow = await prisma.workflow.findFirst({ where: { id: params.id, userId } });
  if (!workflow) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ workflow: serialize(workflow) });
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = workflowUpdateSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const existing = await prisma.workflow.findFirst({ where: { id: params.id, userId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const workflow = await prisma.workflow.update({
    where: { id: params.id },
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      nodes: parsed.data.nodes as unknown as Prisma.InputJsonValue | undefined,
      edges: parsed.data.edges as unknown as Prisma.InputJsonValue | undefined
    }
  });
  return NextResponse.json({ workflow: serialize(workflow) });
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const existing = await prisma.workflow.findFirst({ where: { id: params.id, userId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.workflow.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
