import {
  claimNextQueued,
  markRunStopped,
  markStopRequested,
  type ClaimedRun,
} from "../db/mutations";
import { getQueuedProjectIds, getRunningRuns } from "../db/queries";
import { executeRun } from "./orchestrator";

interface ActiveRun {
  runId: string;
  controller: AbortController;
}

interface RuntimeState {
  active: Map<string, ActiveRun>;
  draining: Set<string>;
  recovered?: Promise<void>;
}

const g = globalThis as unknown as { __atomsRuntime?: RuntimeState };

function rt(): RuntimeState {
  if (!g.__atomsRuntime) {
    g.__atomsRuntime = { active: new Map(), draining: new Set() };
  }
  return g.__atomsRuntime;
}

export function getActiveRun(projectId: string): { runId: string } | null {
  const active = rt().active.get(projectId);
  return active ? { runId: active.runId } : null;
}

/**
 * Drain the project's queue: claim the next queued message (if this project has
 * no active run) and execute it in the background. Safe to call after any
 * mutation — concurrent calls collapse into one claim thanks to `draining`.
 */
export async function kickDrain(projectId: string): Promise<void> {
  const state = rt();
  if (state.active.has(projectId) || state.draining.has(projectId)) return;
  state.draining.add(projectId);

  let claimed: ClaimedRun | null = null;
  try {
    claimed = await claimNextQueued(projectId);
  } catch (err) {
    console.error(`[runtime] claim failed for project ${projectId}:`, err);
    state.draining.delete(projectId);
    return;
  }
  if (!claimed) {
    state.draining.delete(projectId);
    return;
  }

  const controller = new AbortController();
  state.active.set(projectId, { runId: claimed.runId, controller });
  state.draining.delete(projectId);
  console.log(`[runtime] run ${claimed.runId} started (project=${projectId}, engine=${claimed.engine})`);

  const { runId } = claimed;
  void executeRun(claimed, controller.signal)
    .catch((err) => console.error(`[runtime] executeRun crashed for run ${runId}:`, err))
    .finally(() => {
      const current = state.active.get(projectId);
      if (current && current.runId === runId) state.active.delete(projectId);
      void kickDrain(projectId);
    });
}

export async function requestStop(
  projectId: string,
): Promise<{ ok: boolean; reason?: "no_active_run" }> {
  const state = rt();
  const active = state.active.get(projectId);
  if (!active) return { ok: false, reason: "no_active_run" };
  if (active.controller.signal.aborted) return { ok: true };
  try {
    await markStopRequested(active.runId);
  } catch (err) {
    console.error(`[runtime] markStopRequested failed for run ${active.runId}:`, err);
  }
  active.controller.abort();
  console.log(`[runtime] stop requested for run ${active.runId}`);
  return { ok: true };
}

/**
 * On process start (or first request after a dev reload) mark orphaned
 * `running` rows as stopped and resume draining queued messages.
 * Idempotent; the DB is the source of truth.
 */
export async function ensureRecovered(): Promise<void> {
  const state = rt();
  if (!state.recovered) {
    state.recovered = (async () => {
      try {
        const running = await getRunningRuns();
        for (const run of running) {
          if (state.active.has(run.projectId)) continue;
          console.log(`[runtime] recovering orphaned run ${run.id}`);
          await markRunStopped(run.id, "服务重启，任务已中断");
        }
        const queuedProjects = await getQueuedProjectIds();
        for (const projectId of queuedProjects) {
          void kickDrain(projectId);
        }
      } catch (err) {
        console.error("[runtime] recovery failed:", err);
      }
    })();
  }
  await state.recovered;
}
