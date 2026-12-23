"use client";

import Link from "next/link";
import { MessageSquare, MonitorPlay, Sparkles } from "lucide-react";
import { useCallback, useState } from "react";
import { EngineBadge } from "@/components/EngineBadge";
import { cx } from "@/lib/client";
import { ChatPanel } from "./ChatPanel";
import { PreviewPanel } from "./PreviewPanel";
import { useProjectState } from "./useProjectState";

export function Workspace({ projectId }: { projectId: string }) {
  const { state, error, refresh } = useProjectState(projectId);
  const [tab, setTab] = useState<"chat" | "preview">("chat");
  const [previewVersionId, setPreviewVersionId] = useState<string | null>(null);

  const handlePreviewVersion = useCallback((versionId: string | null) => {
    setPreviewVersionId(versionId);
    if (versionId) setTab("preview");
  }, []);

  if (!state) {
    return (
      <div className="flex h-dvh flex-col bg-[var(--background)]">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200/80 bg-white px-4">
          <Link href="/" className="flex items-center gap-2 text-slate-800">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-bold">Atoms Demo</span>
          </Link>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center text-sm text-slate-500">
          {error ? (
            <>
              <p className="text-rose-600">{error}</p>
              <button
                type="button"
                onClick={refresh}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
              >
                重试
              </button>
            </>
          ) : (
            <>
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
              加载项目中…
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--background)]">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200/80 bg-white px-4">
        <Link href="/" className="flex items-center gap-2 text-slate-800 hover:text-indigo-600">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="hidden text-sm font-bold sm:inline">Atoms Demo</span>
        </Link>
        <span className="text-slate-300">/</span>
        <h1 className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">
          {state.project.title}
        </h1>
        <EngineBadge capabilities={state.capabilities} />
      </header>

      <div className="flex shrink-0 gap-1 border-b border-slate-200/80 bg-white px-3 py-2 lg:hidden">
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={cx(
            "inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors",
            tab === "chat" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100",
          )}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          对话
        </button>
        <button
          type="button"
          onClick={() => setTab("preview")}
          className={cx(
            "inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors",
            tab === "preview" ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100",
          )}
        >
          <MonitorPlay className="h-3.5 w-3.5" />
          预览
        </button>
      </div>

      <div className="flex min-h-0 flex-1">
        <section
          className={cx(
            "min-h-0 min-w-0 flex-1 flex-col border-slate-200/80 bg-white lg:flex lg:w-[44%] lg:flex-none lg:border-r xl:w-[42%]",
            tab === "chat" ? "flex" : "hidden lg:flex",
          )}
        >
          <ChatPanel
            state={state}
            projectId={projectId}
            error={error}
            refresh={refresh}
            previewVersionId={previewVersionId}
            onPreviewVersion={handlePreviewVersion}
          />
        </section>
        <section
          className={cx(
            "min-h-0 min-w-0 flex-1 flex-col lg:flex",
            tab === "preview" ? "flex" : "hidden lg:flex",
          )}
        >
          <PreviewPanel
            state={state}
            projectId={projectId}
            previewVersionId={previewVersionId}
            onSelectVersion={setPreviewVersionId}
            onChanged={refresh}
          />
        </section>
      </div>
    </div>
  );
}
