"use client";

import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useState } from "react";

import { describeError, type CommandError } from "./command-error";

type Options<TInput, TResult> = {
  /** Sends the command; read the record's version from the screen's current data. */
  send: (input: TInput) => Promise<TResult>;
  /**
   * Queries showing the record and its lists. They are refetched after the command, and on a
   * conflict too, so the user sees what changed before trying again.
   */
  refresh: readonly QueryKey[];
  onDone?: (result: TResult) => void;
};

/**
 * One state-changing call from an OHS screen (review, reject, link, convert, verify, reopen,
 * cancel) with the shared error handling: a 409 reloads the record, every error becomes a
 * message key, and the error clears when the user tries again.
 */
export function useCommand<TInput, TResult>({ send, refresh, onDone }: Options<TInput, TResult>) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<CommandError | null>(null);

  const reload = () =>
    Promise.all(refresh.map((queryKey) => queryClient.invalidateQueries({ queryKey })));

  const mutation = useMutation({
    mutationFn: send,
    onMutate: () => setError(null),
    onSuccess: async (result) => {
      await reload();
      onDone?.(result);
    },
    onError: async (failure) => {
      const described = describeError(failure);
      setError(described);
      if (described.kind === "conflict") {
        await reload();
      }
    },
  });

  return {
    /** Resolves to the result, or to undefined when the command failed (see `error`). */
    run: (input: TInput) => mutation.mutateAsync(input).catch(() => undefined),
    pending: mutation.isPending,
    error,
    clearError: () => setError(null),
  };
}
