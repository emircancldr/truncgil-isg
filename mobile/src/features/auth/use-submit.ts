import { useState } from "react";

import { errorMessage } from "./error-message";

/** Runs a form's request: one at a time, with the error to show if it fails. */
export function useSubmit() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(send: () => Promise<void>) {
    if (pending) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      await send();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  return { submit, pending, error, setError };
}
