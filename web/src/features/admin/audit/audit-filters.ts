import type { AuditLogView, SearchAuditLogsParams } from "@isg/api-client";

/** What the server writes to the log, by the kind of record it is about. */
export const ACTIONS = {
  USER: [
    "USER_CREATED",
    "USER_UPDATED",
    "USER_DEACTIVATED",
    "USER_ACTIVATED",
    "USER_PASSWORD_RESET",
    "USER_ROLES_CHANGED",
    "USER_MEMBERSHIP_CHANGED",
    "USER_MEMBERSHIP_REMOVED",
    "USERS_BULK_ASSIGNED",
    "PERSONAL_DATA_VIEWED",
  ],
  IMPORT_JOB: ["USERS_IMPORTED"],
  ROLE: ["ROLE_CREATED", "ROLE_UPDATED"],
  SYSTEM_SETTING: ["SETTING_CHANGED"],
  SLA_POLICY: ["SLA_POLICY_CHANGED"],
  REPORT: ["ACCESS_DENIED"],
  WORK_ORDER: ["ACCESS_DENIED"],
} as const;
export type EntityType = keyof typeof ACTIONS;
export const ENTITY_TYPES = Object.keys(ACTIONS) as EntityType[];
export const ALL_ACTIONS = [...new Set(Object.values(ACTIONS).flat())];

/** The filters live in the URL, so a refresh or a shared link shows the same entries. */
export type AuditFilters = {
  action?: string;
  entityType?: EntityType;
  entityId?: string;
  actorId?: string;
  /** Calendar days as the date fields give them, both inclusive. */
  from?: string;
  to?: string;
};

const NAMES = {
  action: "islem",
  entityType: "tur",
  entityId: "kayit",
  actorId: "kisi",
  from: "baslangic",
  to: "bitis",
} as const;
const KEYS = Object.keys(NAMES) as (keyof AuditFilters)[];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isDay = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const VALID: Record<keyof AuditFilters, (value: string) => boolean> = {
  action: (value) => (ALL_ACTIONS as string[]).includes(value),
  entityType: (value) => (ENTITY_TYPES as string[]).includes(value),
  entityId: (value) => /^[\w.-]{1,64}$/.test(value),
  actorId: (value) => UUID.test(value),
  from: isDay,
  to: isDay,
};

/** Values the API would refuse are left out. A record id means nothing without its type. */
export function readFilters(params: URLSearchParams): AuditFilters {
  const filters: AuditFilters = {};
  for (const key of KEYS) {
    const value = params.get(NAMES[key]);
    if (value && VALID[key](value)) Object.assign(filters, { [key]: value });
  }
  if (!filters.entityType) delete filters.entityId;
  return filters;
}

export function writeFilters(filters: AuditFilters): string {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = filters[key];
    if (value) params.set(NAMES[key], value);
  }
  return params.toString();
}

/** Midnight where the user is; the API's end is exclusive, so the last day runs to the next. */
function midnight(day: string, addDays = 0): string {
  const date = new Date(`${day}T00:00`);
  date.setDate(date.getDate() + addDays);
  return date.toISOString();
}

export function toSearchParams({ from, to, ...filters }: AuditFilters): SearchAuditLogsParams {
  return { ...filters, from: from && midnight(from), to: to && midnight(to, 1) };
}

/** The filter that shows the whole history of the record an entry is about. */
export function historyOf({ entityType, entityId }: AuditLogView): AuditFilters | null {
  const type = ENTITY_TYPES.find((known) => known === entityType);
  return type && entityId ? { entityType: type, entityId } : null;
}
