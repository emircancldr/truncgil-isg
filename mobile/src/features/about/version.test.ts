// The app has no Node types; the test runs under Node all the same.
declare const __dirname: string;
const { readFileSync } = jest.requireActual<{
  readFileSync: (path: string, encoding: "utf8") => string;
}>("fs");
const { join } = jest.requireActual<{ join: (...parts: string[]) => string }>("path");

const root = join(__dirname, "../../../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const json = (path: string) => JSON.parse(read(path)) as Record<string, unknown>;

it("gives the app, the web panel and the server the same version", () => {
  const app = (json("mobile/app.json").expo as { version: string }).version;
  const backend = /^version = "(.+)"$/m.exec(read("backend/build.gradle.kts"))?.[1];
  expect({
    "mobile/package.json": json("mobile/package.json").version,
    "web/package.json": json("web/package.json").version,
    "backend/build.gradle.kts": backend,
  }).toEqual({
    "mobile/package.json": app,
    "web/package.json": app,
    "backend/build.gradle.kts": app,
  });
});
