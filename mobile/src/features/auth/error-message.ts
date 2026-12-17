import { ApiError } from "@isg/api-client";

import { tr } from "@/messages/tr";

import { NetworkError } from "./transport";

const KNOWN: Record<string, string> = tr.errors;

/** The sentence shown for a failed request; a lost connection is told apart from other problems. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return (error.code && KNOWN[error.code]) || tr.errors.generic;
  }
  return error instanceof NetworkError ? tr.errors.network : tr.errors.generic;
}
