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
const legacySources = {
  c:'clike',cpp:'clike',csharp:'clike',java:'clike',kotlin:'clike',scala:'clike',
  ruby:'ruby',perl:'perl',r:'r',lua:'lua',haskell:'haskell',erlang:'erlang',
  elixir:'mllike',julia:'julia',powershell:'powershell',bash:'shell',swift:'swift',dart:'dart'
};
const legacyModeNames = {c:'c',cpp:'cpp',csharp:'csharp',java:'java',kotlin:'kotlin',scala:'scala',ruby:'ruby',perl:'perl',r:'r',lua:'lua',haskell:'haskell',erlang:'erlang',elixir:'mllike',julia:'julia',powershell:'powershell',bash:'shell',swift:'swift',dart:'dart'};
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
  const legacy = await Promise.all(Object.entries(legacySources).map(async ([name, moduleName]) => {
    try {
      const [language, mod] = await Promise.all([
        importWithMirrors('https://esm.sh/@codemirror/language@6.11.3','https://cdn.jsdelivr.net/npm/@codemirror/language@6.11.3/+esm'),
        importWithMirrors('https://esm.sh/@codemirror/legacy-modes@6.5.1/mode/'+moduleName,'https://cdn.jsdelivr.net/npm/@codemirror/legacy-modes@6.5.1/mode/'+moduleName+'.js')
      ]);
      const factory = mod[legacyModeNames[name]];
      return [name, typeof factory === 'function' ? () => language.StreamLanguage.define(factory) : () => []];
    } catch (error) {
      console.warn('Workspace legacy language pack unavailable:', name, error);
      return [name, () => []];
    }
  }));
  return Object.fromEntries([...entries, ...legacy]);
}
export function modeForExtension(ext) {
  const map = { js:"javascript",mjs:"javascript",cjs:"javascript",ts:"javascript",tsx:"javascript",jsx:"javascript",py:"python",pyw:"python",c:"cpp",h:"cpp",m:"cpp",fs:"plain",vb:"plain",cc:"cpp",cpp:"cpp",cxx:"cpp",hpp:"cpp",cs:"csharp",java:"java",kt:"kotlin",kts:"kotlin",rs:"rust",go:"go",php:"php",sql:"sql",html:"html",htm:"html",css:"css",json:"json",md:"markdown",markdown:"markdown",xml:"xml",yaml:"yaml",yml:"yaml",rb:"ruby",swift:"swift",dart:"dart",lua:"lua",pl:"perl",r:"r",hs:"haskell",ex:"elixir",exs:"elixir",erl:"erlang",scala:"scala",jl:"julia",zig:"cpp",ps1:"powershell",sh:"bash",groovy:"java",clj:"plain",ml:"plain",nim:"cpp",cr:"ruby",hx:"java",rkt:"plain",tcl:"plain",awk:"shell",pro:"plain",lisp:"plain",forth:"plain",pas:"plain",cob:"plain",wasm:"plain",cu:"cpp",vhd:"plain",sv:"plain",f90:"plain",adb:"plain",scm:"plain",sol:"cpp",vy:"python",gd:"python",glsl:"cpp",cls:"java",abap:"plain",hack:"php",xslt:"xml",tex:"plain",wl:"plain",pde:"java",bf:"plain",asm:"plain",rq:"plain",graphql:"plain",cypher:"plain",sas:"plain",pls:"plain",ijs:"plain",apl:"plain",fish:"bash",zsh:"bash",nu:"plain",jsx:"javascript",tsx:"javascript",vue:"html",svelte:"html",astro:"html",mdx:"markdown",scss:"css",sass:"css",less:"css",styl:"css",pug:"html",hbs:"html",liquid:"html",j2:"html",dockerfile:"bash",mk:"bash",cmake:"plain",nix:"plain",tf:"plain",bicep:"plain",jsonnet:"json",cue:"plain",rego:"plain",bzl:"python",proto:"plain",thrift:"plain",fish:"bash",zsh:"bash",bat:"bash",nu:"bash",toml:"plain",ini:"plain",csv:"plain",diff:"plain",conf:"plain",htaccess:"plain",service:"plain",gitconfig:"plain",env:"plain",qml:"javascript",xaml:"xml",razor:"html",prisma:"plain",promql:"plain",influxql:"sql",webidl:"plain",graphqls:"plain",gradle:"java",carbon:"cpp",mojo:"python",odin:"cpp",v:"cpp",ld:"plain",alg:"plain",move:"plain",abap:"plain",ps:"plain",logo:"plain",io:"plain",a2w:"plain",sb:"plain",ws:"plain" };
  return map[String(ext||"").toLowerCase()] || "plain";
}
