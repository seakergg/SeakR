#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const siteRoot = path.join(root, 'site');
const registryPath = path.join(siteRoot, 'modules', 'registry.js');
const iconPath = path.join(siteRoot, 'assets', 'icons.svg');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(registryPath, 'utf8'), sandbox, { timeout: 1000 });
const modules = sandbox.window.SEAKR_MODULES;
if (!Array.isArray(modules) || modules.length === 0) throw new Error('A modulregiszter üres vagy hibás.');

const errors = [];
const ids = new Set();
const runtimeSandbox = {
  window: { SEAKR_MODULES: modules },
  document: {
    currentScript: { src: 'https://example.test/SeakR/modules/runtime.js' },
    createElement: () => ({}),
    head: { appendChild: () => {} }
  },
  location: { href: 'https://example.test/SeakR/dashboard/index.html' },
  URL,
  Map
};
vm.runInNewContext(fs.readFileSync(path.join(siteRoot, 'modules', 'runtime.js'), 'utf8'), runtimeSandbox, { timeout: 1000 });
const moduleRuntime = runtimeSandbox.window.SeakRModules;
if (!moduleRuntime || typeof moduleRuntime.href !== 'function' || typeof moduleRuntime.iconHref !== 'function' || typeof moduleRuntime.search !== 'function') {
  errors.push('A modul-runtime nem biztosít root-aware href/iconHref függvényeket.');
} else {
  const modelUrl = moduleRuntime.href('model3d');
  const iconUrl = moduleRuntime.iconHref('model3d');
  if (modelUrl !== 'https://example.test/SeakR/model3d/index.html') errors.push('A modulútvonal nem tartja meg a telepítési alapútvonalat: ' + modelUrl);
  if (iconUrl !== 'https://example.test/SeakR/assets/icons.svg#model3d') errors.push('Az ikonútvonal nem a közös asset gyökérből oldódik fel: ' + iconUrl);
  if (!moduleRuntime.search('háromdimenziós', 'directory').some(module => module.id === 'model3d')) errors.push('A modulkeresés nem találja meg az ékezetes kulcsszavakat.');
}

const routes = new Set();
const iconSource = fs.readFileSync(iconPath, 'utf8');
for (const module of modules) {
  if (!module || typeof module !== 'object') { errors.push('Érvénytelen modulrekord.'); continue; }
  const label = module.id || '(azonosító nélkül)';
  if (!module.id || !/^[a-z0-9][a-z0-9-]*$/i.test(module.id)) errors.push(label + ': érvénytelen vagy hiányzó id.');
  if (ids.has(module.id)) errors.push(label + ': duplikált id.');
  ids.add(module.id);
  if (!module.name || !module.category || !module.description) errors.push(label + ': hiányzó név, kategória vagy leírás.');
  if (!module.path || path.posix.isAbsolute(module.path) || module.path.split('/').includes('..')) errors.push(label + ': nem biztonságos útvonal.');
  else if (!fs.existsSync(path.join(siteRoot, ...module.path.split('/')))) errors.push(label + ': a célfájl nem létezik (' + module.path + ').');
  if (module.hash && !/^#[a-z0-9_-]+$/i.test(module.hash)) errors.push(label + ': érvénytelen hash útvonal.');
  const route = module.path + (module.hash || '');
  if (routes.has(route)) errors.push(label + ': duplikált modulútvonal (' + route + ').');
  routes.add(route);
  if (!['live', 'foundation', 'disabled'].includes(module.status)) errors.push(label + ': ismeretlen állapot.');
  if (!module.iconId || !(iconSource.includes('<symbol id="' + module.iconId + '"') || iconSource.includes("<symbol id='" + module.iconId + "'"))) {
    errors.push(label + ': hiányzó SVG ikon (' + String(module.iconId || '') + ').');
  }
  for (const flag of ['showInSwitcher', 'showInDashboard', 'showInJarvis', 'showInDirectory', 'showInDesktop', 'fullscreen']) {
    if (module[flag] !== undefined && typeof module[flag] !== 'boolean') errors.push(label + ': a ' + flag + ' értékének logikai típusúnak kell lennie.');
  }
}
const integrationChecks = [
  ['site/assets/module-transition.js', "registry.list()", 'A körmenü nem a közös regisztert használja.'],
  ['site/dashboard/index.html', "SeakRModules?.list('dashboard')", 'A Dashboard nem a közös modul-runtime-ot használja.'],
  ['site/dashboard/index.html', 'SeakRModules?.href(m)', 'A Dashboard nem a root-aware modulútvonalat használja.'],
  ['site/jarvis/index.html', "SeakRModules?.list('jarvis')", 'A Jarvis nem a közös modul-runtime-ot használja.'],
  ['site/jarvis/index.html', 'SeakRModules?.href(m)', 'A Jarvis nem a root-aware modulútvonalat használja.'],
  ['site/modules/index.html', "list('directory')", 'A modulkatalógus nem a közös regisztert használja.'],
  ['site/modules/index.html', "registry.search(search.value,'directory')", 'A modulkatalógus nem a közös keresőmotort használja.'],
  ['site/dashboard/index.html', "SeakRModules?.search(q,'dashboard')", 'A Dashboard nem a közös keresőmotort használja.'],
  ['site/modules/index.html', 'registry.href(module)', 'A modulkatalógus nem a root-aware modulútvonalat használja.'],
  ['site/modules/index.html', 'registry.iconHref(module)', 'A modulkatalógus nem a root-aware ikonútvonalat használja.'],
  ['site/model3d/index.html', 'module-transition.js', 'A 3D Studio nincs bekötve a közös navigációba.'],
  ['desktop/main.cjs', 'registrySandbox.window.SEAKR_MODULES', 'A desktop menü nem a közös modulregisztert használja.']
];
for (const [relative, expected, message] of integrationChecks) {
  const source = fs.readFileSync(path.join(root, relative), 'utf8');
  if (!source.includes(expected)) errors.push(message);
}
if (fs.readFileSync(path.join(root, 'site/assets/module-transition.js'), 'utf8').includes('const modules=[')) {
  errors.push('A körmenüben maradt egy külön, kézzel karbantartott moduljegyzék.');
}
if (fs.readFileSync(path.join(root, 'desktop/main.cjs'), 'utf8').includes('const modules = [')) {
  errors.push('A desktop menüben maradt egy külön, kézzel karbantartott moduljegyzék.');
}
for (const id of ['jarvis', 'model3d', 'programmer']) {
  const module = modules.find(item => item.id === id);
  if (!module) errors.push('Kötelező modul hiányzik: ' + id);
  else if (module.showInSwitcher !== true || module.showInDesktop === false) errors.push(id + ': nincs minden fő modulindítóban engedélyezve.');
}
if (errors.length) {
  console.error('Modulregiszter-ellenőrzés sikertelen:');
  for (const error of errors) console.error(' - ' + error);
  process.exit(1);
}
console.log('Modulregiszter rendben: ' + modules.length + ' modul, egyedi útvonalak és létező oldalak/ikonok.');
