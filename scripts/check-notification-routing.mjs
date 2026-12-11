import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const source = fs.readFileSync('supabase/functions/seakr-push/index.ts', 'utf8');
const start = source.indexOf('function safeUrl(');
const end = source.indexOf('\nfunction notificationText', start);
assert.ok(start >= 0 && end > start, 'safeUrl helper must exist');
const helper = source.slice(start, end);
const safeUrl = vm.runInNewContext(helper + '\nsafeUrl', { URL });

assert.equal(safeUrl('../social/'), 'https://seakergg.github.io/SeakR/social/');
assert.equal(safeUrl('../pulse/'), 'https://seakergg.github.io/SeakR/pulse/');
assert.equal(safeUrl('../connect/'), 'https://seakergg.github.io/SeakR/connect/');
assert.equal(safeUrl('https://evil.example/'), 'https://seakergg.github.io/SeakR/social/');
assert.equal(safeUrl('//evil.example/path'), 'https://seakergg.github.io/SeakR/social/');
assert.equal(safeUrl('../../outside/'), 'https://seakergg.github.io/SeakR/social/');

assert.match(source, /notificationText\(record, actorLabel\)/);
assert.match(source, /select\("display_name,username"\)/);
assert.doesNotMatch(source, /tokenHasServiceRole/);
assert.match(source, /token !== serviceKey/);
console.log('Notification routing checks OK (Social, Pulse, Connect and unsafe URL fallbacks).');
