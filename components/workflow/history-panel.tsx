"use client";

import { format } from "date-fns";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { HistoryRun, NodeResult } from "@/lib/types";
import { cn } from "@/lib/utils";

function statusClass(status: HistoryRun["status"] | NodeResult["status"]) {
  if (status === "SUCCESS") return "bg-success/14 text-success border-success/30";
  if (status === "FAILED") return "bg-danger/14 text-danger border-danger/30";
  return "bg-warning/14 text-warning border-warning/30";
}

function scopeLabel(run: HistoryRun) {
  if (run.scope === "FULL") return "Full Workflow";
  if (run.scope === "SINGLE") return "Single Node";
  return `${run.nodeResults.length} nodes selected`;
}

export function HistoryPanel({ runs }: { runs: HistoryRun[] }) {
  const [openRunId, setOpenRunId] = useState<string | null>(null);
  return (
    <aside className="h-full w-[326px] shrink-0 overflow-hidden border-l border-white/10 bg-ink-900/96">
      <div className="border-b border-white/10 p-4">
        <p className="text-sm font-medium text-white">Workflow history</p>
        <p className="mt-1 text-xs text-white/40">Runs are scoped to your account.</p>
      </div>
      <div className="h-[calc(100%-73px)] overflow-auto p-3">
        {runs.length === 0 ? <p className="rounded-md border border-white/10 bg-white/[0.035] p-3 text-xs text-white/45">No runs yet.</p> : null}
        <div className="space-y-2">
          {runs.map((run, index) => {
            const isOpen = openRunId === run.id;
            return (
              <div key={run.id} className="rounded-lg border border-white/10 bg-white/[0.035]">
                <button className="flex w-full items-start gap-2 p-3 text-left" onClick={() => setOpenRunId(isOpen ? null : run.id)}>
                  {isOpen ? <ChevronDown className="mt-0.5 h-4 w-4 text-white/45" /> : <ChevronRight className="mt-0.5 h-4 w-4 text-white/45" />}
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium text-white">Run {runs.length - index}</span>
                    <span className="mt-1 block text-[11px] text-white/45">{format(new Date(run.createdAt), "MMM d, yyyy h:mm a")}</span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      <span className={cn("rounded-full border px-2 py-0.5 text-[10px]", statusClass(run.status))}>{run.status}</span>
                      <span className="rounded-full border border-white/10 bg-black/20 px-2 py-0.5 text-[10px] text-white/55">{(run.duration / 1000).toFixed(1)}s</span>
                      <span className="rounded-full border border-white/10 bg-black/20 px-2 py-0.5 text-[10px] text-white/55">{scopeLabel(run)}</span>
                    </span>
                  </span>
                </button>
                {isOpen ? (
                  <div className="space-y-2 border-t border-white/10 p-3">
                    {run.nodeResults.map((result, resultIndex) => (
                      <div key={`${run.id}-${result.nodeId}`} className="text-[11px] leading-5 text-white/65">
                        <div className="flex items-center gap-2">
                          <span className="text-white/30">{resultIndex === run.nodeResults.length - 1 ? "└──" : "──"}</span>
                          <span className="font-medium text-white/85">{result.nodeType}</span>
                          <span>({result.nodeId})</span>
                          <span className={cn("rounded-full border px-1.5 text-[10px]", statusClass(result.status))}>{result.status}</span>
                          <span>{(result.executionTime / 1000).toFixed(1)}s</span>
                        </div>
                        <div className="ml-7 break-words text-white/45">
                          {result.error ? `└── Error: ${result.error}` : `└── Output: ${JSON.stringify(result.outputs).slice(0, 180)}`}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
