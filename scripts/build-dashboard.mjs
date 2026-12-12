import { build } from "esbuild";
import { spawnSync } from "node:child_process";

await build({
  entryPoints: ["site/dashboard/dashboard-app.jsx"],
  outfile: "site/dashboard/dashboard-app.js",
  bundle: true,
  minify: true,
  sourcemap: false,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  jsx: "automatic",
  legalComments: "none",
  define: { "process.env.NODE_ENV": '"production"' }
});
const syntax = spawnSync(process.execPath, ["--check", "site/dashboard/dashboard-app.js"], { stdio: "inherit" });
if (syntax.status !== 0) process.exit(syntax.status || 1);
console.log("React Dashboard bundle built and syntax-checked.");
