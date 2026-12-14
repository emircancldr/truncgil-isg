import { useState } from "react";

const CODE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const ROLE_CODE = /^[A-Z][A-Z0-9_]*$/;

/** The API's own rules, by field name. An empty value means "not chosen". */
const RULES = {
  code: (value: string) => CODE.test(value.trim()),
  name: (value: string) => value.trim() !== "",
  roleCode: (value: string) => ROLE_CODE.test(value),
  permissions: (value: string) => value !== "",
  locationId: (value: string) => value !== "",
};
type Ruled = keyof typeof RULES;
const follows = (name: string, value: string) =>
  name in RULES ? RULES[name as Ruled](value) : true;

/**
 * The text and select values of a record form. When the record changes on the server, a new
 * `version` replaces them, so a conflict shows what the other person saved.
 */
export function useFields<N extends string>(initial: Record<N, string>, version?: number) {
  const [state, setState] = useState({ values: initial, version });
  const [checked, setChecked] = useState(false);
  if (state.version !== version) {
    setState({ values: initial, version });
  }
  const { values } = state;
  return {
    values,
    set: (name: N, value: string) =>
      setState((old) => ({ ...old, values: { ...old.values, [name]: value } })),
    /** Whether to mark the field; nothing is marked before the first try to save. */
    wrong: (name: N) => checked && !follows(name, values[name]),
    check: () => {
      setChecked(true);
      return Object.entries<string>(values).every(([name, value]) => follows(name, value));
    },
  };
}

export type Fields<N extends string> = ReturnType<typeof useFields<N>>;
