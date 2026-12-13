import fs from 'node:fs';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
const files = ['site/index.html','site/seakk/index.html','site/connect/index.html','site/chat/index.html','site/social/index.html','site/modules/index.html','site/workspace/index.html','site/mods/index.html','site/communities/index.html','site/recipes/index.html','site/gaming/index.html','site/ai/index.html','site/pulse/index.html','site/jarvis/index.html','site/dashboard/index.html', 'site/nova/index.html'];
for (const file of files) {
  const html = fs.readFileSync(file, 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (let i = 0; i < scripts.length; i++) {
    const attrs = scripts[i][1], source = scripts[i][2];
    if (!source.trim()) continue;
    try {
      if (/\btype\s*=\s*["']importmap["']/i.test(attrs)) {
        JSON.parse(source);
        continue;
      }
      if (/\btype\s*=\s*["']module["']/i.test(attrs)) {
        const result = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: source, encoding: 'utf8' });
        if (result.status !== 0) throw new Error(result.stderr || 'Module syntax check failed');
      } else new vm.Script(source, { filename: file + '#' + (i + 1) });
    } catch (error) { console.error(file + '#' + (i + 1) + ': ' + error.message); process.exitCode = 1; }
  }
}

for (const file of ['site/mods/runtime.js','site/workspace/github-repos.js','site/dashboard/dashboard-enhancements.js','site/jarvis/scanner.js','site/workspace/scans.js','site/assets/theme-engine.js','site/nova/voice-native.js','scripts/build-nova-voice.mjs']) {
  const source = fs.readFileSync(file, 'utf8');
  const result = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: source, encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(file + ': ' + (result.stderr || 'Module syntax check failed'));
    process.exitCode = 1;
  }
}
try {
  new vm.Script(fs.readFileSync('site/mods/examples/hello.js', 'utf8'), { filename: 'site/mods/examples/hello.js' });
} catch (error) {
  console.error('site/mods/examples/hello.js: ' + error.message);
  process.exitCode = 1;
}

const runtimeSource = fs.readFileSync('site/workspace/runtime.js', 'utf8');
const runtimeCheck = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: runtimeSource, encoding: 'utf8' });
if (runtimeCheck.status !== 0) {
  console.error('site/workspace/runtime.js: ' + (runtimeCheck.stderr || 'Module syntax check failed'));
  process.exitCode = 1;
}
const workerMarker = 'const WORKER_SOURCE = String.raw`';
const workerStart = runtimeSource.indexOf(workerMarker);
const workerTail = workerStart >= 0 ? runtimeSource.slice(workerStart + workerMarker.length) : '';
const workerEndMatch = workerTail.match(/`;(?:\r?\n|$)/);
const workerEnd = workerEndMatch ? workerStart + workerMarker.length + workerEndMatch.index : -1;
const workerSource = workerEnd >= 0 ? runtimeSource.slice(workerStart + workerMarker.length, workerEnd) : '';
if (!workerSource) {
  console.error('site/workspace/runtime.js: worker source not found');
  process.exitCode = 1;
} else {
  try { new vm.Script(workerSource, { filename: 'site/workspace/runtime.js#worker' }); }
  catch (error) { console.error('site/workspace/runtime.js#worker: ' + error.message); process.exitCode = 1; }
}

for (const file of ['desktop/main.cjs','desktop/preload.cjs','desktop/runtime-manager.cjs','desktop/lsp-manager.cjs']) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(file + ': ' + (result.stderr || 'Syntax check failed'));
    process.exitCode = 1;
  }
}
const pythonCommand = process.platform === 'win32' ? 'py' : 'python3';
const pythonArgs = process.platform === 'win32' ? ['-3','-m','py_compile','desktop/scan-reconstructor.py'] : ['-m','py_compile','desktop/scan-reconstructor.py'];
const pythonCheck = spawnSync(pythonCommand, pythonArgs, { encoding: 'utf8' });
if (pythonCheck.status !== 0) {
  console.error('desktop/scan-reconstructor.py: ' + (pythonCheck.stderr || 'Python syntax check failed'));
  process.exitCode = 1;
}
if (!process.exitCode) console.log('All application and desktop JavaScript syntax OK');

// SeakR account settings expose the optional, external Revolut support link.
const seakrAccountSettings = fs.readFileSync('site/connect/index.html', 'utf8');
if (!seakrAccountSettings.includes('id="supportCard"') ||
    !seakrAccountSettings.includes('Buy us a coffee') ||
    !seakrAccountSettings.includes('https://revolut.me/papp_td_g1er') ||
    !seakrAccountSettings.includes('rel="noopener noreferrer"') ||
    !seakrAccountSettings.includes('a.button{display:inline-flex') ||
    !seakrAccountSettings.includes('a.button:focus-visible')) {
  console.error('SeakR account settings are missing the optional support link.');
  process.exitCode = 1;
}
