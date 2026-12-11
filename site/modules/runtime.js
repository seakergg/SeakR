/* Shared runtime helpers for the SeakR module manifest. */
(() => {
  'use strict';
  const scriptUrl = document.currentScript?.src || new URL('modules/runtime.js', location.href).href;
  const siteRoot = new URL('../', scriptUrl);
  const manifest = Array.isArray(window.SEAKR_MODULES) ? window.SEAKR_MODULES : [];
  const byId = new Map(manifest.map(module => [module.id, module]));
  const surfaceFlags = {
    switcher: 'showInSwitcher',
    dashboard: 'showInDashboard',
    jarvis: 'showInJarvis',
    directory: 'showInDirectory',
    desktop: 'showInDesktop'
  };
  function list(surface) {
    const flag = surfaceFlags[surface];
    return manifest.filter(module => module && module.status !== 'disabled' && (!flag || module[flag] !== false));
  }
  function get(id) { return byId.get(String(id || '')) || null; }
  function normalize(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('hu').trim();
  }
  function search(query, surface) {
    const needle = normalize(query);
    const source = list(surface);
    if (!needle) return source;
    return source.filter(module => normalize([
      module.id, module.name, module.category, module.description,
      ...(Array.isArray(module.keywords) ? module.keywords : [])
    ].join(' ')).includes(needle));
  }
  function resolve(value) {
    const module = typeof value === 'string' ? get(value) : value;
    if (!module) return null;
    return new URL(module.route || (module.path + (module.hash || '')), siteRoot);
  }
  function href(value) {
    const target = resolve(value);
    return target ? target.href : '';
  }
  function iconHref(value) {
    const module = typeof value === 'string' ? get(value) : value;
    return module ? new URL('assets/icons.svg#' + module.iconId, siteRoot).href : '';
  }
  function current() {
    const here = new URL(location.href);
    const exact = manifest.find(module => {
      const target = resolve(module);
      return target && target.pathname === here.pathname && target.hash === here.hash;
    });
    if (exact) return exact;
    return manifest.find(module => {
      const target = resolve(module);
      return target && !target.hash && target.pathname === here.pathname;
    }) || null;
  }
  function validate() {
    const issues = [], ids = new Set(), routes = new Set();
    for (const module of manifest) {
      if (!module || !module.id || !module.name || !module.path || !module.iconId) {
        issues.push('Hiányos modulbejegyzés: ' + String(module?.id || '(ismeretlen)'));
        continue;
      }
      if (ids.has(module.id)) issues.push('Duplikált modulazonosító: ' + module.id);
      ids.add(module.id);
      const route = module.path + (module.hash || '');
      if (routes.has(route)) issues.push('Duplikált modulútvonal: ' + route);
      routes.add(route);
      if (!/^[a-z0-9][a-z0-9-]*$/i.test(module.id)) issues.push('Érvénytelen modulazonosító: ' + module.id);
      if (!/^[a-z0-9_./-]+$/i.test(module.path) || module.path.startsWith('/') || module.path.split('/').includes('..')) {
        issues.push('Nem biztonságos modulútvonal: ' + module.id);
      }
      if (!['live', 'foundation', 'disabled'].includes(module.status)) issues.push('Érvénytelen modulállapot: ' + module.id);
    }
    return { valid: issues.length === 0, count: manifest.length, issues };
  }
  window.SeakRModules = Object.freeze({ list, get, search, resolve, href, iconHref, current, validate, siteRoot: siteRoot.href });
  const appearanceScript = document.createElement('script');
  appearanceScript.src = new URL('assets/theme-engine.js', siteRoot).href;
  appearanceScript.defer = false;
  document.head.appendChild(appearanceScript);
})();
