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
  if (!module.iconId || !new RegExp('<symbol\\s+id=["\\']' + String(module.iconId).replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&') + '["\\']').test(iconSource)) {
    errors.push(label + ': hiányzó SVG ikon (' + String(module.iconId || '') + ').');
  }
  for (const flag of ['showInSwitcher', 'showInDashboard', 'showInJarvis', 'showInDirectory', 'showInDesktop', 'fullscreen']) {
    if (module[flag] !== undefined && typeof module[flag] !== 'boolean') errors.push(label + ': a ' + flag + ' értékének logikai típusúnak kell lennie.');
  }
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
