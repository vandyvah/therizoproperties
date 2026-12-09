// MapLibre loads its web worker from a file next to its own module, which a
// bundled chunk doesn't have. Copy the worker into public/ so the map can
// point at it with setWorkerUrl (see src/components/listing/map-view.tsx).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const pkg = require.resolve("maplibre-gl/package.json");
mkdirSync("public/vendor", { recursive: true });
copyFileSync(join(dirname(pkg), "dist", "maplibre-gl-worker.mjs"), "public/vendor/maplibre-gl-worker.mjs");
console.log("Copied maplibre-gl-worker.mjs to public/vendor/");
