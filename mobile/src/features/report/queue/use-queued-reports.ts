import { useEffect, useState } from "react";

import { listReports, onQueueChange, type QueuedReport } from "./db";

/** The person's reports still on the phone, kept up to date as the queue changes. */
export function useQueuedReports(userId: string | undefined): QueuedReport[] {
  const [reports, setReports] = useState<QueuedReport[]>([]);
  useEffect(() => {
    if (!userId) {
      return;
    }
    let shown = true;
    const read = () =>
      void listReports(userId).then(
        (next) => shown && setReports(next),
        () => undefined,
      );
    read();
    const stop = onQueueChange(read);
    return () => {
      shown = false;
      stop();
    };
  }, [userId]);
  return userId ? reports : [];
}
