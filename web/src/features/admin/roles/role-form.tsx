"use client";

import {
  createRole,
  getListRolesQueryKey,
  updateRole,
  type PermissionView,
  type RoleView,
} from "@isg/api-client";
import { useTranslations } from "next-intl";

import { ifMatch } from "@/features/isg/command-error";

import { NameField, TextField } from "../organization/record-fields";
import { RecordForm } from "../organization/record-form";
import { useFields } from "../organization/use-fields";
import { PermissionPicker } from "./permission-picker";
import { codeFrom } from "./role-terms";

const REFRESH = [getListRolesQueryKey()];
const split = (codes: string) => codes.split(" ").filter(Boolean);

/** Creates a role, or changes the name and permissions of a custom one. */
export function RoleForm({
  permissions,
  role,
  like,
  onClose,
}: {
  permissions: readonly PermissionView[];
  /** The role to edit; without one a new role is created. */
  role?: RoleView;
  /** The permissions a new role starts with. */
  like?: readonly string[];
  onClose: () => void;
}) {
  const t = useTranslations("admin.roles");
  const { values, set, wrong, check } = useFields(
    {
      name: role?.name ?? "",
      roleCode: role?.code ?? "",
      // One text, so that a conflict replaces it together with the name.
      permissions: (role?.permissions ?? like ?? []).join(" "),
    },
    role?.version,
  );
  const picked = split(values.permissions);

  const rename = (name: string) => {
    // The code follows the name until someone writes their own.
    if (!role && values.roleCode === codeFrom(values.name)) set("roleCode", codeFrom(name));
    set("name", name);
  };

  return (
    <RecordForm
      title={t(role ? "edit" : "new")}
      description={
        role ? (
          <span className="font-mono text-xs font-semibold">{role.code}</span>
        ) : (
          t("description")
        )
      }
      refresh={REFRESH}
      check={check}
      isNew={!role}
      save={() => {
        const content = { name: values.name.trim(), permissions: picked };
        return role
          ? updateRole(role.id ?? "", content, { headers: ifMatch(role.version) })
          : createRole({ code: values.roleCode, ...content });
      }}
      onClose={onClose}
    >
      <NameField value={values.name} max={100} wrong={wrong("name")} onChange={rename} />
      {role ? null : (
        <TextField
          id="role-code"
          label={t("code")}
          hint={t("codeHint")}
          error={t("codeInvalid")}
          max={50}
          value={values.roleCode}
          wrong={wrong("roleCode")}
          onChange={(code) => set("roleCode", code.toUpperCase())}
        />
      )}
      <PermissionPicker
        permissions={permissions}
        value={picked}
        error={wrong("permissions") ? t("permissionsInvalid") : null}
        onChange={(codes) => set("permissions", codes.join(" "))}
      />
      {role ? <p className="text-xs text-muted-foreground">{t("delay")}</p> : null}
    </RecordForm>
  );
}
