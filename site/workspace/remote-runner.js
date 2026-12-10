const extensionMap = [
  [/^C \(/i, "c"], [/^C\+\+ \(/i, "cpp"], [/^C# \(/i, "cs"], [/^Java \(/i, "java"],
  [/^JavaScript \(/i, "js"], [/^TypeScript \(/i, "ts"], [/^Python \(/i, "py"], [/^Go \(/i, "go"],
  [/^Rust \(/i, "rs"], [/^PHP \(/i, "php"], [/^SQL \(/i, "sql"], [/^Dart \(/i, "dart"],
  [/^Kotlin \(/i, "kt"], [/^Swift \(/i, "swift"], [/^Ruby \(/i, "rb"], [/^Bash \(/i, "sh"],
  [/^R \(/i, "r"], [/^Lua \(/i, "lua"], [/^Perl \(/i, "pl"], [/^Pascal \(/i, "pas"], [/^Basic \(/i, "bas"], [/^Common Lisp/i, "lisp"],
  [/^Haskell \(/i, "hs"], [/^Scala \(/i, "scala"], [/^Fortran \(/i, "f90"], [/^Assembly \(/i, "asm"],
  [/^Clojure \(/i, "clj"], [/^Elixir \(/i, "ex"], [/^Erlang \(/i, "erl"], [/^F# \(/i, "fs"], [/^Objective-C/i, "m"], [/^JavaFX/i, "java"],
  [/^OCaml \(/i, "ml"], [/^Octave \(/i, "m"], [/^Prolog \(/i, "pl"], [/^Visual Basic/i, "vb"],
  [/^COBOL/i, "cob"], [/^Groovy/i, "groovy"], [/^D \(/i, "d"]
];
export function languageExtension(name) {
  for (const [pattern, extension] of extensionMap) if (pattern.test(name)) return extension;
  return "txt";
}
export function languageMode(name) {
  const n = String(name).toLowerCase();
  if (n.startsWith("c++")) return "cpp";
  if (n.startsWith("c#")) return "cpp";
  if (n.startsWith("c (")) return "cpp";
  if (n.startsWith("javascript")) return "javascript";
  if (n.startsWith("typescript")) return "javascript";
  if (n.startsWith("python")) return "python";
  if (n.startsWith("java") || n.startsWith("kotlin")) return "java";
  if (n.startsWith("go")) return "go";
  if (n.startsWith("rust")) return "rust";
  if (n.startsWith("php")) return "php";
  if (n.startsWith("sql")) return "sql";
  if (n.startsWith("html")) return "html";
  if (n.startsWith("css")) return "css";
  if (n.startsWith("json")) return "json";
  if (n.startsWith("bash")) return "shell";
  if (n.startsWith("dart")) return "javascript";
  if (n.startsWith("swift") || n.startsWith("objective-c")) return "cpp";
  return "plain";
}
export async function loadRemoteLanguages(db) {
  const { data, error } = await db.functions.invoke("seakr-code-runner", { body: { action: "languages" } });
  if (error) throw new Error(error.message || "A nyelvlista nem érhető el.");
  if (!Array.isArray(data?.languages)) throw new Error(data?.error || "Érvénytelen nyelvlista.");
  return data;
}
export async function runRemoteCode(db, languageId, code, stdin = "") {
  const { data, error } = await db.functions.invoke("seakr-code-runner", {
    body: { action: "run", language_id: Number(languageId), code: String(code), stdin: String(stdin || "") }
  });
  if (error) throw new Error(error.message || "A mirror futtatás nem sikerült.");
  if (data?.error) throw new Error(data.error + (Array.isArray(data.details) ? "\n" + data.details.join("\n") : ""));
  return data;
}
