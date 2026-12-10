// MapLibre GL 6 runs its tile worker as an ES module that imports maplibre-gl-shared.mjs next
// to it. The bundler emits the worker but not its import, so both are served from
// public/maplibre (see location-map.tsx). Part of the `dev` and `build` scripts.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const dist = join(dirname(require.resolve("maplibre-gl/package.json")), "dist");
const target = new URL("../public/maplibre/", import.meta.url);
mkdirSync(target, { recursive: true });
for (const file of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) {
  copyFileSync(join(dist, file), new URL(file, target));
}
