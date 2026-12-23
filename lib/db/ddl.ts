/**
 * Idempotent DDL executed once per process (embedded so the standalone build
 * never has to trace migration files). Mirrors lib/db/schema.ts.
 */
export const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    current_version_id TEXT,
    next_seq INTEGER NOT NULL DEFAULT 1,
    rev INTEGER NOT NULL DEFAULT 0,
    preview_rev INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    seq INTEGER,
    author TEXT NOT NULL,
    kind TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL,
    queue_position INTEGER,
    run_id TEXT,
    version_id TEXT,
    error TEXT,
    feedback TEXT,
    meta_json TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    completed_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS idx_messages_project_seq ON messages(project_id, seq)`,
  `CREATE INDEX IF NOT EXISTS idx_messages_project_status_queue ON messages(project_id, status, queue_position)`,
  `CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    trigger_message_id TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL,
    resumed_from_run_id TEXT,
    base_version_id TEXT,
    base_files_json TEXT NOT NULL DEFAULT '{}',
    brief_json TEXT,
    brief_revision INTEGER NOT NULL DEFAULT 0,
    version_id TEXT,
    engine TEXT,
    model TEXT,
    stop_requested_at INTEGER,
    error TEXT,
    started_at INTEGER NOT NULL,
    finished_at INTEGER,
    created_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ux_runs_one_running ON runs(project_id) WHERE status = 'running'`,
  `CREATE TABLE IF NOT EXISTS steps (
    id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    agent TEXT NOT NULL,
    seq INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    finished_at INTEGER
  )`,
  `CREATE INDEX IF NOT EXISTS idx_steps_run ON steps(run_id, seq)`,
  `CREATE TABLE IF NOT EXISTS tool_calls (
    id TEXT PRIMARY KEY,
    run_id TEXT NOT NULL,
    step_id TEXT NOT NULL,
    seq INTEGER NOT NULL,
    tool TEXT NOT NULL,
    label TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    input_json TEXT NOT NULL DEFAULT '{}',
    output_json TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_tool_calls_run ON tool_calls(run_id, seq)`,
  `CREATE TABLE IF NOT EXISTS versions (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    number INTEGER NOT NULL,
    name TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    files_json TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'generated',
    source_run_id TEXT,
    source_message_id TEXT,
    restored_from_version_id TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ux_versions_project_number ON versions(project_id, number)`,
  `CREATE TABLE IF NOT EXISTS files (
    project_id TEXT NOT NULL,
    path TEXT NOT NULL,
    content TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (project_id, path)
  )`,
];
