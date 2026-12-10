const PYODIDE_VERSION = '314.0.8';

export const RUNTIME_CATALOG = Object.freeze({
  javascript: { id: 'javascript', label: 'JavaScript', extension: '.js', mode: 'worker', ready: true },
  python: { id: 'python', label: 'Python', extension: '.py', mode: 'pyodide', ready: true, version: PYODIDE_VERSION }
});

const WORKER_SOURCE = String.raw`
const send = (type, value = '') => postMessage({ type, value: String(value).slice(0, 12000) });
let pyodidePromise = null;

function lockNetwork() {
  const blocked = () => Promise.reject(new Error('Hálózati hozzáférés letiltva a Workspace futtatókörnyezetében.'));
  self.fetch = blocked;
  self.XMLHttpRequest = class { constructor(){ throw new Error('Hálózati hozzáférés letiltva.'); } };
  self.WebSocket = class { constructor(){ throw new Error('Hálózati hozzáférés letiltva.'); } };
  self.EventSource = class { constructor(){ throw new Error('Hálózati hozzáférés letiltva.'); } };
  self.importScripts = () => { throw new Error('Külső szkriptek betöltése letiltva.'); };
  self.open = () => { throw new Error('Külső ablak megnyitása letiltva.'); };
}

async function getPython() {
  if (!pyodidePromise) {
    send('status', 'Python futtatókörnyezet letöltése és indítása…');
    pyodidePromise = (async () => {
      const { loadPyodide } = await import('https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs');
      const py = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/' });
      py.setStdout({ batched: value => send('stdout', value) });
      py.setStderr({ batched: value => send('stderr', value) });
      return py;
    })();
  }
  return pyodidePromise;
}

self.onmessage = async event => {
  const { language, code, files = [], entry = 'main.py', packages = [] } = event.data || {};
  try {
    send('status', 'Futtatás előkészítése…');
    if (language === 'python') {
      const py = await getPython();
      const allowedPackages = new Set(['numpy','pandas','matplotlib','scipy','sympy','scikit-learn','networkx','pillow','regex','pyyaml']);
      const packageNames = [...new Set((Array.isArray(packages) ? packages : []).map(value => String(value).trim().toLowerCase()).filter(Boolean))];
      if (packageNames.some(name => !allowedPackages.has(name))) throw new Error('Nem támogatott Python-csomag. Engedélyezett: numpy, pandas, matplotlib, scipy, sympy, scikit-learn, networkx, pillow, regex, pyyaml.');
      if (packageNames.length) {
        send('status', 'Python-csomagok letöltése: ' + packageNames.join(', '));
        await py.loadPackage(packageNames);
      }
      await py.runPythonAsync('import builtins\n_original_import = builtins.__import__\n_blocked_imports = {"js", "pyodide", "socket", "ssl", "urllib.request", "urllib.error", "http.client", "http.server", "socketserver", "ftplib", "smtplib", "imaplib", "poplib", "telnetlib", "xmlrpc"}\ndef _seakr_safe_import(name, globals=None, locals=None, fromlist=(), level=0):\n    if any(name == blocked or name.startswith(blocked + ".") for blocked in _blocked_imports): raise ImportError("Ez a modul nem érhető el a korlátozott Workspace-futtatóban: " + name)\n    return _original_import(name, globals, locals, fromlist, level)\nbuiltins.__import__ = _seakr_safe_import');
      lockNetwork();
      send('running', 'Python kód fut…');
      py.FS.mkdirTree('/workspace');
      for (const file of files) {
        const path = String(file.path || '');
        if (!/^[A-Za-z0-9_./-]{1,180}$/.test(path) || path.startsWith('/') || path.split('/').some(part => !part || part === '.' || part === '..')) continue;
        const fullPath = '/workspace/' + path;
        const parent = fullPath.slice(0, fullPath.lastIndexOf('/'));
        py.FS.mkdirTree(parent);
        py.FS.writeFile(fullPath, String(file.content || ''));
      }
      const safeEntry = String(entry || 'main.py');
      if (!/^[A-Za-z0-9_./-]{1,180}$/.test(safeEntry) || safeEntry.startsWith('/') || safeEntry.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Érvénytelen Python belépési fájl.');
      const entryPath = '/workspace/' + safeEntry;
      await py.runPythonAsync('import sys, runpy\nsys.path.insert(0, "/workspace")\nrunpy.run_path(' + JSON.stringify(entryPath) + ', run_name="__main__")');
    } else if (language === 'javascript') {
      if (/\bimport\s*(?:\(|[\w*{])/m.test(code)) throw new Error('A külső modulimportok nem támogatottak a korlátozott JavaScript-futtatóban.');
      lockNetwork();
      send('running', 'JavaScript kód fut…');
      const safeConsole = {
        log: (...args) => send('stdout', args.map(String).join(' ')),
        info: (...args) => send('stdout', args.map(String).join(' ')),
        warn: (...args) => send('stderr', args.map(String).join(' ')),
        error: (...args) => send('stderr', args.map(String).join(' '))
      };
      const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
      const execute = new AsyncFunction('console', 'print', '"use strict";\n' + code);
      const result = await execute(safeConsole, (...args) => send('stdout', args.map(String).join(' ')));
      if (result !== undefined) send('result', String(result));
    } else {
      throw new Error('Ehhez a nyelvhez még nincs telepített futtatómodul.');
    }
    send('done', 'A futtatás befejeződött.');
  } catch (error) {
    send('error', error && (error.stack || error.message) || String(error));
  }
};
`;

export class WorkspaceRuntime {
  constructor(onEvent = () => {}) {
    this.onEvent = onEvent;
    this.worker = null;
    this.url = null;
    this.loadTimer = null;
    this.runTimer = null;
    this.started = false;
  }

  emit(type, value) { this.onEvent({ type, value: String(value ?? '') }); }

  stop(message = 'A futtatás leállítva.') {
    clearTimeout(this.loadTimer);
    clearTimeout(this.runTimer);
    if (this.worker) this.worker.terminate();
    this.worker = null;
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
    this.started = false;
    if (message) this.emit('stopped', message);
  }

  run(language, code, options = {}) {
    this.stop('');
    if (!RUNTIME_CATALOG[language]?.ready) {
      this.emit('error', 'Ehhez a nyelvhez még nincs telepített futtatómodul.');
      return;
    }
    if (typeof code !== 'string' || !code.trim()) {
      this.emit('error', 'A kódfájl üres.');
      return;
    }
    if (code.length > 100000) {
      this.emit('error', 'A futtatható kód legfeljebb 100 000 karakter lehet.');
      return;
    }
    this.url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
    try { this.worker = new Worker(this.url); } catch (error) { this.emit('error', error.message || 'A böngésző nem engedélyezte a futtató indítását.'); this.worker = null; if (this.url) URL.revokeObjectURL(this.url); this.url = null; return; }
    this.started = true;
    this.worker.onmessage = event => {
      const { type, value } = event.data || {};
      if (type === 'running') {
        clearTimeout(this.loadTimer);
        this.runTimer = setTimeout(() => this.stop('Időkorlát: a futtatás 20 másodperc után leállt.'), 20000);
      }
      if (type === 'done' || type === 'error') {
        clearTimeout(this.loadTimer);
        clearTimeout(this.runTimer);
        this.started = false;
      }
      this.emit(type || 'stdout', value || '');
      if (type === 'done' || type === 'error') {
        if (this.worker) this.worker.terminate();
        this.worker = null;
        if (this.url) URL.revokeObjectURL(this.url);
        this.url = null;
      }
    };
    this.worker.onerror = error => {
      this.emit('error', error.message || 'A futtatómodul hibába ütközött.');
      this.stop('');
    };
    this.loadTimer = setTimeout(() => this.stop('A futtatókörnyezet betöltése túllépte a 120 másodperces időkorlátot.'), 120000);
    const files = Array.isArray(options.files) ? options.files : [];
    const total = files.reduce((sum, file) => sum + String(file.content || '').length, 0);
    if (total > 500000) { this.stop(''); this.emit('error', 'A projektfájlok együttes mérete legfeljebb 500 000 karakter lehet.'); return; }
    const packages = Array.isArray(options.packages) ? options.packages : [];
    this.worker.postMessage({ language, code, files, entry: options.entry || 'main.py', packages });
  }
}
