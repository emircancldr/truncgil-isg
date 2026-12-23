/** expo-sqlite over Node's own SQLite, so that the queue's statements really run in tests. */
type Value = string | number | null;
type Statement = {
  run: (...values: Value[]) => unknown;
  get: (...values: Value[]) => unknown;
  all: (...values: Value[]) => unknown[];
};
type Database = { exec: (sql: string) => void; prepare: (sql: string) => Statement };

const { DatabaseSync } = jest.requireActual<{ DatabaseSync: new (path: string) => Database }>(
  "node:sqlite",
);

export async function openDatabaseAsync() {
  const db = new DatabaseSync(":memory:");
  return {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, values: Value[]) => db.prepare(sql).run(...values),
    getFirstAsync: async (sql: string, values: Value[]) => db.prepare(sql).get(...values) ?? null,
    getAllAsync: async (sql: string, values: Value[]) => db.prepare(sql).all(...values),
  };
}
