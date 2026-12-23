import { FileText } from "lucide-react";
import type { Brief } from "@/lib/types";

export function BriefCard({ brief, revision }: { brief: Brief; revision: number | null }) {
  return (
    <div className="mt-2.5 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <FileText className="h-3.5 w-3.5 text-indigo-500" />
          任务简报{revision ? ` · 第 ${revision} 版` : ""}
        </span>
        <span className="truncate text-[11px] text-slate-400">{brief.taskName}</span>
      </div>
      <div className="space-y-3 px-4 py-3 text-[13px] leading-relaxed">
        <div>
          <div className="mb-0.5 text-[11px] font-semibold tracking-wide text-slate-400">目标</div>
          <p className="text-slate-700">{brief.goal}</p>
          <p className="mt-1 text-xs text-slate-500">目标用户：{brief.audience}</p>
        </div>

        {brief.sections.map((section, i) => (
          <div key={i}>
            <div className="mb-1 text-[11px] font-semibold tracking-wide text-slate-400">
              {section.heading}
            </div>
            <ul className="space-y-1">
              {section.requirements.map((req, j) => (
                <li key={j} className="flex gap-2 text-slate-700">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-indigo-400" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 px-3 py-2.5">
            <div className="mb-1 text-[11px] font-semibold tracking-wide text-slate-400">约束</div>
            <ul className="space-y-1">
              {brief.constraints.map((c, i) => (
                <li key={i} className="flex gap-1.5 text-xs text-slate-600">
                  <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-emerald-50/60 px-3 py-2.5">
            <div className="mb-1 text-[11px] font-semibold tracking-wide text-emerald-600/80">验收标准</div>
            <ul className="space-y-1">
              {brief.acceptance.map((a, i) => (
                <li key={i} className="flex gap-1.5 text-xs text-slate-600">
                  <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-dashed border-slate-200 pt-2.5 text-xs font-medium text-indigo-600">
          {brief.delegation}
        </div>
      </div>
    </div>
  );
}
