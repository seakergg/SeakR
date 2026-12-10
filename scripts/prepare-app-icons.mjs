import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'site', 'seakk', 'icon-512.png');
const output = path.join(root, 'build', 'icons');
const png = fs.readFileSync(source);

if (png.length < 32 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a') {
  throw new Error('The SeakR source icon is not a valid PNG.');
}
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== 512 || height !== 512) {
  throw new Error(`Expected a 512x512 SeakR icon, got ${width}x${height}.`);
}
fs.mkdirSync(output, { recursive: true });

// ICO supports PNG-compressed 256px/512px icon payloads.
const icoHeader = Buffer.alloc(22);
icoHeader.writeUInt16LE(0, 0);       // reserved
icoHeader.writeUInt16LE(1, 2);       // icon
icoHeader.writeUInt16LE(1, 4);       // one image
icoHeader.writeUInt8(0, 6);          // 256px width
icoHeader.writeUInt8(0, 7);          // 256px height
icoHeader.writeUInt8(0, 8);          // palette
icoHeader.writeUInt8(0, 9);          // reserved
icoHeader.writeUInt16LE(1, 10);      // color planes
icoHeader.writeUInt16LE(32, 12);     // bits per pixel
icoHeader.writeUInt32LE(png.length, 14);
icoHeader.writeUInt32LE(22, 18);
fs.writeFileSync(path.join(output, 'seakr.ico'), Buffer.concat([icoHeader, png]));

// ICNS 'ic09' is the standard 512x512 PNG icon chunk.
const icnsHeader = Buffer.alloc(8);
icnsHeader.write('icns', 0, 4, 'ascii');
icnsHeader.writeUInt32BE(8 + png.length, 4);
const icnsChunk = Buffer.alloc(8);
icnsChunk.write('ic09', 0, 4, 'ascii');
icnsChunk.writeUInt32BE(8 + png.length, 4);
fs.writeFileSync(path.join(output, 'seakr.icns'), Buffer.concat([icnsHeader, icnsChunk, png]));

console.log('Prepared SeakR Windows (.ico) and macOS (.icns) icons from site/seakk/icon-512.png.');
