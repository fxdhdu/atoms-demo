"use client";

import { ArrowUp, Loader2 } from "lucide-react";
import { useRef, useState } from "react";

export function Composer({
  busy,
  onSend,
  placeholder,
  autoFocus,
}: {
  busy: boolean;
  onSend: (content: string) => Promise<void>;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  function autoResize() {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }

  async function submit() {
    const content = value.trim();
    if (!content || sending) return;
    setSending(true);
    setError(null);
    try {
      await onSend(content);
      setValue("");
      requestAnimationFrame(autoResize);
    } catch (err) {
      setError((err as Error).message || "发送失败，请重试");
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <div className="relative rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_-16px_rgba(15,23,42,0.25)] transition-shadow focus-within:border-indigo-300 focus-within:shadow-[0_8px_30px_-14px_rgba(79,70,229,0.35)]">
        <textarea
          ref={taRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            autoResize();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submit();
            }
          }}
          rows={1}
          maxLength={2000}
          autoFocus={autoFocus}
          placeholder={
            placeholder ?? (busy ? "输入新消息，将加入队列等待执行…" : "描述你想构建或修改的内容…")
          }
          className="scroll-thin block max-h-[168px] w-full resize-none bg-transparent px-4 py-3.5 pr-14 text-[13.5px] leading-relaxed text-slate-800 outline-none placeholder:text-slate-400"
        />
        <button
          type="button"
          onClick={() => void submit()}
          disabled={!value.trim() || sending}
          aria-label="发送"
          title="发送 (Enter)"
          className="absolute bottom-2.5 right-2.5 grid h-8 w-8 place-items-center rounded-xl bg-slate-900 text-white transition-all hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
        >
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
        </button>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-3 px-1 text-[11px] text-slate-400">
        <span className="truncate">
          {busy
            ? "团队正在工作，新消息会先进入队列，可在队列中编辑、删除或调整顺序"
            : "Enter 发送 · Shift + Enter 换行"}
        </span>
        <span className="shrink-0">{value.length}/2000</span>
      </div>
      {error && <p className="mt-1 px-1 text-[11px] text-rose-600">{error}</p>}
    </div>
  );
}
