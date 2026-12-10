"use client";

import { liveQuery } from "dexie";
import { useEffect, useState } from "react";

import { offlineDb, type QueuedReport } from "./db";

/** Reports still in the browser's queue, newest first; updates as the queue changes. */
export function useQueuedReports(): QueuedReport[] {
  const [reports, setReports] = useState<QueuedReport[]>([]);
  useEffect(() => {
    const subscription = liveQuery(() =>
      offlineDb().reports.orderBy("createdAt").reverse().toArray(),
    ).subscribe({ next: setReports, error: () => setReports([]) });
    return () => subscription.unsubscribe();
  }, []);
  return reports;
}
