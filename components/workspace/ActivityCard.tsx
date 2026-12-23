"use client";

import { ChevronDown, ListChecks } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/client";
import type { MessageStatus, StepState } from "@/lib/types";
import { StepRow, ToolCard } from "./ToolCard";

export function ActivityCard({
  steps,
  status,
}: {
  steps: StepState[];
  status: MessageStatus;
}) {
  const running = status === "running";
  // Open while working by default; a manual toggle overrides it until the
  // message status changes (parent keys the card by status so this resets).
  const [overridden, setOverridden] = useState<boolean | null>(null);
  const open = overridden ?? running;

  if (steps.length === 0) return null;

  return (
    <div className="mt-2.5 overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-50/60">
      <button
        type="button"
        onClick={() => setOverridden(!open)}
        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-100/70"
        aria-expanded={open}
      >
        {running ? (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
        ) : (
          <ListChecks className="h-3.5 w-3.5 text-slate-400" />
        )}
        <span className="text-xs font-semibold text-slate-600">
          {running ? "正在处理" : "已处理"} {steps.length} 个步骤
        </span>
        {status === "stopped" && (
          <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">已停止</span>
        )}
        {status === "failed" && (
          <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-medium text-rose-700">失败</span>
        )}
        <span className="flex-1" />
        <ChevronDown
          className={cx("h-4 w-4 text-slate-400 transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="space-y-4 border-t border-slate-200/70 bg-white/60 px-3.5 py-3.5">
          {steps.map((step, i) => (
            <StepRow
              key={step.id}
              index={i}
              title={step.title}
              description={step.description}
              status={step.status}
            >
              {step.toolCalls.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </StepRow>
          ))}
        </div>
      )}
    </div>
  );
}
