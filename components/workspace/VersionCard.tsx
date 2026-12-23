"use client";

import { Eye, History, Loader2, RotateCcw } from "lucide-react";
import { useState } from "react";
import { api, cx } from "@/lib/client";
import type { VersionState } from "@/lib/types";

export function VersionCard({
  projectId,
  version,
  isCurrent,
  previewing,
  busy,
  onPreview,
  onChanged,
}: {
  projectId: string;
  version: VersionState;
  isCurrent: boolean;
  previewing: boolean;
  busy: boolean;
  onPreview: () => void;
  onChanged: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function restore() {
    setPending(true);
    setError(null);
    try {
      await api(`/api/projects/${projectId}/restore`, {
        method: "POST",
        body: JSON.stringify({ type: "version", versionId: version.id }),
      });
      setConfirming(false);
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className={cx(
        "mt-2.5 rounded-2xl border bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        previewing ? "border-indigo-300 ring-2 ring-indigo-100" : "border-slate-200/90",
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-600 text-white">
          <History className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold text-slate-800">版本 {version.number}</span>
            <span className="text-slate-300">·</span>
            <span className="truncate text-sm font-medium text-slate-700">{version.name}</span>
            {isCurrent && (
              <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600">
                当前版本
              </span>
            )}
            {version.kind === "restored" && (
              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                还原
              </span>
            )}
          </div>
          {version.summary && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{version.summary}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onPreview}
            className={cx(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
              previewing
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
            )}
          >
            <Eye className="h-3.5 w-3.5" />
            预览
          </button>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={busy || pending}
            title={busy ? "任务执行中，暂不能还原" : "还原到这个版本"}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
            还原
          </button>
        </div>
      </div>

      {confirming && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span>
            将项目还原到版本 {version.number}「{version.name}」，并创建一个新版本（不会删除任何历史版本）。
          </span>
          <button
            type="button"
            onClick={restore}
            disabled={pending}
            className="rounded-lg bg-slate-900 px-2.5 py-1 font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {pending ? "还原中…" : "确认还原"}
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirming(false);
              setError(null);
            }}
            disabled={pending}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50"
          >
            取消
          </button>
          {error && <span className="text-rose-600">{error}</span>}
        </div>
      )}
    </div>
  );
}
