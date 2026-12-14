import { ApiError } from "@isg/api-client";

/**
 * What went wrong with a triage or verification command, in terms the screen can act on.
 * `conflict` means the record changed under the user: the screen reloads it and asks them to
 * look again before repeating the command (optimistic locking, implementation plan 9.5).
 */
export type CommandErrorKind =
  "conflict" | "rule" | "validation" | "denied" | "network" | "unknown";

export type CommandError = {
  kind: CommandErrorKind;
  /** Key under `isg.errors` in messages/tr.json. */
  key: string;
  /** Field errors of a 400 answer, by field name. */
  fields?: Record<string, string>;
};

/** Business rules the API refuses with 422 and the screens explain in their own words. */
const RULES = new Set([
  "INTERIM_MEASURE_REQUIRED",
  "INVALID_UNIT",
  "INVALID_CATEGORY",
  "NO_SLA_POLICY",
  "REASON_REQUIRED",
  "WORK_ORDER_NOT_OPEN",
  "EVIDENCE_REQUIRED",
  "NOTE_REQUIRED",
  "SAME_ASSIGNEE",
  "INVALID_ASSIGNEE",
  "RESOLUTION_NOTE_REQUIRED",
  "INVALID_ATTACHMENT",
  "EMPLOYEE_NO_ALREADY_USED",
  "EMAIL_ALREADY_USED",
  "CANNOT_CHANGE_OWN_ACCESS",
  "UNKNOWN_ROLE",
  "UNKNOWN_USER",
  "TOO_MANY_USERS",
  "UNREADABLE_FILE",
  "EMPTY_FILE",
  "MISSING_COLUMNS",
  "TOO_MANY_ROWS",
  "PASSWORD_TOO_SHORT",
  "PASSWORD_TOO_LONG",
  "CODE_ALREADY_USED",
  "UNIT_HAS_ACTIVE_CHILDREN",
  "PARENT_INACTIVE",
  "INVALID_LOCATION",
  "INVALID_GEOMETRY",
  "INVALID_PARENT",
  "LOCATION_IN_USE",
  "RESOLUTION_BEFORE_RESPONSE",
  "UNKNOWN_PERMISSION",
  "SYSTEM_ROLE_READ_ONLY",
  "INVALID_LOGO",
  "INVALID_SETTING_VALUE",
]);

const CONFLICTS: Record<string, string> = {
  VERSION_CONFLICT: "conflict",
  INVALID_TRANSITION: "transition",
  REPORT_ALREADY_LINKED: "alreadyLinked",
};

export function describeError(error: unknown): CommandError {
  if (!(error instanceof ApiError)) {
    return { kind: "network", key: "network" };
  }
  const code = error.code ?? "";
  // A value someone else already uses is a 409 too, but reloading the record would not help.
  if (error.status === 409 && RULES.has(code)) {
    return { kind: "rule", key: `rules.${code}` };
  }
  switch (error.status) {
    case 409:
    case 412:
    case 428:
      return { kind: "conflict", key: CONFLICTS[code] ?? "conflict" };
    case 422:
      return { kind: "rule", key: RULES.has(code) ? `rules.${code}` : "rule" };
    case 400:
      return { kind: "validation", key: "validation", fields: error.problem.errors };
    case 403:
    case 404:
      return { kind: "denied", key: error.status === 403 ? "forbidden" : "notFound" };
    default:
      return { kind: "unknown", key: "unknown" };
  }
}

/** The `If-Match` header for a record the API returned with this version. */
export function ifMatch(version: number | undefined): HeadersInit {
  if (version === undefined) {
    throw new Error("The record has no version to send in If-Match.");
  }
  return { "If-Match": `"${version}"` };
}
