'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { isTrustedAppSender } = require('../desktop/security.cjs');

const siteRoot = path.resolve(process.cwd(), 'site');
const mainFrame = { url: pathToFileURL(path.join(siteRoot, 'index.html')).href };
const sender = { mainFrame };
const event = (frame = mainFrame, topFrame = frame) => ({ sender: { mainFrame: topFrame }, senderFrame: frame });

const cases = [
  ['main app document', event(), true],
  ['nested module document', event({ url: pathToFileURL(path.join(siteRoot, 'chat', 'index.html')).href }), true],
  ['site root document', event({ url: pathToFileURL(siteRoot).href }), true],
  ['file outside app site', event({ url: pathToFileURL(path.resolve(siteRoot, '..', 'private.html')).href }), false],
  ['lookalike sibling directory', event({ url: pathToFileURL(siteRoot + '-untrusted/index.html').href }), false],
  ['remote HTTPS document', event({ url: 'https://example.com/attack.html' }), false],
  ['non-main iframe', event({ url: mainFrame.url }, mainFrame), false],
  ['malformed URL', event({ url: 'not a URL' }), false]
];

for (const [name, input, expected] of cases) {
  assert.equal(isTrustedAppSender(input, siteRoot), expected, name);
}
console.log(`Electron IPC sender checks passed: ${cases.length}/${cases.length}`);
