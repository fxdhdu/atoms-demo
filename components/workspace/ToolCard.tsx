"use client";

import { ChevronDown, ChevronRight, Wrench } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/client";
import type { ToolCallState } from "@/lib/types";

export function ToolCard({ tool }: { tool: ToolCallState }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-slate-50"
        aria-expanded={open}
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        )}
        <Wrench className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span className="shrink-0 text-xs font-semibold text-slate-700">{tool.label}</span>
        <span className="min-w-0 flex-1 truncate text-[11px] text-slate-400">{tool.summary}</span>
      </button>
      {open && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2.5">
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">输入</div>
              <pre className="scroll-thin max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-white p-2 font-mono text-[11px] leading-relaxed text-slate-600">
                {JSON.stringify(tool.input ?? {}, null, 2)}
              </pre>
            </div>
            <div>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">输出</div>
              <pre className="scroll-thin max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-white p-2 font-mono text-[11px] leading-relaxed text-slate-600">
                {JSON.stringify(tool.output ?? {}, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StepRow({
  index,
  title,
  description,
  status,
  children,
}: {
  index: number;
  title: string;
  description: string;
  status: "running" | "completed" | "stopped" | "failed";
  children?: React.ReactNode;
}) {
  return (
    <div className="relative pl-7">
      <div className="absolute left-0 top-0.5 flex h-5 w-5 items-center justify-center">
        {status === "running" && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
        )}
        {status === "completed" && (
          <span className="grid h-4.5 w-4.5 place-items-center rounded-full bg-emerald-100 text-emerald-600">
            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
        {status === "stopped" && (
          <span className={cx("grid h-4 w-4 place-items-center rounded-full bg-amber-100 text-[9px] font-bold text-amber-600")}>■</span>
        )}
        {status === "failed" && (
          <span className="grid h-4 w-4 place-items-center rounded-full bg-rose-100 text-[10px] font-bold text-rose-600">!</span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-[13px] font-semibold text-slate-700">{title}</span>
        <span className="text-[11px] text-slate-400">步骤 {index + 1}</span>
      </div>
      {description && <p className="text-xs text-slate-500">{description}</p>}
      {children && <div className="mt-2 space-y-1.5">{children}</div>}
    </div>
  );
}
