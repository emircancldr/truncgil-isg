"use client";

import type { PermissionView, RoleView } from "@isg/api-client";
import { useTranslations } from "next-intl";

import { GlassButton } from "@/components/liquid-glass";
import { GlassDialogDescription, GlassDialogTitle } from "@/components/liquid-glass/glass-dialog";

import { PermissionPicker } from "./permission-picker";

/** What a built-in role may do. It cannot be changed, but a new role can start from it. */
export function SystemRole({
  role,
  permissions,
  onCopy,
  onClose,
}: {
  role: RoleView;
  permissions: readonly PermissionView[];
  onCopy: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("admin.roles");
  return (
    <div className="flex min-h-0 flex-col gap-4">
      <GlassDialogTitle>{role.name}</GlassDialogTitle>
      <GlassDialogDescription>{t("readOnly")}</GlassDialogDescription>
      <div className="-mx-1 min-h-0 overflow-y-auto px-1">
        <PermissionPicker permissions={permissions} value={role.permissions ?? []} />
      </div>
      <div className="flex flex-col gap-2.5">
        <GlassButton type="button" size="md" onClick={onCopy}>
          {t("copy")}
        </GlassButton>
        <GlassButton
          type="button"
          size="md"
          material="tinted"
          className="bg-primary text-primary-foreground"
          onClick={onClose}
        >
          {t("close")}
        </GlassButton>
      </div>
    </div>
  );
}
