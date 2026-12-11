import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const homepage = fs.readFileSync(path.join(root, 'site', 'index.html'), 'utf8');
const match = homepage.match(/<link rel="(?:icon|alternate icon)"[^>]*href="data:image\/png;base64,([^"]+)"/i);
if (!match) throw new Error('Could not find the PNG build fallback for the SeakR logo.');
const output = path.join(root, 'build', 'icons');
const png = Buffer.from(match[1], 'base64');

if (png.length < 32 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a') {
  throw new Error('The homepage SeakR favicon is not a valid PNG.');
}
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== 256 || height !== 256) {
  throw new Error(`Expected the homepage's 256x256 logo, got ${width}x${height}.`);
}
fs.mkdirSync(output, { recursive: true });

// ICO supports a PNG-compressed 256px icon payload.
const icoHeader = Buffer.alloc(22);
icoHeader.writeUInt16LE(0, 0);       // reserved
icoHeader.writeUInt16LE(1, 2);       // icon
icoHeader.writeUInt16LE(1, 4);       // one image
icoHeader.writeUInt8(0, 6);          // 256px width (0 encodes 256)
icoHeader.writeUInt8(0, 7);          // 256px height
icoHeader.writeUInt8(0, 8);          // palette
icoHeader.writeUInt8(0, 9);          // reserved
icoHeader.writeUInt16LE(1, 10);      // color planes
icoHeader.writeUInt16LE(32, 12);     // bits per pixel
icoHeader.writeUInt32LE(png.length, 14);
icoHeader.writeUInt32LE(22, 18);
fs.writeFileSync(path.join(output, 'seakr.ico'), Buffer.concat([icoHeader, png]));

// ICNS 'ic08' is the standard 256x256 PNG icon chunk.
const icnsHeader = Buffer.alloc(8);
icnsHeader.write('icns', 0, 4, 'ascii');
icnsHeader.writeUInt32BE(16 + png.length, 4);
const icnsChunk = Buffer.alloc(8);
icnsChunk.write('ic08', 0, 4, 'ascii');
icnsChunk.writeUInt32BE(8 + png.length, 4);
fs.writeFileSync(path.join(output, 'seakr.icns'), Buffer.concat([icnsHeader, icnsChunk, png]));

console.log('Prepared SeakR Windows (.ico) and macOS (.icns) icons from the existing homepage favicon.');
