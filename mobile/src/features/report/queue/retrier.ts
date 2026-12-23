import type { SendOutcome } from "@isg/api-client/queue";

const FIRST_DELAY = 5_000;
const LONGEST_DELAY = 5 * 60_000;

/** 5 seconds, then twice as long after each attempt, up to five minutes. */
export const retryDelay = (attempt: number): number =>
  Math.min(FIRST_DELAY * 2 ** attempt, LONGEST_DELAY);

/**
 * Runs `send` when asked and, while something is still waiting, again after growing pauses. A
 * reason to believe the connection is back (`now`) starts the pauses over.
 */
export function createRetrier(send: () => Promise<SendOutcome[]>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let attempt = 0;
  let running = false;
  let askedAgain = false;
  let stopped = false;

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => void run(), retryDelay(attempt++));
  };

  async function run(): Promise<void> {
    clearTimeout(timer);
    if (running) {
      askedAgain = true;
      return;
    }
    running = true;
    // A queue that cannot be read now is tried again like a lost connection.
    const outcomes = await send().catch(() => null);
    running = false;
    if (stopped) {
      return;
    }
    if (askedAgain) {
      askedAgain = false;
      return run();
    }
    if (outcomes?.some((o) => o.status === "sent")) {
      attempt = 0;
    }
    if (!outcomes || outcomes.some((o) => o.status === "waiting")) {
      schedule();
    }
  }

  return {
    now() {
      attempt = 0;
      void run();
    },
    /** A report was just queued: its form is trying it, so look again a little later. */
    soon() {
      attempt = 0;
      schedule();
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
