import type { PermissionView } from "@isg/api-client";

const LETTERS: Record<string, string> = { Ç: "C", Ğ: "G", İ: "I", Ö: "O", Ş: "S", Ü: "U" };

/** "Vardiya amiri" becomes VARDIYA_AMIRI, the form the API takes role codes in. */
export function codeFrom(name: string): string {
  return name
    .toLocaleUpperCase("tr")
    .replace(/[ÇĞİÖŞÜ]/g, (letter) => LETTERS[letter] ?? letter)
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^[_0-9]+|_+$/g, "")
    .slice(0, 50);
}

const GROUPS = ["report", "workorder", "analytics", "admin"] as const;
export type PermissionGroup = (typeof GROUPS)[number] | "other";

/** `audit.read` is the administrator's; a kind this version does not know goes last. */
function groupOf(code: string): PermissionGroup {
  const prefix = code.split(".")[0];
  if (prefix === "audit") return "admin";
  return GROUPS.find((group) => group === prefix) ?? "other";
}

/** The permissions by what they are about, in the order of the work; empty groups are left out. */
export function grouped(permissions: readonly PermissionView[]) {
  return [...GROUPS, "other" as const]
    .map((group) => ({
      group,
      permissions: permissions.filter(({ code = "" }) => groupOf(code) === group),
    }))
    .filter((entry) => entry.permissions.length > 0);
}
