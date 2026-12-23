"use client";

import { Loader2, Square } from "lucide-react";
import { useEffect, useState } from "react";
import { formatElapsed } from "@/lib/client";
import type { ActiveRunState, MessageState } from "@/lib/types";

export function RunBanner({
  activeRun,
  messages,
  stopping,
  onStop,
}: {
  activeRun: ActiveRunState;
  messages: MessageState[];
  stopping: boolean;
  onStop: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const runningMessage = [...messages]
    .reverse()
    .find((m) => m.status === "running" && (m.author === "mike" || m.author === "alex"));
  const label =
    runningMessage?.author === "alex"
      ? "Alex 正在构建页面…"
      : runningMessage?.author === "mike"
        ? "Mike 正在整理任务简报…"
        : "团队正在处理…";

  return (
    <div className="mx-4 mb-2 flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm">
      <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium text-slate-700">{label}</div>
        <div className="truncate text-[11px] text-slate-400">
          已运行 {formatElapsed(now - activeRun.startedAt)} · 完成后会自动交付一个新版本
        </div>
      </div>
      <button
        type="button"
        onClick={onStop}
        disabled={stopping}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-50"
      >
        {stopping ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Square className="h-3 w-3 fill-current" />
        )}
        停止当前任务
      </button>
    </div>
  );
}
