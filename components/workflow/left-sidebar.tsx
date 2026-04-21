"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useState } from "react";
import { quickAccessNodes, type NodeKind } from "@/lib/types";
import { cn } from "@/lib/utils";

type LeftSidebarProps = {
  onAddNode: (kind: NodeKind) => void;
};

export function LeftSidebar({ onAddNode }: LeftSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={cn("flex h-full shrink-0 flex-col border-r border-white/10 bg-ink-900/96 transition-all", collapsed ? "w-[56px]" : "w-[286px]")}>
      <div className="flex items-center gap-2 border-b border-white/10 p-3">
        {!collapsed ? (
          <div className="flex flex-1 items-center gap-2 rounded-md border border-white/10 bg-black/25 px-3 py-2 text-white/55">
            <Search className="h-4 w-4" />
            <input className="w-full bg-transparent text-xs outline-none placeholder:text-white/35" placeholder="Search nodes" />
          </div>
        ) : null}
        <button className="rounded-md p-2 text-white/55 hover:bg-white/10 hover:text-white" onClick={() => setCollapsed((value) => !value)}>
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
      {!collapsed ? (
        <div className="flex-1 space-y-3 p-3">
          <p className="px-1 text-[11px] font-medium uppercase tracking-[0.14em] text-white/38">Quick Access</p>
          <div className="space-y-2">
            {quickAccessNodes.map((item) => (
              <button
                key={item.kind}
                draggable
                onDragStart={(event) => event.dataTransfer.setData("application/nextflow-node", item.kind)}
                onClick={() => onAddNode(item.kind)}
                className="group flex w-full items-center justify-between rounded-md border border-white/10 bg-white/[0.035] px-3 py-3 text-left text-sm text-white/80 transition hover:border-violetEdge/60 hover:bg-white/[0.075]"
              >
                <span>{item.label}</span>
                <span className="h-2 w-2 rounded-full bg-violetEdge opacity-55 group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </aside>
  );
}
