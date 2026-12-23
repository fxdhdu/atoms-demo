"use client";

import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { ProjectState } from "@/lib/types";
import { Composer } from "./Composer";
import { MessageItem } from "./MessageItem";
import { QueueStrip } from "./QueueStrip";
import { RunBanner } from "./RunBanner";

const STARTERS = [
  "为我创建一个用于推广医疗设备的落地页",
  "做一个待办事项应用，支持添加、完成、筛选和删除",
  "创建一个咖啡店官网，包含菜单、营业时间和位置",
];

export function ChatPanel({
  state,
  projectId,
  error,
  refresh,
  previewVersionId,
  onPreviewVersion,
}: {
  state: ProjectState;
  projectId: string;
  error: string | null;
  refresh: () => void;
  previewVersionId: string | null;
  onPreviewVersion: (versionId: string | null) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [stopping, setStopping] = useState(false);

  const messageCount = state.messages.length;
  const activitySignature = state.messages.reduce(
    (sum, m) =>
      sum + m.activity.length * 1000 + m.activity.reduce((n, s) => n + s.toolCalls.length, 0),
    0,
  );

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 180;
    if (nearBottom) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messageCount, activitySignature]);

  const send = useCallback(
    async (content: string) => {
      await api(`/api/projects/${projectId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      });
      if (previewVersionId) onPreviewVersion(null);
      refresh();
    },
    [projectId, refresh, previewVersionId, onPreviewVersion],
  );

  const stop = useCallback(async () => {
    setStopping(true);
    try {
      await api(`/api/projects/${projectId}/stop`, { method: "POST" });
    } catch {
      // 409 no_active_run: the task finished on its own; polling reconciles.
    } finally {
      setStopping(false);
      refresh();
    }
  }, [projectId, refresh]);

  const busy = !!state.activeRun || state.queue.length > 0;
  const hasMessages = messageCount > 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={scrollRef}
        className="scroll-thin min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-5"
      >
        {!hasMessages && !state.activeRun && (
          <div className="flex h-full flex-col items-center justify-center px-2 text-center">
            <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/25">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-800">开始和你的智能体团队对话</h2>
            <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-slate-500">
              用一句话描述你想要的页面或应用。Mike 会把需求整理成简报，@Alex 负责编写代码并交付一个可预览的版本。
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {STARTERS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void send(p)}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-600"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {state.messages.map((message) => (
          <MessageItem
            key={message.id}
            projectId={projectId}
            message={message}
            versions={state.versions}
            previewVersionId={previewVersionId}
            busy={busy}
            onPreviewVersion={onPreviewVersion}
            onChanged={refresh}
          />
        ))}
      </div>

      <div className="shrink-0 border-t border-slate-200/70 bg-white/85 pt-3 backdrop-blur">
        {error && (
          <div className="mx-4 mb-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">{error}</div>
        )}
        {state.activeRun && (
          <RunBanner
            activeRun={state.activeRun}
            messages={state.messages}
            stopping={stopping}
            onStop={() => void stop()}
          />
        )}
        <QueueStrip projectId={projectId} items={state.queue} onChanged={refresh} />
        <div className="px-4 pb-4">
          <Composer busy={busy} onSend={send} />
        </div>
      </div>
    </div>
  );
}
