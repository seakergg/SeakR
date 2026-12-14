import { chromium, firefox, webkit } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.SEAKR_BASE_URL || 'http://127.0.0.1:4173/SeakR/';
const OUT = process.env.SEAKR_REPORT_DIR || 'test-results';
const RUN_ACCESSIBILITY = process.env.INCLUDE_ACCESSIBILITY !== 'false';
fs.mkdirSync(OUT, { recursive: true });
const routes = [
  '', 'dashboard/', 'connect/', 'chat/', 'social/', 'communities/',
  'communities/leaderboard.html', 'leaderboard/', 'minigames/', 'gaming/',
  'seakk/', 'workspace/', 'ai/', 'jarvis/', 'scanner/', 'model3d/',
  'recipes/', 'pulse/', 'focus/', 'appearance/', 'mods/'
];
const results = [];
const add = (browser, route, kind, status, detail='') => results.push({browser, route, kind, status, detail:String(detail).slice(0,1200)});
const browsers = [
  ['chromium', chromium],
  ['firefox', firefox],
  ['webkit', webkit]
];

for (const [browserName, engine] of browsers) {
  let browser;
  try {
    browser = await engine.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    page.on('pageerror', e => add(browserName, page.url(), 'uncaught-js', 'FAIL', e.message));
    page.on('console', m => { if (m.type() === 'error') add(browserName, page.url(), 'console-error', 'WARN', m.text()); });
    page.on('requestfailed', r => {
      if (r.url().startsWith(new URL(BASE).origin)) add(browserName, page.url(), 'same-origin-request', 'FAIL', r.url()+' '+(r.failure()?.errorText||''));
    });

    for (const route of routes) {
      const url = new URL(route, BASE).href;
      try {
        const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        if (!response || response.status() >= 400) {
          add(browserName, route, 'http', 'FAIL', response?.status() ?? 'no response');
          continue;
        }
        await page.waitForTimeout(800);
        const title = await page.title();
        const bodyText = await page.locator('body').innerText().catch(()=> '');
        if (!title.trim()) add(browserName, route, 'document-title', 'FAIL', 'Missing page title');
        else add(browserName, route, 'http', 'PASS', response.status()+' '+title);

        const brokenImages = await page.locator('img').evaluateAll(imgs => imgs.filter(i => !i.complete || i.naturalWidth===0).map(i=>i.src));
        if (brokenImages.length) add(browserName, route, 'images', 'WARN', brokenImages.join('\n'));

        const overflow = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          viewport: document.documentElement.clientWidth
        }));
        if (overflow.width > overflow.viewport + 4) add(browserName, route, 'horizontal-overflow', 'WARN', JSON.stringify(overflow));

        if (route === 'minigames/') {
          const gameCards = await page.locator('[data-game], .game-card, .game').count();
          add(browserName, route, 'game-catalog', gameCards > 0 ? 'PASS' : 'WARN', 'Detected game-like cards: '+gameCards);
        }
        if (route === 'communities/') {
          const hasCommunityUI = await page.getByText(/közösség|community/i).count();
          add(browserName, route, 'community-ui', hasCommunityUI ? 'PASS' : 'WARN', 'Community UI text nodes: '+hasCommunityUI);
        }
        if (route === 'workspace/') {
          const editors = await page.locator('textarea, [contenteditable=true], .monaco-editor').count();
          add(browserName, route, 'workspace-ui', editors ? 'PASS' : 'WARN', 'Editor-like controls: '+editors);
        }

        // Accessibility scan is non-destructive and runs on every route.
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
        if (axe.violations.length) add(browserName, route, 'accessibility', 'WARN',
          axe.violations.map(v=>v.id+': '+v.help+' ('+v.nodes.length+')').join('\n'));
        else add(browserName, route, 'accessibility', 'PASS', 'No axe WCAG 2 A/AA violations');

        // Test a narrow mobile viewport for layout clipping; no destructive actions are clicked.
        await page.setViewportSize({width:390,height:844});
        const mobile = await page.evaluate(() => ({width:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
        if (mobile.width > mobile.viewport + 4) add(browserName, route, 'mobile-overflow', 'WARN', JSON.stringify(mobile));
        await page.setViewportSize({width:1365,height:900});
      } catch (e) {
        add(browserName, route, 'navigation', 'FAIL', e.stack || e.message);
      }
    }
    await page.close();
  } catch (e) {
    add(browserName, '*', 'browser-start', 'FAIL', e.stack || e.message);
  } finally {
    await browser?.close().catch(()=>{});
  }
}

const summary = {
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  total: results.length,
  failed: results.filter(x=>x.status==='FAIL').length,
  warnings: results.filter(x=>x.status==='WARN').length,
  passed: results.filter(x=>x.status==='PASS').length,
  results
};
fs.writeFileSync(path.join(OUT,'seakr-e2e-report.json'), JSON.stringify(summary,null,2));
const md = [
  '# SeakR automated app test report','',
  '- Base URL: '+BASE,
  '- Tests: '+summary.total,
  '- Passed: '+summary.passed,
  '- Failed: '+summary.failed,
  '- Warnings: '+summary.warnings,'',
  '| Browser | Route | Test | Status | Detail |','|---|---|---|---|---|',
  ...results.map(x=>'| '+x.browser+' | '+x.route+' | '+x.kind+' | '+x.status+' | '+x.detail.replaceAll('|','\\|').replaceAll('\n',' ')+' |')
].join('\n');
fs.writeFileSync(path.join(OUT,'seakr-e2e-report.md'), md);
console.log(md);
if (summary.failed) process.exitCode = 1;
