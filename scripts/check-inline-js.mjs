import fs from 'node:fs';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
const files = ['site/index.html','site/seakk/index.html','site/connect/index.html','site/chat/index.html','site/social/index.html','site/modules/index.html','site/workspace/index.html','site/communities/index.html','site/recipes/index.html','site/gaming/index.html','site/ai/index.html','site/pulse/index.html','site/jarvis/index.html'];
for (const file of files) {
  const html = fs.readFileSync(file, 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (let i = 0; i < scripts.length; i++) {
    const attrs = scripts[i][1], source = scripts[i][2];
    if (!source.trim()) continue;
    try {
      if (/\btype\s*=\s*["']module["']/i.test(attrs)) {
        const result = spawnSync(process.execPath, ['--check', '--input-type=module'], { input: source, encoding: 'utf8' });
        if (result.status !== 0) throw new Error(result.stderr || 'Module syntax check failed');
      } else new vm.Script(source, { filename: file + '#' + (i + 1) });
    } catch (error) { console.error(file + '#' + (i + 1) + ': ' + error.message); process.exitCode = 1; }
  }
}
for (const file of ['desktop/main.cjs','desktop/preload.cjs']) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(file + ': ' + (result.stderr || 'Syntax check failed'));
    process.exitCode = 1;
  }
}
if (!process.exitCode) console.log('All application and desktop JavaScript syntax OK');