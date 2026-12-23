"use client";

import { FileText, History, ListChecks, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { EngineBadge } from "@/components/EngineBadge";
import { HomeComposer } from "@/components/home/HomeComposer";
import { ProjectList } from "@/components/home/ProjectList";
import { api } from "@/lib/client";

interface HealthResponse {
  ok: boolean;
  engine: { provider: string; model: string | null; fallback: boolean };
}

const FEATURES = [
  {
    icon: FileText,
    title: "结构化简报",
    description: "Mike 先把需求整理成目标、版块、约束与验收标准，再委派给 Alex 执行。",
  },
  {
    icon: ListChecks,
    title: "活动与工具卡片",
    description: "每一步都在对话里实时可见，展开就能看到读取文件、写入代码、检查渲染等工具调用。",
  },
  {
    icon: History,
    title: "版本与回溯",
    description: "每次交付生成一个命名版本，可随时预览、还原任意历史版本或消息之前的状态。",
  },
];

export default function HomePage() {
  const [engine, setEngine] = useState<HealthResponse["engine"] | null>(null);

  useEffect(() => {
    api<HealthResponse>("/api/health")
      .then((res) => setEngine(res.engine))
      .catch(() => null);
  }, []);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(99,102,241,0.16),transparent_70%)]" />

      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-500/25">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-[15px] font-bold tracking-tight text-slate-900">Atoms Demo</span>
        </div>
        {engine && <EngineBadge capabilities={engine} />}
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-5 pb-16 pt-12 sm:pt-20">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/70 px-3 py-1 text-xs font-medium text-indigo-600">
          <Sparkles className="h-3 w-3" />
          智能体团队 · 对话式应用构建
        </div>
        <h1 className="text-center text-3xl font-bold tracking-tight text-slate-900 sm:text-[42px] sm:leading-[1.15]">
          和你的智能体团队一起，
          <br className="hidden sm:block" />
          把想法变成
          <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
            可用的应用
          </span>
        </h1>
        <p className="mt-4 max-w-xl text-center text-[15px] leading-relaxed text-slate-500">
          描述你想要的页面或应用。团队负责人 Mike 会整理一份任务简报并委派给工程师 Alex，代码、版本与实时预览一步到位。
        </p>

        <div className="mt-8 w-full">
          <HomeComposer />
        </div>

        <div className="mt-14 w-full">
          <ProjectList />
        </div>

        <div className="mt-16 grid w-full gap-3 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 backdrop-blur"
            >
              <feature.icon className="mb-2.5 h-4 w-4 text-indigo-500" />
              <h3 className="text-[13px] font-semibold text-slate-800">{feature.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{feature.description}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-5 pb-6 text-center text-[11px] text-slate-400">
        Atoms Demo · 由 AI Agent 团队驱动 · 数据持久化于 SQLite
      </footer>
    </div>
  );
}
