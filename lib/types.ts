/**
 * Shared types between server and client. Keep this file free of server-only imports.
 */

export const FILE_PATHS = ["index.html", "styles.css", "app.js"] as const;
export type FilePath = (typeof FILE_PATHS)[number];
export type ProjectFiles = Record<FilePath, string>;

export function isProjectFiles(value: unknown): value is ProjectFiles {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return FILE_PATHS.every((p) => typeof v[p] === "string");
}

/** Structured brief written by Mike and rendered as a card in chat. */
export interface Brief {
  projectTitle: string;
  taskName: string;
  goal: string;
  audience: string;
  sections: { heading: string; requirements: string[] }[];
  constraints: string[];
  acceptance: string[];
  delegation: string;
}

/** Structured result returned by Alex. */
export interface AlexResult {
  versionName: string;
  summary: string;
  files: ProjectFiles;
}

export type Author = "user" | "mike" | "alex" | "system";
export type MessageKind = "text" | "brief" | "delivery" | "notice";
export type MessageStatus = "queued" | "running" | "completed" | "stopped" | "failed";
export type RunStatus = "running" | "completed" | "stopped" | "failed";
export type StepStatus = "running" | "completed" | "stopped" | "failed";
export type VersionKind = "generated" | "restored";
export type FeedbackValue = "up" | "down";
export type AgentName = "mike" | "alex";

export interface ToolCallState {
  id: string;
  tool: string;
  label: string;
  summary: string;
  input: unknown;
  output: unknown;
  status: StepStatus;
}

export interface StepState {
  id: string;
  agent: AgentName;
  seq: number;
  title: string;
  description: string;
  status: StepStatus;
  toolCalls: ToolCallState[];
}

export interface MessageState {
  id: string;
  seq: number;
  author: Author;
  kind: MessageKind;
  content: string;
  status: MessageStatus;
  error: string | null;
  runId: string | null;
  versionId: string | null;
  feedback: FeedbackValue | null;
  createdAt: number;
  updatedAt: number;
  brief: Brief | null;
  briefRevision: number | null;
  canRestore: boolean;
  activity: StepState[];
}

export interface VersionState {
  id: string;
  number: number;
  name: string;
  summary: string;
  kind: VersionKind;
  createdAt: number;
  sourceMessageId: string | null;
  restoredFromVersionId: string | null;
}

export interface QueueItemState {
  id: string;
  content: string;
  position: number;
  createdAt: number;
}

export interface ActiveRunState {
  id: string;
  triggerMessageId: string;
  startedAt: number;
  stopRequestedAt: number | null;
  resumedFromRunId: string | null;
  engine: string;
  model: string | null;
}

export interface ProjectState {
  rev: number;
  previewRev: number;
  project: { id: string; title: string; currentVersionId: string | null };
  activeRun: ActiveRunState | null;
  queue: QueueItemState[];
  messages: MessageState[];
  versions: VersionState[];
  capabilities: { provider: string; model: string | null; fallback: boolean };
}

export interface ProjectSummary {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  versionCount: number;
  currentVersionNumber: number | null;
}

export const MAX_MESSAGE_LENGTH = 2000;
