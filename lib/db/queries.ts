import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { database } from "./index";
import { files, messages, projects, runs, steps, toolCalls, versions } from "./schema";
import { describeEngine } from "../agent/config";
import {
  type ActiveRunState,
  type AgentName,
  type Author,
  type Brief,
  type FeedbackValue,
  type MessageKind,
  type MessageState,
  type MessageStatus,
  type ProjectFiles,
  type ProjectState,
  type ProjectSummary,
  type StepState,
  type StepStatus,
  type ToolCallState,
  type VersionKind,
  type VersionState,
  FILE_PATHS,
} from "../types";

export type ProjectRow = typeof projects.$inferSelect;
export type MessageRow = typeof messages.$inferSelect;
export type RunRow = typeof runs.$inferSelect;
export type VersionRow = typeof versions.$inferSelect;

export function parseJson<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function filesFromRows(rows: { path: string; content: string }[]): ProjectFiles {
  const out = { "index.html": "", "styles.css": "", "app.js": "" } as ProjectFiles;
  for (const row of rows) {
    if ((FILE_PATHS as readonly string[]).includes(row.path)) {
      out[row.path as (typeof FILE_PATHS)[number]] = row.content;
    }
  }
  return out;
}

export async function getProjectRow(projectId: string): Promise<ProjectRow | null> {
  const db = await database();
  const [row] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  return row ?? null;
}

export async function getProjectFiles(projectId: string): Promise<ProjectFiles | null> {
  const db = await database();
  const rows = await db.select().from(files).where(eq(files.projectId, projectId));
  if (rows.length === 0) return null;
  return filesFromRows(rows);
}

export async function getVersionRow(projectId: string, versionId: string): Promise<VersionRow | null> {
  const db = await database();
  const [row] = await db
    .select()
    .from(versions)
    .where(and(eq(versions.id, versionId), eq(versions.projectId, projectId)))
    .limit(1);
  return row ?? null;
}

export async function getLatestVersionRow(projectId: string): Promise<VersionRow | null> {
  const db = await database();
  const [row] = await db
    .select()
    .from(versions)
    .where(eq(versions.projectId, projectId))
    .orderBy(desc(versions.number))
    .limit(1);
  return row ?? null;
}

export async function getRunRow(runId: string): Promise<RunRow | null> {
  const db = await database();
  const [row] = await db.select().from(runs).where(eq(runs.id, runId)).limit(1);
  return row ?? null;
}

export async function getMessageRow(messageId: string): Promise<MessageRow | null> {
  const db = await database();
  const [row] = await db.select().from(messages).where(eq(messages.id, messageId)).limit(1);
  return row ?? null;
}

export async function getRunningRuns(): Promise<{ id: string; projectId: string }[]> {
  const db = await database();
  return db.select({ id: runs.id, projectId: runs.projectId }).from(runs).where(eq(runs.status, "running"));
}

export async function listVersionSummaries(
  projectId: string,
): Promise<{ number: number; name: string; summary: string }[]> {
  const db = await database();
  return db
    .select({ number: versions.number, name: versions.name, summary: versions.summary })
    .from(versions)
    .where(eq(versions.projectId, projectId))
    .orderBy(desc(versions.number))
    .limit(6);
}

export async function getCompletedStepTitles(runId: string): Promise<string[]> {
  const db = await database();
  const rows = await db
    .select({ title: steps.title })
    .from(steps)
    .where(and(eq(steps.runId, runId), eq(steps.status, "completed")))
    .orderBy(asc(steps.seq));
  return rows.map((r) => r.title);
}

/** Content of the user message that triggered a run (used when resuming). */
export async function getRunTriggerContent(runId: string): Promise<string | null> {
  const db = await database();
  const [run] = await db
    .select({ triggerMessageId: runs.triggerMessageId })
    .from(runs)
    .where(eq(runs.id, runId))
    .limit(1);
  if (!run) return null;
  const [msg] = await db
    .select({ content: messages.content })
    .from(messages)
    .where(eq(messages.id, run.triggerMessageId))
    .limit(1);
  return msg?.content ?? null;
}

export async function getQueuedProjectIds(): Promise<string[]> {
  const db = await database();
  const rows = await db
    .selectDistinct({ projectId: messages.projectId })
    .from(messages)
    .where(eq(messages.status, "queued"));
  return rows.map((r) => r.projectId);
}

export async function listProjectSummaries(): Promise<ProjectSummary[]> {
  const db = await database();
  const projectRows = await db.select().from(projects).orderBy(desc(projects.updatedAt)).limit(50);
  if (projectRows.length === 0) return [];
  const ids = projectRows.map((p) => p.id);
  const versionRows = await db
    .select({ id: versions.id, projectId: versions.projectId, number: versions.number })
    .from(versions)
    .where(inArray(versions.projectId, ids));

  const countByProject = new Map<string, number>();
  const numberById = new Map<string, number>();
  for (const v of versionRows) {
    countByProject.set(v.projectId, (countByProject.get(v.projectId) ?? 0) + 1);
    numberById.set(v.id, v.number);
  }

  return projectRows.map((p) => ({
    id: p.id,
    title: p.title,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    versionCount: countByProject.get(p.id) ?? 0,
    currentVersionNumber: p.currentVersionId ? (numberById.get(p.currentVersionId) ?? null) : null,
  }));
}

export async function getProjectState(projectId: string): Promise<ProjectState | null> {
  const db = await database();
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!project) return null;

  const [runRows, versionRows, allMessages, queuedRows] = await Promise.all([
    db.select().from(runs).where(eq(runs.projectId, projectId)),
    db.select().from(versions).where(eq(versions.projectId, projectId)).orderBy(desc(versions.number)),
    db.select().from(messages).where(eq(messages.projectId, projectId)).orderBy(asc(messages.seq)),
    db
      .select()
      .from(messages)
      .where(and(eq(messages.projectId, projectId), eq(messages.status, "queued")))
      .orderBy(asc(messages.queuePosition)),
  ]);

  const runIds = runRows.map((r) => r.id);
  let stepRows: (typeof steps.$inferSelect)[] = [];
  let toolRows: (typeof toolCalls.$inferSelect)[] = [];
  if (runIds.length > 0) {
    [stepRows, toolRows] = await Promise.all([
      db.select().from(steps).where(inArray(steps.runId, runIds)).orderBy(asc(steps.seq)),
      db.select().from(toolCalls).where(inArray(toolCalls.runId, runIds)).orderBy(asc(toolCalls.seq)),
    ]);
  }

  const toolsByStep = new Map<string, ToolCallState[]>();
  for (const tc of toolRows) {
    const list = toolsByStep.get(tc.stepId) ?? [];
    list.push({
      id: tc.id,
      tool: tc.tool,
      label: tc.label,
      summary: tc.summary,
      input: parseJson(tc.inputJson) ?? {},
      output: parseJson(tc.outputJson) ?? {},
      status: tc.status as StepStatus,
    });
    toolsByStep.set(tc.stepId, list);
  }

  const stepsByAgent = new Map<string, StepState[]>();
  for (const s of stepRows) {
    const key = `${s.runId}:${s.agent}`;
    const list = stepsByAgent.get(key) ?? [];
    list.push({
      id: s.id,
      agent: s.agent as AgentName,
      seq: s.seq,
      title: s.title,
      description: s.description,
      status: s.status as StepStatus,
      toolCalls: toolsByStep.get(s.id) ?? [],
    });
    stepsByAgent.set(key, list);
  }

  const runById = new Map(runRows.map((r) => [r.id, r]));
  const runningRun = runRows.find((r) => r.status === "running") ?? null;

  const messageStates: MessageState[] = allMessages
    .filter((m) => m.seq !== null)
    .sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0))
    .map((m) => {
      const meta = parseJson<{ brief?: Brief; revision?: number }>(m.metaJson);
      const run = m.runId ? runById.get(m.runId) : undefined;
      let canRestore = false;
      if (m.author === "alex" && m.versionId && run) {
        const base = parseJson<Record<string, string>>(run.baseFilesJson);
        canRestore = !!base && Object.values(base).some((v) => typeof v === "string" && v.trim().length > 0);
      }
      const isAgent = m.author === "mike" || m.author === "alex";
      return {
        id: m.id,
        seq: m.seq ?? 0,
        author: m.author as Author,
        kind: m.kind as MessageKind,
        content: m.content,
        status: m.status as MessageStatus,
        error: m.error,
        runId: m.runId,
        versionId: m.versionId,
        feedback: (m.feedback as FeedbackValue | null) ?? null,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt,
        brief: meta?.brief ?? null,
        briefRevision: typeof meta?.revision === "number" ? meta.revision : null,
        canRestore,
        activity: isAgent && m.runId ? (stepsByAgent.get(`${m.runId}:${m.author}`) ?? []) : [],
      };
    });

  const activeRun: ActiveRunState | null = runningRun
    ? {
        id: runningRun.id,
        triggerMessageId: runningRun.triggerMessageId,
        startedAt: runningRun.startedAt,
        stopRequestedAt: runningRun.stopRequestedAt,
        resumedFromRunId: runningRun.resumedFromRunId,
        engine: runningRun.engine ?? "fallback",
        model: runningRun.model,
      }
    : null;

  const versionStates: VersionState[] = versionRows.map((v) => ({
    id: v.id,
    number: v.number,
    name: v.name,
    summary: v.summary,
    kind: v.kind as VersionKind,
    createdAt: v.createdAt,
    sourceMessageId: v.sourceMessageId,
    restoredFromVersionId: v.restoredFromVersionId,
  }));

  return {
    rev: project.rev,
    previewRev: project.previewRev,
    project: { id: project.id, title: project.title, currentVersionId: project.currentVersionId },
    activeRun,
    queue: queuedRows.map((q) => ({
      id: q.id,
      content: q.content,
      position: q.queuePosition ?? 0,
      createdAt: q.createdAt,
    })),
    messages: messageStates,
    versions: versionStates,
    capabilities: describeEngine(),
  };
}
