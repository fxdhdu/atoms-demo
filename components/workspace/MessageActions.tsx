"use client";

import { Check, Copy, Loader2, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { api, cx } from "@/lib/client";
import type { MessageState } from "@/lib/types";

function IconButton({
  title,
  onClick,
  disabled,
  active,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={cx(
        "inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
        active ? "bg-indigo-50 text-indigo-600" : "text-slate-400 hover:bg-slate-100 hover:text-slate-600",
        disabled && "cursor-not-allowed opacity-40 hover:bg-transparent hover:text-slate-400",
      )}
    >
      {children}
    </button>
  );
}

export function MessageActions({
  projectId,
  message,
  busy,
  onChanged,
}: {
  projectId: string;
  message: MessageState;
  busy: boolean;
  onChanged: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pendingRestore, setPendingRestore] = useState(false);
  const [pendingFeedback, setPendingFeedback] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copy() {
    const text = message.content || (message.brief ? message.brief.goal : "");
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable (e.g. insecure context): silently ignore.
    }
  }

  async function feedback(value: "up" | "down") {
    if (pendingFeedback) return;
    setPendingFeedback(true);
    try {
      const next = message.feedback === value ? null : value;
      await api(`/api/projects/${projectId}/messages/${message.id}/feedback`, {
        method: "PUT",
        body: JSON.stringify({ value: next }),
      });
      onChanged();
    } catch {
      // State reconciles on the next poll anyway.
    } finally {
      setPendingFeedback(false);
    }
  }

  async function restore() {
    setPendingRestore(true);
    setError(null);
    try {
      await api(`/api/projects/${projectId}/restore`, {
        method: "POST",
        body: JSON.stringify({ type: "message", messageId: message.id }),
      });
      setConfirming(false);
      onChanged();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPendingRestore(false);
    }
  }

  return (
    <div className="mt-1.5">
      <div className="flex items-center gap-0.5 text-slate-400">
        {message.author === "alex" && (
          <IconButton
            title={
              message.canRestore
                ? "还原到这条消息修改之前的状态"
                : "这条消息之前没有可还原的历史状态"
            }
            disabled={!message.canRestore || busy || pendingRestore}
            onClick={() => setConfirming(true)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </IconButton>
        )}
        <IconButton title="复制消息" onClick={copy}>
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        </IconButton>
        <IconButton title="有帮助" active={message.feedback === "up"} onClick={() => feedback("up")}>
          <ThumbsUp className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton title="没帮助" active={message.feedback === "down"} onClick={() => feedback("down")}>
          <ThumbsDown className="h-3.5 w-3.5" />
        </IconButton>
        {message.feedback && <span className="ml-1 text-[11px] text-slate-400">已反馈</span>}
      </div>

      {confirming && (
        <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span>将项目还原到这条消息修改之前的状态，并创建一个新版本。</span>
          <button
            type="button"
            onClick={restore}
            disabled={pendingRestore}
            className="rounded-lg bg-slate-900 px-2.5 py-1 font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {pendingRestore ? "还原中…" : "确认还原"}
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirming(false);
              setError(null);
            }}
            disabled={pendingRestore}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-50"
          >
            取消
          </button>
          {pendingRestore && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
          {error && <span className="text-rose-600">{error}</span>}
        </div>
      )}
    </div>
  );
}
