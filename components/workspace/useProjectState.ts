"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProjectState } from "@/lib/types";

/**
 * DB-backed adaptive polling:
 * - 700ms while a run is active or the queue is non-empty
 * - 3.5s when idle (picks up external changes / other tabs)
 * - pauses while the tab is hidden, refreshes immediately on visibility
 * Requests never overlap: an explicit refresh aborts the in-flight one.
 */
export function useProjectState(projectId: string) {
  const [state, setState] = useState<ProjectState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refreshRef = useRef<() => void>(() => {});

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let ctrl: AbortController | null = null;

    const schedule = (delay: number) => {
      if (stopped) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void tick();
      }, delay);
    };

    const tick = async () => {
      if (stopped) return;
      if (document.visibilityState === "hidden") {
        schedule(1200);
        return;
      }
      ctrl?.abort();
      ctrl = new AbortController();
      let nextDelay = 3500;
      try {
        const res = await fetch(`/api/projects/${projectId}/state`, {
          signal: ctrl.signal,
          cache: "no-store",
        });
        if (!res.ok) {
          if (res.status === 404) {
            setError("项目不存在或已被删除");
            nextDelay = 10000;
          } else {
            setError("加载状态失败，正在重试…");
            nextDelay = 2000;
          }
        } else {
          const data = (await res.json()) as ProjectState;
          if (stopped) return;
          setState(data);
          setError(null);
          const busy = !!data.activeRun || data.queue.length > 0;
          nextDelay = busy ? 700 : 3500;
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError("网络异常，正在重试…");
        nextDelay = 2000;
      }
      schedule(nextDelay);
    };

    const refresh = () => {
      if (stopped) return;
      if (timer) clearTimeout(timer);
      void tick();
    };
    refreshRef.current = refresh;

    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    void tick();

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      ctrl?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [projectId]);

  const refresh = useCallback(() => refreshRef.current(), []);
  return { state, error, refresh };
}
