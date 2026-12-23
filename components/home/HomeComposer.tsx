"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api } from "@/lib/client";

const EXAMPLES = [
  "为我创建一个用于推广医疗设备的落地页",
  "做一个待办事项应用，支持添加、完成、筛选和删除",
  "创建一个咖啡店官网，包含菜单、营业时间和位置",
  "做一个个人作品集落地页，深色主题",
];

export function HomeComposer() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  async function create() {
    const content = value.trim();
    if (!content || creating) return;
    setCreating(true);
    setError(null);
    try {
      const res = await api<{ id: string }>("/api/projects", {
        method: "POST",
        body: JSON.stringify({ message: content }),
      });
      router.push(`/p/${res.id}`);
    } catch (err) {
      setError((err as Error).message || "创建失败，请重试");
      setCreating(false);
    }
  }

  return (
    <div className="w-full">
      <div className="relative rounded-3xl border border-slate-200 bg-white p-2 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.35)] transition-colors focus-within:border-indigo-300">
        <textarea
          ref={taRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void create();
            }
          }}
          rows={3}
          maxLength={2000}
          placeholder="描述你想构建的应用，例如：为我创建一个用于推广医疗设备的落地页…"
          className="block w-full resize-none bg-transparent px-4 pt-3.5 text-[15px] leading-relaxed text-slate-800 outline-none placeholder:text-slate-400"
        />
        <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-1">
          <span className="px-2 text-[11px] text-slate-400">
            {creating ? "正在创建项目并通知你的智能体团队…" : "Enter 发送 · Shift + Enter 换行"}
          </span>
          <button
            type="button"
            onClick={() => void create()}
            disabled={!value.trim() || creating}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {creating ? "正在创建…" : "开始构建"}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            disabled={creating}
            onClick={() => {
              setValue(example);
              taRef.current?.focus();
            }}
            className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-xs text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-600 disabled:opacity-50"
          >
            {example}
          </button>
        ))}
      </div>

      {error && <p className="mt-3 text-center text-xs text-rose-600">{error}</p>}
    </div>
  );
}
