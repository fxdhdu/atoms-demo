import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  currentVersionId: text("current_version_id"),
  nextSeq: integer("next_seq").notNull().default(1),
  rev: integer("rev").notNull().default(0),
  previewRev: integer("preview_rev").notNull().default(0),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id").notNull(),
    seq: integer("seq"),
    author: text("author").notNull(),
    kind: text("kind").notNull(),
    content: text("content").notNull().default(""),
    status: text("status").notNull(),
    queuePosition: integer("queue_position"),
    runId: text("run_id"),
    versionId: text("version_id"),
    error: text("error"),
    feedback: text("feedback"),
    metaJson: text("meta_json"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
    completedAt: integer("completed_at"),
  },
  (t) => [
    index("idx_messages_project_seq").on(t.projectId, t.seq),
    index("idx_messages_project_status_queue").on(t.projectId, t.status, t.queuePosition),
  ],
);

export const runs = sqliteTable("runs", {
  id: text("id").primaryKey(),
  projectId: text("project_id").notNull(),
  triggerMessageId: text("trigger_message_id").notNull().unique(),
  status: text("status").notNull(),
  resumedFromRunId: text("resumed_from_run_id"),
  baseVersionId: text("base_version_id"),
  baseFilesJson: text("base_files_json").notNull().default("{}"),
  briefJson: text("brief_json"),
  briefRevision: integer("brief_revision").notNull().default(0),
  versionId: text("version_id"),
  engine: text("engine"),
  model: text("model"),
  stopRequestedAt: integer("stop_requested_at"),
  error: text("error"),
  startedAt: integer("started_at").notNull(),
  finishedAt: integer("finished_at"),
  createdAt: integer("created_at").notNull(),
});

export const steps = sqliteTable(
  "steps",
  {
    id: text("id").primaryKey(),
    runId: text("run_id").notNull(),
    agent: text("agent").notNull(),
    seq: integer("seq").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    status: text("status").notNull(),
    startedAt: integer("started_at").notNull(),
    finishedAt: integer("finished_at"),
  },
  (t) => [index("idx_steps_run").on(t.runId, t.seq)],
);

export const toolCalls = sqliteTable(
  "tool_calls",
  {
    id: text("id").primaryKey(),
    runId: text("run_id").notNull(),
    stepId: text("step_id").notNull(),
    seq: integer("seq").notNull(),
    tool: text("tool").notNull(),
    label: text("label").notNull(),
    summary: text("summary").notNull().default(""),
    inputJson: text("input_json").notNull().default("{}"),
    outputJson: text("output_json").notNull().default("{}"),
    status: text("status").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [index("idx_tool_calls_run").on(t.runId, t.seq)],
);

export const versions = sqliteTable(
  "versions",
  {
    id: text("id").primaryKey(),
    projectId: text("project_id").notNull(),
    number: integer("number").notNull(),
    name: text("name").notNull(),
    summary: text("summary").notNull().default(""),
    filesJson: text("files_json").notNull(),
    kind: text("kind").notNull().default("generated"),
    sourceRunId: text("source_run_id"),
    sourceMessageId: text("source_message_id"),
    restoredFromVersionId: text("restored_from_version_id"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [uniqueIndex("ux_versions_project_number").on(t.projectId, t.number)],
);

export const files = sqliteTable(
  "files",
  {
    projectId: text("project_id").notNull(),
    path: text("path").notNull(),
    content: text("content").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.path] })],
);
