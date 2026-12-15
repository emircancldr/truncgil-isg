/** Demo users the scenarios act as (backend/src/main/resources/db/demo/demo-data.sql). */
export const USERS = {
  employee: { login: "calisan01", name: "Ahmet Yılmaz" },
  specialist: { login: "isg1", name: "Selin Aydın" },
  manager: { login: "sorumlu.elk", name: "Hakan Yıldız" },
  technician: { login: "personel.elk1", name: "Okan Tekin" },
} as const;

export type Role = keyof typeof USERS;

export function demoPassword(): string {
  const password = process.env.DEMO_PASSWORD;
  if (!password) {
    throw new Error("Set DEMO_PASSWORD to the demo users' password to run the e2e tests.");
  }
  return password;
}

/** The saved session of a user, written once by auth.setup.ts. */
export const sessionFile = (role: Role) => `e2e/.auth/${role}.json`;
