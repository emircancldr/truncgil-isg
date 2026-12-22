import { ApiError } from "@isg/api-client";

import { errorMessage } from "@/features/auth/error-message";
import { tr } from "@/messages/tr";

export type CommandProblem = {
  message: string;
  /**
   * The record changed under the user (optimistic locking, implementation plan 9.5): the screen
   * reloads it so they see what changed before trying again.
   */
  conflict: boolean;
};

/** What went wrong with a command on a work order, in the user's words. */
export function describeProblem(error: unknown): CommandProblem {
  const t = tr.tasks.errors;
  if (!(error instanceof ApiError)) {
    return { message: errorMessage(error), conflict: false };
  }
  const rule = error.code ? t.rules[error.code] : undefined;
  if (rule) {
    return { message: rule, conflict: false };
  }
  switch (error.status) {
    case 409:
    case 412:
    case 428:
      return {
        message:
          error.code === "INVALID_TRANSITION"
            ? t.transition
            : error.code === "REPORT_ALREADY_LINKED"
              ? t.alreadyLinked
              : t.conflict,
        conflict: true,
      };
    case 422:
      return { message: t.rule, conflict: false };
    case 400:
      return { message: t.validation, conflict: false };
    case 403:
      return { message: t.forbidden, conflict: false };
    case 404:
      return { message: t.notFound, conflict: false };
    default:
      return { message: errorMessage(error), conflict: false };
  }
}

/** The `If-Match` header for a record the API returned with this version. */
export function ifMatch(version: number | undefined): Record<string, string> {
  if (version === undefined) {
    throw new Error("The record has no version to send in If-Match.");
  }
  return { "If-Match": `"${version}"` };
}
