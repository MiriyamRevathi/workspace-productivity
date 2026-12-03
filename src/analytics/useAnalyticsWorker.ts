import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeFullAnalytics,
  type AnalyticsInput,
  type FullAnalyticsReport,
} from './analyticsService';
import { useWorkSphereStore } from '../store/useWorkSphereStore';

export function useAnalyticsWorker(): FullAnalyticsReport {
  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);
  const habits = useWorkSphereStore((s) => s.habits);
  const goals = useWorkSphereStore((s) => s.goals);
  const timeEntries = useWorkSphereStore((s) => s.timeEntries);
  const focusSessions = useWorkSphereStore((s) => s.focusSessions);

  const payload = useMemo<AnalyticsInput>(
    () => ({ tasks, projects, habits, goals, timeEntries, focusSessions }),
    [tasks, projects, habits, goals, timeEntries, focusSessions]
  );

  // Compute initial value synchronously so there is zero flash or loading lag
  const [report, setReport] = useState<FullAnalyticsReport>(() => computeFullAnalytics(payload));
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (typeof Worker === 'undefined') return;
    try {
      const worker = new Worker(new URL('../workers/analytics.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (event: MessageEvent<{ requestId: number; report: FullAnalyticsReport }>) => {
        if (event.data.requestId === reqIdRef.current) {
          setReport(event.data.report);
        }
      };
      workerRef.current = worker;
      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      workerRef.current = null;
      return undefined;
    }
  }, []);

  useEffect(() => {
    if (workerRef.current) {
      reqIdRef.current += 1;
      workerRef.current.postMessage({ requestId: reqIdRef.current, payload });
    } else {
      setReport(computeFullAnalytics(payload));
    }
  }, [payload]);

  return report;
}
