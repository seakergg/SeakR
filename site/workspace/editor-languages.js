const importWithMirrors = async (primary, fallback) => {
  try { return await import(primary); }
  catch (firstError) {
    try { return await import(fallback); }
    catch (secondError) { throw new Error("A nyelvi modul egyik CDN-tükörről sem tölthető be: " + (secondError?.message || firstError?.message || "ismeretlen hiba")); }
  }
};
const pkg = (name, version) => () => importWithMirrors(
  "https://esm.sh/" + name + "@" + version,
  "https://cdn.jsdelivr.net/npm/" + name + "@" + version + "/+esm"
);
const sources = {
  javascript: pkg("@codemirror/lang-javascript","6.2.2"),
  python: pkg("@codemirror/lang-python","6.2.1"),
  cpp: pkg("@codemirror/lang-cpp","6.0.2"),
  java: pkg("@codemirror/lang-java","6.0.1"),
  rust: pkg("@codemirror/lang-rust","6.0.2"),
  go: pkg("@codemirror/lang-go","6.0.1"),
  php: pkg("@codemirror/lang-php","6.0.2"),
  sql: pkg("@codemirror/lang-sql","6.8.0"),
  html: pkg("@codemirror/lang-html","6.4.9"),
  css: pkg("@codemirror/lang-css","6.3.1"),
  json: pkg("@codemirror/lang-json","6.0.1"),
  markdown: pkg("@codemirror/lang-markdown","6.3.2"),
  xml: pkg("@codemirror/lang-xml","6.1.0"),
  yaml: pkg("@codemirror/lang-yaml","6.1.2")
};
export async function loadEditorLanguages() {
  const entries = await Promise.all(Object.entries(sources).map(async ([name, load]) => {
    try {
      const mod = await load();
      const factory = mod[name] || mod[name === "cpp" ? "cpp" : name];
      return [name, typeof factory === "function" ? factory : () => []];
    } catch (error) {
      console.warn("Workspace language pack unavailable:", name, error);
      return [name, () => []];
    }
  }));
  return Object.fromEntries(entries);
}
export function modeForExtension(ext) {
  const map = { js:"javascript",mjs:"javascript",cjs:"javascript",ts:"javascript",tsx:"javascript",jsx:"javascript",py:"python",pyw:"python",c:"cpp",h:"cpp",cc:"cpp",cpp:"cpp",cxx:"cpp",hpp:"cpp",cs:"cpp",java:"java",rs:"rust",go:"go",php:"php",sql:"sql",html:"html",htm:"html",css:"css",json:"json",md:"markdown",markdown:"markdown",xml:"xml",yaml:"yaml",yml:"yaml" };
  return map[String(ext||"").toLowerCase()] || "plain";
}
