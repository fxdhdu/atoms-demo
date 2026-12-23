import { and, asc, desc, eq, sql } from "drizzle-orm";
import { database, withTx } from "./index";
import { files, messages, projects, runs, steps, toolCalls, versions } from "./schema";
import { parseJson } from "./queries";
import { getEngineConfig } from "../agent/config";
import { byteLength, newId, now, titleFromMessage } from "../util";
import {
  FILE_PATHS,
  isProjectFiles,
  type Brief,
  type FeedbackValue,
  type ProjectFiles,
  type StepStatus,
} from "../types";

/* ------------------------------------------------------------------ */
/* Projects & messages                                                 */
/* ------------------------------------------------------------------ */

export async function createProjectWithMessage(
  message: string,
): Promise<{ projectId: string; messageId: string }> {
  const t = now();
  const projectId = newId();
  const messageId = newId();
  await withTx(async (tx) => {
    await tx.insert(projects).values({
      id: projectId,
      title: titleFromMessage(message),
      nextSeq: 1,
      rev: 1,
      previewRev: 0,
      createdAt: t,
      updatedAt: t,
    });
    await tx.insert(messages).values({
      id: messageId,
      projectId,
      seq: null,
      author: "user",
      kind: "text",
      content: message,
      status: "queued",
      queuePosition: 1,
      createdAt: t,
      updatedAt: t,
    });
  });
  return { projectId, messageId };
}

export async function enqueueMessage(
  projectId: string,
  content: string,
): Promise<{ messageId: string } | null> {
  const t = now();
  const messageId = newId();
  return withTx(async (tx) => {
    const [project] = await tx
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    if (!project) return null;
    const queued = await tx
      .select({ queuePosition: messages.queuePosition })
      .from(messages)
      .where(and(eq(messages.projectId, projectId), eq(messages.status, "queued")));
    const maxPos = queued.reduce((m, r) => Math.max(m, r.queuePosition ?? 0), 0);
    await tx.insert(messages).values({
      id: messageId,
      projectId,
      seq: null,
      author: "user",
      kind: "text",
      content,
      status: "queued",
      queuePosition: maxPos + 1,
      createdAt: t,
      updatedAt: t,
    });
    await tx.update(projects).set({ rev: sql`${projects.rev} + 1`, updatedAt: t }).where(eq(projects.id, projectId));
    return { messageId };
  });
}

export type QueueMutationResult = "ok" | "not_found" | "not_queued";

export async function editQueuedMessage(
  projectId: string,
  messageId: string,
  content: string,
): Promise<QueueMutationResult> {
  const t = now();
  return withTx(async (tx) => {
    const [msg] = await tx
      .select()
      .from(messages)
      .where(and(eq(messages.id, messageId), eq(messages.projectId, projectId)))
      .limit(1);
    if (!msg) return "not_found";
    if (msg.status !== "queued" || msg.author !== "user") return "not_queued";
    await tx.update(messages).set({ content, updatedAt: t }).where(eq(messages.id, messageId));
    await tx.update(projects).set({ rev: sql`${projects.rev} + 1`, updatedAt: t }).where(eq(projects.id, projectId));
    return "ok";
  });
}

export async function deleteQueuedMessage(
  projectId: string,
  messageId: string,
): Promise<QueueMutationResult> {
  const t = now();
  return withTx(async (tx) => {
    const [msg] = await tx
      .select()
      .from(messages)
      .where(and(eq(messages.id, messageId), eq(messages.projectId, projectId)))
      .limit(1);
    if (!msg) return "not_found";
    if (msg.status !== "queued" || msg.author !== "user") return "not_queued";
    await tx.delete(messages).where(eq(messages.id, messageId));
    // Keep positions dense so the UI shows a clean 1..N queue.
    const remaining = await tx
      .select({ id: messages.id })
      .from(messages)
      .where(and(eq(messages.projectId, projectId), eq(messages.status, "queued")))
      .orderBy(asc(messages.queuePosition), asc(messages.createdAt));
    for (let i = 0; i < remaining.length; i += 1) {
      await tx
        .update(messages)
        .set({ queuePosition: i + 1, updatedAt: t })
        .where(eq(messages.id, remaining[i]!.id));
    }
    await tx.update(projects).set({ rev: sql`${projects.rev} + 1`, updatedAt: t }).where(eq(projects.id, projectId));
    return "ok";
  });
}

export async function reorderQueue(projectId: string, messageIds: string[]): Promise<boolean> {
  const t = now();
  return withTx(async (tx) => {
    const queued = await tx
      .select({ id: messages.id })
      .from(messages)
      .where(and(eq(messages.projectId, projectId), eq(messages.status, "queued")));
    if (queued.length !== messageIds.length) return false;
    if (new Set(messageIds).size !== messageIds.length) return false;
    const current = new Set(queued.map((q) => q.id));
    for (const id of messageIds) if (!current.has(id)) return false;
    for (let i = 0; i < messageIds.length; i += 1) {
      await tx
        .update(messages)
        .set({ queuePosition: i + 1, updatedAt: t })
        .where(eq(messages.id, messageIds[i]!));
    }
    await tx.update(projects).set({ rev: sql`${projects.rev} + 1`, updatedAt: t }).where(eq(projects.id, projectId));
    return true;
  });
}

export async function setFeedback(
  projectId: string,
  messageId: string,
  value: FeedbackValue | null,
): Promise<boolean> {
  const t = now();
  return withTx(async (tx) => {
    const [msg] = await tx
      .select()
      .from(messages)
      .where(and(eq(messages.id, messageId), eq(messages.projectId, projectId)))
      .limit(1);
    if (!msg || msg.author === "user" || msg.author === "system") return false;
    await tx.update(messages).set({ feedback: value, updatedAt: t }).where(eq(messages.id, messageId));
    await tx.update(projects).set({ rev: sql`${projects.rev} + 1`, updatedAt: t }).where(eq(projects.id, projectId));
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* Runtime: claim, steps, tool calls, delivery                         */
/* ------------------------------------------------------------------ */

export interface ClaimedRun {
  runId: string;
  projectId: string;
  triggerMessageId: string;
  triggerContent: string;
  resumedFromRunId: string | null;
  baseVersionId: string | null;
  baseFiles: ProjectFiles | null;
  brief: Brief | null;
  briefRevision: number;
  engine: string;
  model: string | null;
}

/**
 * Atomically claim the oldest queued message of a project and create its run.
 * Runs inside the process-wide write lock, so concurrent drains cannot double-claim.
 */
export async function claimNextQueued(projectId: string): Promise<ClaimedRun | null> {
  const cfg = getEngineConfig();
  const t = now();
  return withTx(async (tx) => {
    const [project] = await tx.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return null;
    const [next] = await tx
      .select()
      .from(messages)
      .where(and(eq(messages.projectId, projectId), eq(messages.status, "queued")))
      .orderBy(asc(messages.queuePosition), asc(messages.createdAt))
      .limit(1);
    if (!next) return null;

    const [latestRun] = await tx
      .select()
      .from(runs)
      .where(eq(runs.projectId, projectId))
      .orderBy(desc(runs.startedAt), desc(runs.createdAt))
      .limit(1);

    const fileRows = await tx.select().from(files).where(eq(files.projectId, projectId));
    const baseFiles = fileRows.length > 0 ? filesFromRowsLocal(fileRows) : null;

    const [updatedProject] = await tx
      .update(projects)
      .set({ nextSeq: sql`${projects.nextSeq} + 1`, rev: sql`${projects.rev} + 1`, updatedAt: t })
      .where(eq(projects.id, projectId))
      .returning({ nextSeq: projects.nextSeq });
    const seq = (updatedProject?.nextSeq ?? project.nextSeq + 1) - 1;

    const runId = newId();
    const resumedFromRunId =
      latestRun && (latestRun.status === "stopped" || latestRun.status === "failed") ? latestRun.id : null;
    const briefRevision = (latestRun?.briefRevision ?? 0) + 1;
    const brief = parseJson<Brief>(latestRun?.briefJson ?? null);

    await tx.insert(runs).values({
      id: runId,
      projectId,
      triggerMessageId: next.id,
      status: "running",
      resumedFromRunId,
      baseVersionId: project.currentVersionId,
      baseFilesJson: JSON.stringify(baseFiles ?? {}),
      briefJson: latestRun?.briefJson ?? null,
      briefRevision,
      engine: cfg.provider,
      model: cfg.model,
      startedAt: t,
      createdAt: t,
    });
    await tx
      .update(messages)
      .set({ status: "running", seq, queuePosition: null, runId, updatedAt: t })
      .where(eq(messages.id, next.id));

    return {
      runId,
      projectId,
      triggerMessageId: next.id,
      triggerContent: next.content,
      resumedFromRunId,
      baseVersionId: project.currentVersionId,
      baseFiles,
      brief,
      briefRevision,
      engine: cfg.provider,
      model: cfg.model,
    };
  });
}

function filesFromRowsLocal(rows: { path: string; content: string }[]): ProjectFiles {
  const out = { "index.html": "", "styles.css": "", "app.js": "" } as ProjectFiles;
  for (const row of rows) {
    if ((FILE_PATHS as readonly string[]).includes(row.path)) {
      out[row.path as (typeof FILE_PATHS)[number]] = row.content;
    }
  }
  return out;
}

export async function createAgentMessage(args: {
  projectId: string;
  runId: string;
  author: "mike" | "alex";
  kind: "brief" | "delivery";
}): Promise<{ messageId: string; seq: number }> {
  const t = now();
  return withTx(async (tx) => {
    const [updated] = await tx
      .update(projects)
      .set({ nextSeq: sql`${projects.nextSeq} + 1`, rev: sql`${projects.rev} + 1`, updatedAt: t })
      .where(eq(projects.id, args.projectId))
      .returning({ nextSeq: projects.nextSeq });
    const seq = (updated?.nextSeq ?? 1) - 1;
    const messageId = newId();
    await tx.insert(messages).values({
      id: messageId,
      projectId: args.projectId,
      seq,
      author: args.author,
      kind: args.kind,
      content: "",
      status: "running",
      runId: args.runId,
      createdAt: t,
      updatedAt: t,
    });
    return { messageId, seq };
  });
}

export async function addStep(args: {
  runId: string;
  agent: "mike" | "alex";
  title: string;
  description: string;
}): Promise<string> {
  const db = await database();
  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${steps.seq}), 0)` })
    .from(steps)
    .where(and(eq(steps.runId, args.runId), eq(steps.agent, args.agent)));
  const seq = Number(row?.max ?? 0) + 1;
  const id = newId();
  await db.insert(steps).values({
    id,
    runId: args.runId,
    agent: args.agent,
    seq,
    title: args.title,
    description: args.description,
    status: "running",
    startedAt: now(),
  });
  return id;
}

export async function finishStep(
  stepId: string,
  status: "completed" | "failed" | "stopped" = "completed",
): Promise<void> {
  const db = await database();
  await db
    .update(steps)
    .set({ status, finishedAt: now() })
    .where(and(eq(steps.id, stepId), eq(steps.status, "running")));
}

export interface ToolCallInput {
  runId: string;
  stepId: string;
  tool: string;
  label: string;
  summary: string;
  input?: unknown;
  output?: unknown;
  status?: StepStatus;
}

export async function addToolCall(args: ToolCallInput): Promise<string> {
  const db = await database();
  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${toolCalls.seq}), 0)` })
    .from(toolCalls)
    .where(eq(toolCalls.runId, args.runId));
  const seq = Number(row?.max ?? 0) + 1;
  const id = newId();
  await db.insert(toolCalls).values({
    id,
    runId: args.runId,
    stepId: args.stepId,
    seq,
    tool: args.tool,
    label: args.label,
    summary: args.summary,
    inputJson: JSON.stringify(args.input ?? {}),
    outputJson: JSON.stringify(args.output ?? {}),
    status: args.status ?? "completed",
    createdAt: now(),
  });
  return id;
}

export async function finalizeMikeMessage(args: {
  runId: string;
  projectId: string;
  messageId: string;
  content: string;
  brief: Brief;
  revision: number;
  projectTitle?: string | null;
}): Promise<void> {
  const t = now();
  await withTx(async (tx) => {
    await tx
      .update(messages)
      .set({
        content: args.content,
        metaJson: JSON.stringify({ brief: args.brief, revision: args.revision }),
        status: "completed",
        updatedAt: t,
        completedAt: t,
      })
      .where(and(eq(messages.id, args.messageId), eq(messages.status, "running")));
    await tx
      .update(runs)
      .set({ briefJson: JSON.stringify(args.brief), briefRevision: args.revision })
      .where(eq(runs.id, args.runId));
    const patch: { rev: ReturnType<typeof sql>; updatedAt: number; title?: string } = {
      rev: sql`${projects.rev} + 1`,
      updatedAt: t,
    };
    if (args.projectTitle && args.projectTitle.trim()) patch.title = args.projectTitle.trim().slice(0, 60);
    await tx.update(projects).set(patch).where(eq(projects.id, args.projectId));
  });
}

export interface CommitDeliveryArgs {
  runId: string;
  projectId: string;
  messageId: string;
  stepId: string;
  filesData: ProjectFiles;
  versionName: string;
  versionSummary: string;
  messageContent: string;
  projectTitle?: string | null;
}

export async function commitDelivery(
  args: CommitDeliveryArgs,
): Promise<{ versionId: string; versionNumber: number }> {
  const t = now();
  return withTx(async (tx) => {
    // 1. Working tree snapshot
    await tx.delete(files).where(eq(files.projectId, args.projectId));
    for (const path of FILE_PATHS) {
      await tx.insert(files).values({
        projectId: args.projectId,
        path,
        content: args.filesData[path],
        updatedAt: t,
      });
    }

    // 2. Immutable version snapshot
    const [maxRow] = await tx
      .select({ max: sql<number>`coalesce(max(${versions.number}), 0)` })
      .from(versions)
      .where(eq(versions.projectId, args.projectId));
    const number = Number(maxRow?.max ?? 0) + 1;
    const versionId = newId();
    await tx.insert(versions).values({
      id: versionId,
      projectId: args.projectId,
      number,
      name: args.versionName,
      summary: args.versionSummary,
      filesJson: JSON.stringify(args.filesData),
      kind: "generated",
      sourceRunId: args.runId,
      sourceMessageId: args.messageId,
      createdAt: t,
    });

    // 3. Delivery tool call + step completion
    const [tcRow] = await tx
      .select({ max: sql<number>`coalesce(max(${toolCalls.seq}), 0)` })
      .from(toolCalls)
      .where(eq(toolCalls.runId, args.runId));
    await tx.insert(toolCalls).values({
      id: newId(),
      runId: args.runId,
      stepId: args.stepId,
      seq: Number(tcRow?.max ?? 0) + 1,
      tool: "create_version",
      label: "交付版本",
      summary: `版本 ${number} · ${args.versionName}`,
      inputJson: JSON.stringify({ number, name: args.versionName }),
      outputJson: JSON.stringify({
        versionId,
        totalBytes: FILE_PATHS.reduce((n, p) => n + byteLength(args.filesData[p]), 0),
      }),
      status: "completed",
      createdAt: t,
    });
    await tx
      .update(steps)
      .set({ status: "completed", finishedAt: t })
      .where(eq(steps.id, args.stepId));

    // 4. Messages, run, project
    await tx
      .update(messages)
      .set({ content: args.messageContent, status: "completed", versionId, updatedAt: t, completedAt: t })
      .where(eq(messages.id, args.messageId));

    const [runRow] = await tx
      .select({ triggerMessageId: runs.triggerMessageId })
      .from(runs)
      .where(eq(runs.id, args.runId))
      .limit(1);
    await tx.update(runs).set({ status: "completed", versionId, finishedAt: t }).where(eq(runs.id, args.runId));
    if (runRow) {
      await tx
        .update(messages)
        .set({ status: "completed", completedAt: t, updatedAt: t })
        .where(and(eq(messages.id, runRow.triggerMessageId), eq(messages.status, "running")));
    }

    const patch: {
      currentVersionId: string;
      previewRev: ReturnType<typeof sql>;
      rev: ReturnType<typeof sql>;
      updatedAt: number;
      title?: string;
    } = {
      currentVersionId: versionId,
      previewRev: sql`${projects.previewRev} + 1`,
      rev: sql`${projects.rev} + 1`,
      updatedAt: t,
    };
    if (args.projectTitle && args.projectTitle.trim()) patch.title = args.projectTitle.trim().slice(0, 60);
    await tx.update(projects).set(patch).where(eq(projects.id, args.projectId));

    return { versionId, versionNumber: number };
  });
}

export async function markStopRequested(runId: string): Promise<void> {
  const db = await database();
  await db
    .update(runs)
    .set({ stopRequestedAt: now() })
    .where(and(eq(runs.id, runId), eq(runs.status, "running")));
}

export async function markRunStopped(runId: string, note?: string): Promise<void> {
  const t = now();
  await withTx(async (tx) => {
    const [run] = await tx.select().from(runs).where(eq(runs.id, runId)).limit(1);
    if (!run || run.status !== "running") return;
    await tx
      .update(steps)
      .set({ status: "stopped", finishedAt: t })
      .where(and(eq(steps.runId, runId), eq(steps.status, "running")));
    const activeMessages = await tx
      .select()
      .from(messages)
      .where(and(eq(messages.runId, runId), eq(messages.status, "running")));
    for (const m of activeMessages) {
      let content = m.content;
      if (!content) {
        if (m.author === "mike") content = "已停止当前任务。已完成的步骤会被保留，你可以补充信息后继续。";
        else if (m.author === "alex")
          content = "已停止当前任务，已完成的步骤和成果都已保留。补充信息后可以继续。";
      }
      await tx
        .update(messages)
        .set({ status: "stopped", content, updatedAt: t, completedAt: t })
        .where(eq(messages.id, m.id));
    }
    await tx
      .update(runs)
      .set({ status: "stopped", finishedAt: t, error: note ?? run.error })
      .where(eq(runs.id, runId));
    await tx
      .update(projects)
      .set({ rev: sql`${projects.rev} + 1`, updatedAt: t })
      .where(eq(projects.id, run.projectId));
  });
}

export async function markRunFailed(runId: string, message?: string): Promise<void> {
  const t = now();
  const errText = (message ?? "任务执行失败").slice(0, 500);
  await withTx(async (tx) => {
    const [run] = await tx.select().from(runs).where(eq(runs.id, runId)).limit(1);
    if (!run || run.status !== "running") return;
    await tx
      .update(steps)
      .set({ status: "failed", finishedAt: t })
      .where(and(eq(steps.runId, runId), eq(steps.status, "running")));
    const activeMessages = await tx
      .select()
      .from(messages)
      .where(and(eq(messages.runId, runId), eq(messages.status, "running")));
    for (const m of activeMessages) {
      const content =
        m.content ||
        (m.author === "mike" || m.author === "alex"
          ? "任务执行失败，请稍后重试，或补充信息后继续。"
          : m.content);
      await tx
        .update(messages)
        .set({ status: "failed", content, error: errText, updatedAt: t, completedAt: t })
        .where(eq(messages.id, m.id));
    }
    await tx.update(runs).set({ status: "failed", finishedAt: t, error: errText }).where(eq(runs.id, runId));
    await tx
      .update(projects)
      .set({ rev: sql`${projects.rev} + 1`, updatedAt: t })
      .where(eq(projects.id, run.projectId));
  });
}

/* ------------------------------------------------------------------ */
/* Restore (version history extension)                                 */
/* ------------------------------------------------------------------ */

export type RestoreTarget =
  | { type: "version"; versionId: string }
  | { type: "message"; messageId: string };

export type RestoreResult =
  | { ok: true; versionNumber: number; notice: string }
  | { ok: false; reason: "not_found" | "busy" | "invalid_target" };

export async function restoreProject(
  projectId: string,
  target: RestoreTarget,
): Promise<RestoreResult> {
  const t = now();
  return withTx(async (tx) => {
    const [project] = await tx.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return { ok: false, reason: "not_found" };

    const [running] = await tx
      .select({ id: runs.id })
      .from(runs)
      .where(and(eq(runs.projectId, projectId), eq(runs.status, "running")))
      .limit(1);
    if (running) return { ok: false, reason: "busy" };
    const [queued] = await tx
      .select({ id: messages.id })
      .from(messages)
      .where(and(eq(messages.projectId, projectId), eq(messages.status, "queued")))
      .limit(1);
    if (queued) return { ok: false, reason: "busy" };

    let restoredFiles: ProjectFiles | null = null;
    let sourceVersionNumber: number | null = null;
    let sourceVersionName = "";
    let restoredFromVersionId: string | null = null;

    if (target.type === "version") {
      const [v] = await tx
        .select()
        .from(versions)
        .where(and(eq(versions.id, target.versionId), eq(versions.projectId, projectId)))
        .limit(1);
      if (!v) return { ok: false, reason: "not_found" };
      const parsed = parseJson<ProjectFiles>(v.filesJson);
      if (!parsed || !isProjectFiles(parsed)) return { ok: false, reason: "invalid_target" };
      restoredFiles = parsed;
      sourceVersionNumber = v.number;
      sourceVersionName = v.name;
      restoredFromVersionId = v.id;
    } else {
      const [msg] = await tx
        .select()
        .from(messages)
        .where(and(eq(messages.id, target.messageId), eq(messages.projectId, projectId)))
        .limit(1);
      if (!msg || msg.author !== "alex" || !msg.runId) return { ok: false, reason: "not_found" };
      const [run] = await tx.select().from(runs).where(eq(runs.id, msg.runId)).limit(1);
      if (!run) return { ok: false, reason: "not_found" };
      const base = parseJson<ProjectFiles>(run.baseFilesJson);
      if (!base || !isProjectFiles(base) || Object.values(base).every((v) => !v.trim())) {
        return { ok: false, reason: "invalid_target" };
      }
      restoredFiles = base;
      restoredFromVersionId = run.baseVersionId;
      if (run.baseVersionId) {
        const [bv] = await tx
          .select()
          .from(versions)
          .where(eq(versions.id, run.baseVersionId))
          .limit(1);
        if (bv) {
          sourceVersionNumber = bv.number;
          sourceVersionName = bv.name;
        }
      }
    }

    const [maxRow] = await tx
      .select({ max: sql<number>`coalesce(max(${versions.number}), 0)` })
      .from(versions)
      .where(eq(versions.projectId, projectId));
    const number = Number(maxRow?.max ?? 0) + 1;
    const versionId = newId();
    const versionName = sourceVersionNumber ? `还原至版本 ${sourceVersionNumber}` : "还原至上一状态";
    const versionSummary =
      target.type === "message"
        ? sourceVersionNumber
          ? `还原到该消息修改之前的状态（对应版本 ${sourceVersionNumber}「${sourceVersionName}」）`
          : "还原到该消息修改之前的状态"
        : `还原自版本 ${sourceVersionNumber}「${sourceVersionName}」`;

    await tx.delete(files).where(eq(files.projectId, projectId));
    for (const path of FILE_PATHS) {
      await tx.insert(files).values({
        projectId,
        path,
        content: restoredFiles[path],
        updatedAt: t,
      });
    }
    await tx.insert(versions).values({
      id: versionId,
      projectId,
      number,
      name: versionName,
      summary: versionSummary,
      filesJson: JSON.stringify(restoredFiles),
      kind: "restored",
      restoredFromVersionId,
      createdAt: t,
    });

    const [updated] = await tx
      .update(projects)
      .set({
        nextSeq: sql`${projects.nextSeq} + 1`,
        currentVersionId: versionId,
        previewRev: sql`${projects.previewRev} + 1`,
        rev: sql`${projects.rev} + 1`,
        updatedAt: t,
      })
      .where(eq(projects.id, projectId))
      .returning({ nextSeq: projects.nextSeq });
    const seq = (updated?.nextSeq ?? 1) - 1;

    const notice =
      target.type === "message"
        ? `已还原到该消息修改之前的状态${sourceVersionNumber ? `（版本 ${sourceVersionNumber}：${sourceVersionName}）` : ""}，并保存为新版本 ${number}：${versionName}。`
        : `已还原至版本 ${sourceVersionNumber}：${sourceVersionName}，并保存为新版本 ${number}：${versionName}。`;
    await tx.insert(messages).values({
      id: newId(),
      projectId,
      seq,
      author: "system",
      kind: "notice",
      content: notice,
      status: "completed",
      versionId,
      createdAt: t,
      updatedAt: t,
      completedAt: t,
    });

    return { ok: true, versionNumber: number, notice };
  });
}
