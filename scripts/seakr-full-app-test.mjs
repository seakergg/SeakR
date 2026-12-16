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
    const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.setDefaultNavigationTimeout(15000);
    page.on('pageerror', e => add(browserName, page.url(), 'uncaught-js', 'FAIL', e.message));
    page.on('console', m => { if (m.type() === 'error') add(browserName, page.url(), 'console-error', 'WARN', m.text()); });
    page.on('requestfailed', r => {
      const reason = r.failure()?.errorText || '';
      // Browser navigation can legitimately cancel an in-flight request.
      if (/ERR_ABORTED|NS_BINDING_ABORTED|CANCELLED/i.test(reason)) return;
      if (r.url().startsWith(new URL(BASE).origin)) add(browserName, page.url(), 'same-origin-request', 'FAIL', r.url()+' '+reason);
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

        // General user-facing interaction checks: visible controls must be usable and named.
        const visibleControls = await page.locator('button:visible, input:visible, textarea:visible, select:visible, a:visible').evaluateAll(nodes =>
          nodes.map(n => ({tag:n.tagName, text:(n.innerText||n.getAttribute('aria-label')||n.getAttribute('placeholder')||n.getAttribute('title')||'').trim(), disabled:!!n.disabled}))
        );
        const unnamed = visibleControls.filter(x => ['BUTTON','INPUT','TEXTAREA','SELECT'].includes(x.tag) && !x.text);
        add(browserName, route, 'visible-controls', visibleControls.length ? 'PASS' : 'WARN', 'Visible interactive controls: '+visibleControls.length);
        if (unnamed.length) add(browserName, route, 'control-accessible-name', 'WARN', unnamed.length+' visible controls have no text, aria-label, placeholder or title');

        const localLinks = await page.locator('a[href]').evaluateAll(as => as.map(a => a.href).filter(h => h.startsWith(location.origin) && !h.startsWith('javascript:')));
        let brokenLocal = [];
        const checkedLinks = await Promise.all([...new Set(localLinks)].slice(0,20).map(async href => {
          try { const head = await page.request.get(href, { timeout: 5000 }); return head.status() >= 400 ? href+' ['+head.status()+']' : null; }
          catch (e) { return href+' ['+e.message+']'; }
        }));
        brokenLocal = checkedLinks.filter(Boolean);
        add(browserName, route, 'local-navigation-targets', brokenLocal.length ? 'FAIL' : 'PASS', brokenLocal.length ? brokenLocal.join('\\n') : 'All checked same-origin links respond');

        // Feature-specific smoke tests. Backend mutations and real account actions are intentionally not performed.
        if (route === 'connect/') {
          const authControls = await page.locator('input[type=email], input[type=password], button').count();
          add(browserName, route, 'auth-ui', authControls ? 'PASS' : 'FAIL', 'Authentication inputs/buttons detected: '+authControls);
        }
        if (route === 'chat/') {
          const required = ['#conversations','#messages','#composer','#send'];
          for (const selector of required) {
            const count = await page.locator(selector).count();
            add(browserName, route, 'chat-control '+selector, count ? 'PASS' : 'FAIL', 'Expected chat control');
          }
        }
        if (route === 'communities/') {
          for (const selector of ['#communities','#createForm','#search','#notice']) {
            const count = await page.locator(selector).count();
            add(browserName, route, 'community-control '+selector, count ? 'PASS' : 'FAIL', 'Expected community control');
          }
        }
        if (route === 'communities/leaderboard.html' || route === 'leaderboard/') {
          const selector = route === 'communities/leaderboard.html' ? '#communities' : '#board';
          const board = await page.locator(selector).count();
          add(browserName, route, 'leaderboard-container', board ? 'PASS' : 'FAIL', 'Expected leaderboard container '+selector);
        }
        if (route === 'minigames/') {
          const cards = page.locator('#games .game[data-id]');
          const gameIds = await cards.evaluateAll(nodes => nodes.map(n => n.getAttribute('data-id')).filter(Boolean));
          const uniqueIds = new Set(gameIds);
          add(browserName, route, 'game-catalog-count', gameIds.length >= 20 ? 'PASS' : 'FAIL', 'Expected at least 20 playable games; detected '+gameIds.length);
          add(browserName, route, 'game-catalog-unique-ids', uniqueIds.size === gameIds.length ? 'PASS' : 'FAIL', 'Unique game IDs: '+uniqueIds.size+'/'+gameIds.length);
          const search = page.locator('#search');
          add(browserName, route, 'game-search-control', await search.count() ? 'PASS' : 'FAIL', 'Expected #search game filter');
          const streakVisible = await page.locator('#dailyStreak').count() === 1;
          const dailyAction = await page.locator('#daily').count() === 1;
          add(browserName, route, 'daily-challenge-progress-ui', streakVisible && dailyAction ? 'PASS' : 'FAIL',
            'Daily challenge action and persistent streak indicator are present');
          const dailyLabel = await page.locator('#daily').innerText();
          add(browserName, route, 'daily-challenge-label', /Daily challenge/.test(dailyLabel) ? 'PASS' : 'FAIL',
            'Daily challenge button has a user-facing state label: '+dailyLabel);
          if (await search.count()) {
            await search.fill('Wordle');
            const filtered = await cards.count();
            add(browserName, route, 'game-search-filter', filtered === 1 ? 'PASS' : 'FAIL', 'Searching Wordle should show one card; detected '+filtered);
            await search.fill('');
          }
          for (const category of ['Memory','Brain Teaser']) {
            const filter = page.locator('#filters [data-cat="'+category+'"]');
            const exists = await filter.count();
            if (exists) await filter.click();
            const count = await cards.count();
            const pressed = exists ? await filter.getAttribute('aria-pressed') : null;
            add(browserName, route, 'game-category-filter '+category,
              exists && count > 0 && pressed === 'true' ? 'PASS' : 'FAIL',
              'Category button exists='+!!exists+', visible games='+count+', aria-pressed='+pressed);
          }
          await page.locator('#filters [data-cat="Strategy"]').click();
          // Restore the full catalog before launching every game; filtered-out cards are intentionally absent from the DOM.
          await page.locator('#filters [data-cat="All"]').click();
          // Exercise every game launcher on Chromium; Firefox/WebKit retain route and UI smoke coverage.
          if (browserName === 'chromium') {
          for (const id of gameIds) {
            try {
              const playedBefore = Number(await page.locator('#played').innerText());
              await page.locator('#games .game[data-id="'+id+'"]').click();
              const playedAfter = Number(await page.locator('#played').innerText());
              add(browserName, route, 'game-launch-counter '+id, playedAfter === playedBefore + 1 ? 'PASS' : 'FAIL',
                'One launch should increment the counter once; before='+playedBefore+', after='+playedAfter);
              const opened = await page.locator('#play').evaluate(el => el.classList.contains('open'));
              const title = await page.locator('#gameTitle').innerText();
              const hasContent = await page.locator('#gameArea').evaluate(el => el.children.length > 0 || el.innerText.trim().length > 0);
              add(browserName, route, 'game-launch '+id, opened && title.trim() && hasContent ? 'PASS' : 'FAIL',
                'Dialog open='+opened+', title='+title+', content='+hasContent);
              const xpStatus = page.locator('#xpNote[role="status"][aria-live="polite"]');
              const xpStatusReady = await xpStatus.count() === 1;
              add(browserName, route, 'game-xp-status '+id, xpStatusReady ? 'PASS' : 'FAIL',
                'Accessible XP synchronization status region is present='+xpStatusReady);
              await page.locator('#close').click();
              const closed = !(await page.locator('#play').evaluate(el => el.classList.contains('open')));
              add(browserName, route, 'game-close '+id, closed ? 'PASS' : 'FAIL', 'Launcher dialog closed');
            } catch (e) {
              add(browserName, route, 'game-launch '+id, 'FAIL', e.message);
              await page.locator('#close').click().catch(()=>{});
            }
          }
          if (browserName === 'chromium') {
            // Mahjong: four stacked layers, reused module sprite icons, accessible guaranteed opening pair.
            await page.locator('#games .game[data-id="mahjong"]').click();
            const mahjongTiles = page.locator('#mah .mah-tile');
            const mahjongCount = await mahjongTiles.count();
            const mahjongBlocked = await page.locator('#mah .mah-tile.blocked:disabled').count();
            const mahjongCoveredStart = await page.locator('#mah [data-i="2"]').isDisabled();
            const mahjongFaceCounts = await page.locator('#mah .mah-tile[title]').evaluateAll(nodes => Object.values(nodes.reduce((acc,n)=>{acc[n.title]=(acc[n.title]||0)+1;return acc},{})));
            const guaranteedPair = (await page.locator('#mah [data-i="0"]').getAttribute('title')) === (await page.locator('#mah [data-i="1"]').getAttribute('title'));
            const mahjongSpriteIcons = await page.locator('#mah .mah-icon use[href*="../assets/icons.svg#"]').count();
            const mahjongLayers = await page.locator('#mah .mah-tile').evaluateAll(nodes => new Set(nodes.map(n => n.style.getPropertyValue('--z'))).size);
            const mahjongNamedIcons = await page.locator('#mah .mah-tile[title]').count();
            add(browserName, route, 'mahjong-reuses-module-icons',
              mahjongSpriteIcons === 72 && mahjongNamedIcons === 72 ? 'PASS' : 'FAIL',
              'Expected 72 tiles using existing SeakR module sprite icons; sprite uses='+mahjongSpriteIcons+', named='+mahjongNamedIcons);
            add(browserName, route, 'mahjong-three-layer-layout',
              mahjongCount === 72 && mahjongLayers === 4 && mahjongBlocked >= 20 && guaranteedPair && mahjongCoveredStart && mahjongFaceCounts.every(n=>n===4) ? 'PASS' : 'FAIL',
              '72 tiles, 4 layers, blocked='+mahjongBlocked+', guaranteed pair='+guaranteedPair+', covered tile blocked='+mahjongCoveredStart+', four copies per icon='+mahjongFaceCounts.every(n=>n===4));
            const mahjongTimer = await page.locator('#mah-time').innerText();
            add(browserName, route, 'mahjong-elapsed-timer',
              /^\d{2}:\d{2}$/.test(mahjongTimer) ? 'PASS' : 'FAIL',
              'Elapsed-time counter is visible: '+mahjongTimer);
            await page.locator('#mah [data-i="0"]').click();
            await page.locator('#mah [data-i="1"]').click();
            const mahjongPair = await page.locator('#pairs').innerText();
            add(browserName, route, 'mahjong-match-and-unlock',
              mahjongPair === '1/36' && !(await page.locator('#mah [data-i="2"]').isDisabled()) ? 'PASS' : 'FAIL',
              'Matching the two outer tiles removes the pair and unlocks the next tile; pairs='+mahjongPair);
            await page.locator('#close').click();

            await page.locator('#games .game[data-id="mines"]').click();
            await page.locator('#mine [data-i="0"]').click();
            const firstMineCell = await page.locator('#mine [data-i="0"]').innerText();
            add(browserName, route, 'minesweeper-first-click-safe',
              firstMineCell !== '✹' ? 'PASS' : 'FAIL',
              'The first revealed cell must never contain a mine; value='+firstMineCell);
            await page.locator('#close').click();

            await page.locator('#games .game[data-id="connect"]').click();
            const connectColumns = await page.locator('#connect [data-col]').count();
            add(browserName, route, 'connect-four-accessible-columns',
              connectColumns === 7 ? 'PASS' : 'FAIL',
              'Expected seven keyboard-accessible column buttons; found '+connectColumns);
            await page.locator('#close').click();

            await page.locator('#games .game[data-id="block"]').click();
            const previews = await page.locator('#shapes .shape-preview').count();
            await page.locator('#shapes [data-s]').first().click();
            await page.locator('#bb [data-i="0"]').click();
            const placedCells = await page.locator('#bb .cell.on').count();
            const xpBeforeCompletion = await page.locator('#xpNote').innerText();
            add(browserName, route, 'block-blast-shape-preview-and-placement',
              previews === 3 && placedCells > 0 ? 'PASS' : 'FAIL',
              'Shape previews='+previews+', placed cells='+placedCells);
            add(browserName, route, 'block-blast-no-premature-xp',
              !/XP jóváírva|XP szinkronizálása/.test(xpBeforeCompletion) ? 'PASS' : 'FAIL',
              'Placing one block must not complete the game or award XP; status='+xpBeforeCompletion);
            await page.locator('#close').click();
          }
          if (browserName === 'chromium') {
            const errorsBefore = results.filter(r => r.browser === browserName && r.route === route && r.kind === 'uncaught-js').length;
            await page.locator('#games .game[data-id="math"]').click();
            await page.locator('#close').click();
            await page.locator('#games .game[data-id="wordle"]').click();
            await page.waitForTimeout(1200);
            const errorsAfter = results.filter(r => r.browser === browserName && r.route === route && r.kind === 'uncaught-js').length;
            const stillOpen = await page.locator('#play').evaluate(el => el.classList.contains('open'));
            const currentGame = await page.locator('#gameTitle').innerText();
            add(browserName, route, 'game-timer-cleanup-on-close',
              errorsAfter === errorsBefore && stillOpen && currentGame.trim() === 'Wordle' ? 'PASS' : 'FAIL',
              'After closing Math Rush and waiting, Wordle remains usable; new JS errors='+(errorsAfter-errorsBefore));
            await page.locator('#close').click();
            const firstGame = page.locator('#games .game[data-id]').first();
            await firstGame.focus();
            await page.keyboard.press('Enter');
            const enterOpened = await page.locator('#play').evaluate(el => el.classList.contains('open'));
            const initialDialogFocus = await page.evaluate(() => document.activeElement?.id);
            add(browserName, route, 'game-keyboard-enter', enterOpened && initialDialogFocus === 'close' ? 'PASS' : 'FAIL', 'Enter opens the dialog and moves focus to close button; focus='+initialDialogFocus);
            const focusables = page.locator('#play button:not(:disabled),#play input:not(:disabled),#play select:not(:disabled),#play textarea:not(:disabled),#play [tabindex]:not([tabindex="-1"])');
            const lastFocusable = focusables.last();
            await lastFocusable.focus();
            await page.keyboard.press('Tab');
            const wrappedFocus = await page.evaluate(() => document.activeElement?.id);
            add(browserName, route, 'game-dialog-focus-trap', wrappedFocus === 'close' ? 'PASS' : 'FAIL', 'Tab from last dialog control wraps to close; focused='+wrappedFocus);
            await page.locator('#close').click();
            const restoredFocus = await firstGame.evaluate(el => el === document.activeElement);
            add(browserName, route, 'game-dialog-focus-restore', restoredFocus ? 'PASS' : 'FAIL', 'Focus after closing returns to the game launcher card');
            await firstGame.click();
            await page.locator('#close').click();
            const mouseRestoredFocus = await firstGame.evaluate(el => el === document.activeElement);
            add(browserName, route, 'game-mouse-focus-restore', mouseRestoredFocus ? 'PASS' : 'FAIL', 'Mouse launch also restores focus to its launcher card');
            await firstGame.click();
            await page.locator('#games .game[data-id]').first().evaluate(el => el.replaceWith(el.cloneNode(true)));
            await page.locator('#close').click();
            const rerenderRestoredFocus = await page.locator('#games .game[data-id]').first().evaluate(el => el === document.activeElement);
            add(browserName, route, 'game-rerender-focus-fallback', rerenderRestoredFocus ? 'PASS' : 'FAIL', 'If the original card is replaced while a game is open, focus returns to its current card');
            await firstGame.focus();
            await page.keyboard.press('Space');
            const spaceOpened = await page.locator('#play').evaluate(el => el.classList.contains('open'));
            add(browserName, route, 'game-keyboard-space', spaceOpened ? 'PASS' : 'FAIL', 'Space opens the focused game card');
            await page.locator('#close').click();
            await page.locator('#games .game[data-id="2048"]').click();
            const board = page.locator('#b');
            const boardTouchAction = await board.evaluate(el => getComputedStyle(el).touchAction);
            await board.dispatchEvent('pointerdown',{pointerId:7,pointerType:'touch',button:0,clientX:180,clientY:180});
            await board.dispatchEvent('pointerup',{pointerId:7,pointerType:'touch',button:0,clientX:90,clientY:180});
            add(browserName, route, 'game-touch-swipe-2048', boardTouchAction === 'none' ? 'PASS' : 'FAIL',
              '2048 board touch-action='+boardTouchAction);
            await page.locator('#close').click();
            await page.locator('#games .game[data-id="snake"]').click();
            const snakeCanvas = page.locator('#snakeCanvas');
            const snakeTouchAction = await snakeCanvas.evaluate(el => getComputedStyle(el).touchAction);
            await snakeCanvas.dispatchEvent('pointerdown',{pointerId:8,pointerType:'touch',button:0,clientX:180,clientY:180});
            await snakeCanvas.dispatchEvent('pointerup',{pointerId:8,pointerType:'touch',button:0,clientX:180,clientY:90});
            add(browserName, route, 'game-touch-swipe-snake', snakeTouchAction === 'none' ? 'PASS' : 'FAIL',
              'Snake canvas touch-action='+snakeTouchAction);
            await page.locator('#close').click();
            await page.locator('#games .game[data-id="breakout"]').click();
            const breakout = page.locator('#br');
            const breakoutTouchAction = await breakout.evaluate(el => getComputedStyle(el).touchAction);
            const breakoutBox = await breakout.boundingBox();
            await breakout.dispatchEvent('pointerdown',{pointerId:9,pointerType:'touch',button:0,clientX:breakoutBox.x+70,clientY:breakoutBox.y+340});
            await breakout.dispatchEvent('pointermove',{pointerId:9,pointerType:'touch',button:0,clientX:breakoutBox.x+100,clientY:breakoutBox.y+340});
            const paddleX = Number(await breakout.getAttribute('data-paddle-x'));
            add(browserName, route, 'game-touch-paddle-breakout', breakoutTouchAction === 'none' && Number.isFinite(paddleX) && paddleX < 100 ? 'PASS' : 'FAIL',
              'Brick Breaker touch-action='+breakoutTouchAction+', paddleX='+paddleX);
            await page.locator('#close').click();
            await page.locator('#games .game[data-id="block"]').click();
            const shapeButton = page.locator('#shapes [data-s]').first();
            await shapeButton.dispatchEvent('pointerdown',{pointerId:10,pointerType:'touch',button:0,clientX:20,clientY:20});
            const firstCell = page.locator('#bb [data-i="0"]');
            const firstCellBox = await firstCell.boundingBox();
            await firstCell.dispatchEvent('pointerup',{pointerId:10,pointerType:'touch',button:0,clientX:firstCellBox.x+firstCellBox.width/2,clientY:firstCellBox.y+firstCellBox.height/2});
            const blockPlaced = await page.locator('#bb [data-i="0"]').evaluate(el => el.classList.contains('on'));
            add(browserName, route, 'game-touch-drag-block-blast', blockPlaced ? 'PASS' : 'FAIL',
              'Dragging a shape onto the first valid board cell places it');
            await page.locator('#close').click();
          }
          }
        }
        if (route === 'workspace/') {
          const editors = await page.locator('textarea, [contenteditable=true], .monaco-editor').count();
          add(browserName, route, 'workspace-editor', editors ? 'PASS' : 'WARN', 'Editor-like controls: '+editors);
        }

        const brokenImages = await page.locator('img').evaluateAll(imgs => imgs.filter(i => !i.complete || i.naturalWidth===0).map(i=>i.src));
        if (brokenImages.length) add(browserName, route, 'images', 'WARN', brokenImages.join('\n'));

        const overflow = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          viewport: document.documentElement.clientWidth
        }));
        if (overflow.width > overflow.viewport + 4) add(browserName, route, 'horizontal-overflow', 'WARN', JSON.stringify(overflow));


        if (route === 'communities/') {
          const hasCommunityUI = await page.getByText(/közösség|community/i).count();
          add(browserName, route, 'community-ui', hasCommunityUI ? 'PASS' : 'WARN', 'Community UI text nodes: '+hasCommunityUI);
        }
        // Accessibility scan is non-destructive and runs on every route.
        if (RUN_ACCESSIBILITY && browserName === 'chromium') {
          const axe = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
          if (axe.violations.length) add(browserName, route, 'accessibility', 'WARN',
            axe.violations.map(v=>v.id+': '+v.help+' ('+v.nodes.length+')').join('\n'));
          else add(browserName, route, 'accessibility', 'PASS', 'No axe WCAG 2 A/AA violations');
        } else {
          add(browserName, route, 'accessibility', 'SKIP', browserName === 'chromium' ? 'Disabled by workflow input' : 'Full axe scan runs on Chromium; other browsers retain functional and responsive smoke tests');
        }

        // Test a narrow mobile viewport for layout clipping; no destructive actions are clicked.
        await page.setViewportSize({width:390,height:844});
        const mobile = await page.evaluate(() => ({width:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
        if (mobile.width > mobile.viewport + 4) add(browserName, route, 'mobile-overflow', 'WARN', JSON.stringify(mobile));
        if (route === 'minigames/') {
          const targets = await page.locator('.back,.pill,.btn,.close,.favorite').evaluateAll(nodes => nodes.map(el => ({name:el.className, height:parseFloat(getComputedStyle(el).minHeight)})));
          const undersized = targets.filter(x => x.height < 44);
          const modalSizing = await page.locator('.modal').evaluate(el => ({maxHeight:getComputedStyle(el).maxHeight,overscroll:getComputedStyle(el).overscrollBehavior}));
          add(browserName, route, 'mobile-touch-target-size', undersized.length ? 'FAIL' : 'PASS',
            'Checked '+targets.length+' controls; below 44px: '+undersized.length);
          add(browserName, route, 'mobile-modal-safe-sizing', modalSizing.overscroll === 'contain' && modalSizing.maxHeight !== 'none' ? 'PASS' : 'FAIL',
            'Modal max-height='+modalSizing.maxHeight+', overscroll='+modalSizing.overscroll);
          const firstCard = page.locator('#games .game[data-id]').first();
          const favoriteGameId = await firstCard.getAttribute('data-id');
          await firstCard.click();
          await page.locator('#favorite').click();
          const favoritePressed = await page.locator('#favorite').getAttribute('aria-pressed');
          await page.locator('#close').click();
          await page.locator('#filters [data-cat="Favorites"]').click();
          const favoriteVisible = await page.locator('#games .game[data-id="'+favoriteGameId+'"]').count();
          const favoritePersisted = await page.evaluate(() => JSON.parse(localStorage.getItem('seakr-minigames-favorites')||'[]'));
          add(browserName, route, 'minigame-favorites', favoritePressed === 'true' && favoriteVisible === 1 && favoritePersisted.includes(favoriteGameId) ? 'PASS' : 'FAIL',
            'Toggle, favorites filter and local persistence for '+favoriteGameId);
        }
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
  '- Warnings: '+summary.warnings,
  '- Note: Authenticated backend flows (real sign-in, chat delivery, XP writes and private-community authorization) require dedicated staging credentials and are not mutated by this safe smoke suite.','',
  '| Browser | Route | Test | Status | Detail |','|---|---|---|---|---|',
  ...results.map(x=>'| '+x.browser+' | '+x.route+' | '+x.kind+' | '+x.status+' | '+x.detail.replaceAll('|','\\|').replaceAll('\n',' ')+' |')
].join('\n');
fs.writeFileSync(path.join(OUT,'seakr-e2e-report.md'), md);
console.log(md);
if (summary.failed) process.exitCode = 1;
