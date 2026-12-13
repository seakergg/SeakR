import { build } from "esbuild";
import { spawnSync } from "node:child_process";

await build({
  entryPoints: ["scripts/native-oauth-entry.js"],
  outfile: "site/assets/native-oauth.js",
  bundle: true,
  minify: true,
  sourcemap: false,
  format: "esm",
  platform: "browser",
  target: ["es2020"],
  legalComments: "none"
});
const syntax = spawnSync(process.execPath, ["--check", "site/assets/native-oauth.js"], { stdio: "inherit" });
if (syntax.status !== 0) process.exit(syntax.status || 1);
console.log("Capacitor App and Browser OAuth bridge bundled and syntax-checked.");
