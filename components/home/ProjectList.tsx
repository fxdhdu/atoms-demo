"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, formatRelativeTime } from "@/lib/client";
import type { ProjectSummary } from "@/lib/types";

export function ProjectList() {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);

  useEffect(() => {
    let stopped = false;
    const load = async () => {
      try {
        const res = await api<{ projects: ProjectSummary[] }>("/api/projects");
        if (!stopped) setProjects(res.projects);
      } catch {
        if (!stopped) setProjects([]);
      }
    };
    void load();
    const timer = setInterval(load, 5000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  if (!projects || projects.length === 0) return null;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">最近项目</h2>
        <span className="text-[11px] text-slate-400">无需登录 · 继续上次的对话</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <Link
            key={p.id}
            href={`/p/${p.id}`}
            className="group flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/5"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-1 text-sm font-semibold text-slate-800 group-hover:text-indigo-600">
                {p.title}
              </h3>
              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500" />
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
              <span>{formatRelativeTime(p.updatedAt)}</span>
              <span>·</span>
              <span>{p.versionCount > 0 ? `${p.versionCount} 个版本` : "尚未生成版本"}</span>
              {p.currentVersionNumber ? (
                <>
                  <span>·</span>
                  <span>当前版本 {p.currentVersionNumber}</span>
                </>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
