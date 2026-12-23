"use client";

import { ExternalLink, History, Monitor, RotateCw, Smartphone, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { api, cx } from "@/lib/client";
import type { ProjectState } from "@/lib/types";

export function PreviewPanel({
  state,
  projectId,
  previewVersionId,
  onSelectVersion,
  onChanged,
}: {
  state: ProjectState;
  projectId: string;
  previewVersionId: string | null;
  onSelectVersion: (versionId: string | null) => void;
  onChanged: () => void;
}) {
  const [reloadKey, setReloadKey] = useState(0);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const versions = state.versions;
  const selected = previewVersionId
    ? (versions.find((v) => v.id === previewVersionId) ?? null)
    : null;

  useEffect(() => {
    if (previewVersionId && !versions.some((v) => v.id === previewVersionId)) {
      onSelectVersion(null);
    }
  }, [previewVersionId, versions, onSelectVersion]);

  const busy = !!state.activeRun || state.queue.length > 0;
  const hasContent = versions.length > 0;
  const src = selected
    ? `/api/projects/${projectId}/preview?versionId=${selected.id}`
    : `/api/projects/${projectId}/preview?rev=${state.previewRev}`;
  const iframeKey = selected
    ? `version:${selected.id}:${reloadKey}`
    : `draft:${state.previewRev}:${reloadKey}`;

  async function restoreSelected() {
    if (!selected) return;
    setRestoring(true);
    setError(null);
    try {
      await api(`/api/projects/${projectId}/restore`, {
        method: "POST",
        body: JSON.stringify({ type: "version", versionId: selected.id }),
      });
      onSelectVersion(null);
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-100/80">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/70 bg-white px-4 py-2.5">
        <span className="text-xs font-semibold text-slate-700">预览</span>
        <select
          value={selected?.id ?? ""}
          onChange={(e) => onSelectVersion(e.target.value || null)}
          className="max-w-[230px] rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-600 outline-none focus:border-indigo-300"
          aria-label="选择预览版本"
        >
          <option value="">工作区（当前草稿）</option>
          {versions.map((v) => (
            <option key={v.id} value={v.id}>
              版本 {v.number}：{v.name}
            </option>
          ))}
        </select>
        <span className="flex-1" />
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="刷新预览"
            aria-label="刷新预览"
            onClick={() => setReloadKey((k) => k + 1)}
            className="btn-icon"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <a
            title="在新标签页打开"
            aria-label="在新标签页打开"
            href={src}
            target="_blank"
            rel="noreferrer"
            className="btn-icon"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <div className="mx-1 h-4 w-px bg-slate-200" />
          <button
            type="button"
            title="桌面视图"
            aria-label="桌面视图"
            onClick={() => setDevice("desktop")}
            className={cx("btn-icon", device === "desktop" && "active")}
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="移动端视图"
            aria-label="移动端视图"
            onClick={() => setDevice("mobile")}
            className={cx("btn-icon", device === "mobile" && "active")}
          >
            <Smartphone className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {selected && (
        <div className="flex flex-wrap items-center gap-2 border-b border-indigo-100 bg-indigo-50/70 px-4 py-2 text-xs text-indigo-700">
          <History className="h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">
            正在查看历史版本 {selected.number}：{selected.name}
          </span>
          <button
            type="button"
            onClick={() => void restoreSelected()}
            disabled={restoring || busy}
            title={busy ? "任务执行中，暂不能还原" : "还原到此版本"}
            className="rounded-lg bg-indigo-600 px-2.5 py-1 font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {restoring ? "还原中…" : "还原此版本"}
          </button>
          <button
            type="button"
            onClick={() => onSelectVersion(null)}
            className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 font-medium text-indigo-600 hover:bg-indigo-50"
          >
            返回工作区
          </button>
          {error && <span className="w-full text-rose-600">{error}</span>}
        </div>
      )}

      <div className="scroll-thin relative min-h-0 flex-1 overflow-auto p-3 sm:p-4">
        {hasContent ? (
          <div
            className={cx(
              "mx-auto h-full",
              device === "mobile" ? "w-[390px] max-w-full" : "w-full",
            )}
          >
            <iframe
              key={iframeKey}
              src={src}
              title="应用预览"
              sandbox="allow-scripts allow-forms allow-modals"
              referrerPolicy="no-referrer"
              className={cx(
                "block h-full w-full border-0 bg-white",
                device === "mobile"
                  ? "rounded-[26px] border-[6px] border-slate-900 shadow-2xl"
                  : "rounded-xl shadow-sm ring-1 ring-slate-200",
              )}
            />
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white text-indigo-500 shadow-sm ring-1 ring-slate-200">
              <Sparkles className="h-5 w-5" />
            </div>
            {state.activeRun ? (
              <>
                <p className="text-sm font-medium text-slate-700">正在生成第一个版本…</p>
                <p className="mt-1 text-xs text-slate-500">完成后这里会自动显示预览</p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-700">还没有可预览的内容</p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  在左侧发送一条消息，团队生成的应用会显示在这里
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
