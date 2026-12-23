import { z } from "zod";
import type { AlexResult, Brief } from "../types";

export const briefSchema = z.object({
  projectTitle: z.string().min(1).max(60),
  taskName: z.string().min(1).max(80),
  goal: z.string().min(1).max(600),
  audience: z.string().min(1).max(200),
  sections: z
    .array(
      z.object({
        heading: z.string().min(1).max(80),
        requirements: z.array(z.string().min(1).max(400)).min(1).max(8),
      }),
    )
    .min(1)
    .max(6),
  constraints: z.array(z.string().min(1).max(400)).min(1).max(8),
  acceptance: z.array(z.string().min(1).max(400)).min(1).max(8),
  delegation: z.string().min(1).max(200),
});

export const alexResultSchema = z.object({
  versionName: z.string().min(1).max(40),
  summary: z.string().min(1).max(800),
  files: z.object({
    "index.html": z.string().min(1),
    "styles.css": z.string().min(1),
    "app.js": z.string().min(1),
  }),
});

/** Incremental edit result: SEARCH/REPLACE edits instead of full files. */
export const alexPatchSchema = z.object({
  versionName: z.string().min(1).max(40),
  summary: z.string().min(1).max(800),
  edits: z
    .array(
      z.object({
        path: z.enum(["index.html", "styles.css", "app.js"]),
        search: z.string().min(1).max(64000),
        replace: z.string().max(64000),
      }),
    )
    .min(1)
    .max(24),
});

export type AlexPatchResult = z.infer<typeof alexPatchSchema>;

export function sanitizeAlexPatchResult(result: AlexPatchResult): AlexPatchResult {
  return {
    versionName: result.versionName.trim().slice(0, 40) || "细节更新",
    summary: result.summary.trim().slice(0, 800),
    edits: result.edits,
  };
}

export function sanitizeBrief(brief: Brief): Brief {
  const trim = (s: string, max: number) => s.trim().slice(0, max);
  const delegationRaw = trim(brief.delegation, 200) || "@Alex 负责实现";
  return {
    projectTitle: trim(brief.projectTitle, 60) || "Atoms Demo 项目",
    taskName: trim(brief.taskName, 80) || "任务",
    goal: trim(brief.goal, 600),
    audience: trim(brief.audience, 200),
    sections: brief.sections.slice(0, 6).map((s) => ({
      heading: trim(s.heading, 80),
      requirements: s.requirements.slice(0, 8).map((r) => trim(r, 400)),
    })),
    constraints: brief.constraints.slice(0, 8).map((c) => trim(c, 400)),
    acceptance: brief.acceptance.slice(0, 8).map((a) => trim(a, 400)),
    delegation: delegationRaw.startsWith("@Alex") ? delegationRaw : `@Alex ${delegationRaw}`,
  };
}

export function sanitizeAlexResult(result: AlexResult): AlexResult {
  return {
    versionName: result.versionName.trim().slice(0, 40) || "版本交付",
    summary: result.summary.trim().slice(0, 800),
    files: {
      "index.html": result.files["index.html"],
      "styles.css": result.files["styles.css"],
      "app.js": result.files["app.js"],
    },
  };
}
