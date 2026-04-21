import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { NodeResult } from "@/lib/types";

export async function GET(_request: Request, { params }: { params: { runId: string } }) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const run = await prisma.workflowRun.findFirst({ where: { id: params.runId, userId } });
  if (!run) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    run: {
      id: run.id,
      workflowId: run.workflowId,
      status: run.status,
      scope: run.scope,
      duration: run.duration,
      createdAt: run.createdAt.toISOString(),
      nodeResults: run.nodeResults as NodeResult[]
    }
  });
}
