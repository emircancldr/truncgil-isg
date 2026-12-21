import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useState } from "react";

import { describeProblem } from "./command";

type Call = () => Promise<unknown>;

/**
 * Runs the commands of one screen (start, hold, resolve, assign…) with shared error handling:
 * afterwards the record and its lists are read again, and on a conflict too, so the user sees
 * the current state. The message stays while the screen changes under it.
 */
export function useCommand(refresh: readonly QueryKey[]) {
  const queryClient = useQueryClient();
  const [problem, setProblem] = useState<string | null>(null);
  const reload = () =>
    Promise.all(refresh.map((queryKey) => queryClient.invalidateQueries({ queryKey })));

  const mutation = useMutation({
    mutationFn: (call: Call) => call(),
    onMutate: () => setProblem(null),
    onSuccess: reload,
    onError: async (error) => {
      const described = describeProblem(error);
      setProblem(described.message);
      if (described.conflict) {
        await reload();
      }
    },
  });

  return {
    /** True when the command went through. */
    run: (call: Call) =>
      mutation.mutateAsync(call).then(
        () => true,
        () => false,
      ),
    pending: mutation.isPending,
    problem,
  };
}
