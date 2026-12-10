const sources = {
  javascript: () => import("https://esm.sh/@codemirror/lang-javascript@6.2.2"),
  python: () => import("https://esm.sh/@codemirror/lang-python@6.2.1"),
  cpp: () => import("https://esm.sh/@codemirror/lang-cpp@6.0.2"),
  java: () => import("https://esm.sh/@codemirror/lang-java@6.0.1"),
  rust: () => import("https://esm.sh/@codemirror/lang-rust@6.0.2"),
  go: () => import("https://esm.sh/@codemirror/lang-go@6.0.1"),
  php: () => import("https://esm.sh/@codemirror/lang-php@6.0.2"),
  sql: () => import("https://esm.sh/@codemirror/lang-sql@6.8.0"),
  html: () => import("https://esm.sh/@codemirror/lang-html@6.4.9"),
  css: () => import("https://esm.sh/@codemirror/lang-css@6.3.1"),
  json: () => import("https://esm.sh/@codemirror/lang-json@6.0.1"),
  markdown: () => import("https://esm.sh/@codemirror/lang-markdown@6.3.2"),
  xml: () => import("https://esm.sh/@codemirror/lang-xml@6.1.0"),
  yaml: () => import("https://esm.sh/@codemirror/lang-yaml@6.1.2")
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
