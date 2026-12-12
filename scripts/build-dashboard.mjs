import { build } from "esbuild";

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
console.log("React Dashboard bundle built.");
