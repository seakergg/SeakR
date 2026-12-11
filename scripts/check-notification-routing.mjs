import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const source = fs.readFileSync('supabase/functions/seakr-push/index.ts', 'utf8');
const start = source.indexOf('function safeUrl(');
const end = source.indexOf('\nfunction notificationText', start);
assert.ok(start >= 0 && end > start, 'safeUrl helper must exist');
const helper = source.slice(start, end).replace('function safeUrl(value: unknown)', 'function safeUrl(value)');
const safeUrl = vm.runInNewContext(helper + '\nsafeUrl', { URL });

assert.equal(safeUrl('../social/'), 'https://seakergg.github.io/SeakR/social/');
assert.equal(safeUrl('../pulse/'), 'https://seakergg.github.io/SeakR/pulse/');
assert.equal(safeUrl('../connect/'), 'https://seakergg.github.io/SeakR/connect/');
assert.equal(safeUrl('../chat/'), 'https://seakergg.github.io/SeakR/chat/');
assert.equal(safeUrl('https://evil.example/'), 'https://seakergg.github.io/SeakR/social/');
assert.equal(safeUrl('//evil.example/path'), 'https://seakergg.github.io/SeakR/social/');
assert.equal(safeUrl('../../outside/'), 'https://seakergg.github.io/SeakR/social/');

assert.match(source, /notificationText\(record, actorLabel\)/);
assert.match(source, /select\("display_name,username"\)/);
assert.doesNotMatch(source, /tokenHasServiceRole/);
assert.match(source, /seakr_get_push_webhook_secret/);
assert.match(source, /x-seakr-hook-secret/);
assert.doesNotMatch(source, /token !== serviceKey/);
assert.match(source, /message: "üzenetet küldött neked\."/);
assert.match(source, /record\.message_id \? "\.\.\/chat\//);
const migration = fs.readFileSync('supabase/migrations/20261211200000_add_private_message_notifications.sql', 'utf8');
assert.match(migration, /after insert on public\.seakr_messages/i);
assert.match(migration, /'message'/);
console.log('Notification routing checks OK (Social, Pulse, Connect, Chat, unsafe URL fallbacks and message trigger migration).');
