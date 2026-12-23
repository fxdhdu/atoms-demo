"use client";

import { ArrowDown, ArrowUp, Check, Pencil, Trash2, X } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/client";
import type { QueueItemState } from "@/lib/types";

export function QueueStrip({
  projectId,
  items,
  onChanged,
}: {
  projectId: string;
  items: QueueItemState[];
  onChanged: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (items.length === 0) return null;

  async function run(id: string, fn: () => Promise<unknown>) {
    setPendingId(id);
    setError(null);
    try {
      await fn();
      onChanged();
    } catch (err) {
      setError((err as Error).message);
      onChanged();
    } finally {
      setPendingId(null);
    }
  }

  function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const ids = items.map((i) => i.id);
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    void run(items[index]!.id, () =>
      api(`/api/projects/${projectId}/queue/reorder`, {
        method: "POST",
        body: JSON.stringify({ messageIds: ids }),
      }),
    );
  }

  function startEdit(item: QueueItemState) {
    setEditingId(item.id);
    setDraft(item.content);
    setError(null);
  }

  async function saveEdit(id: string) {
    const content = draft.trim();
    if (!content) return;
    await run(id, () =>
      api(`/api/projects/${projectId}/messages/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ content }),
      }),
    );
    setEditingId(null);
  }

  function remove(id: string) {
    void run(id, () => api(`/api/projects/${projectId}/messages/${id}`, { method: "DELETE" }));
  }

  return (
    <div className="mx-4 mb-2 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
        <span className="font-semibold text-indigo-700/90">排队中 · {items.length} 条消息</span>
        <span className="text-indigo-500/80">当前任务结束后依次执行，可编辑、删除或调整顺序</span>
      </div>
      <div className="mt-2 space-y-1.5">
        {items.map((item, index) => (
          <div
            key={item.id}
            className="flex items-start gap-2 rounded-xl border border-indigo-100/90 bg-white px-2.5 py-2"
          >
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-indigo-100 text-[11px] font-semibold text-indigo-600">
              {index + 1}
            </span>
            {editingId === item.id ? (
              <div className="min-w-0 flex-1">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={2}
                  maxLength={2000}
                  className="w-full resize-none rounded-lg border border-indigo-200 bg-white px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-400"
                />
                <div className="mt-1 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void saveEdit(item.id)}
                    disabled={pendingId === item.id || !draft.trim()}
                    className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                  >
                    <Check className="h-3 w-3" />
                    保存
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50"
                  >
                    <X className="h-3 w-3" />
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700">
                {item.content}
              </p>
            )}
            {editingId !== item.id && (
              <div className="flex shrink-0 items-center gap-0.5 text-slate-400">
                <button
                  type="button"
                  title="上移"
                  aria-label="上移"
                  disabled={index === 0 || pendingId === item.id}
                  onClick={() => move(index, -1)}
                  className="grid h-6 w-6 place-items-center rounded-md hover:bg-slate-100 hover:text-slate-600 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="下移"
                  aria-label="下移"
                  disabled={index === items.length - 1 || pendingId === item.id}
                  onClick={() => move(index, 1)}
                  className="grid h-6 w-6 place-items-center rounded-md hover:bg-slate-100 hover:text-slate-600 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="编辑"
                  aria-label="编辑"
                  disabled={pendingId === item.id}
                  onClick={() => startEdit(item)}
                  className="grid h-6 w-6 place-items-center rounded-md hover:bg-slate-100 hover:text-slate-600 disabled:opacity-30"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="删除"
                  aria-label="删除"
                  disabled={pendingId === item.id}
                  onClick={() => remove(item.id)}
                  className="grid h-6 w-6 place-items-center rounded-md hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {error && <p className="mt-1.5 text-[11px] text-rose-600">{error}</p>}
    </div>
  );
}
