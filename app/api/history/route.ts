import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { NodeResult } from "@/lib/types";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const runs = await prisma.workflowRun.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50
  });

  return NextResponse.json({
    runs: runs.map((run) => ({
      id: run.id,
      workflowId: run.workflowId,
      status: run.status,
      scope: run.scope,
      duration: run.duration,
      createdAt: run.createdAt.toISOString(),
      nodeResults: run.nodeResults as NodeResult[]
    }))
  });
}
