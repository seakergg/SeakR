import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const homepage = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
const match = homepage.match(/<link rel="icon" href="data:image\\/png;base64,([^"]+)"/i);
if (!match) throw new Error('The SeakR homepage PNG logo favicon was not found.');

const png = Buffer.from(match[1], 'base64');
if (png.length < 32 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a') {
  throw new Error('The SeakR app icon is not a valid PNG.');
}
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== 256 || height !== 256) {
  throw new Error(`Expected the SeakR 256x256 logo, received ${width}x${height}.`);
}

const webIcon = path.join(site, 'assets', 'seakr-app-icon.png');
fs.mkdirSync(path.dirname(webIcon), { recursive: true });
fs.writeFileSync(webIcon, png);

const androidRes = path.join(root, 'android', 'app', 'src', 'main', 'res');
if (fs.existsSync(androidRes)) {
  const densities = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
  for (const density of densities) {
    const dir = path.join(androidRes, 'mipmap-' + density);
    fs.mkdirSync(dir, { recursive: true });
    for (const name of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) {
      fs.writeFileSync(path.join(dir, name), png);
    }
  }

  const adaptiveDir = path.join(androidRes, 'mipmap-anydpi-v26');
  fs.mkdirSync(adaptiveDir, { recursive: true });
  const adaptive = name => `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/seakr_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
  fs.writeFileSync(path.join(adaptiveDir, 'ic_launcher.xml'), adaptive('ic_launcher'));
  fs.writeFileSync(path.join(adaptiveDir, 'ic_launcher_round.xml'), adaptive('ic_launcher_round'));

  const valuesDir = path.join(androidRes, 'values');
  fs.mkdirSync(valuesDir, { recursive: true });
  fs.writeFileSync(path.join(valuesDir, 'seakr_icon_colors.xml'), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="seakr_launcher_background">#061326</color>
</resources>
`);
}

console.log('Prepared the SeakR logo for the web app and Android launcher.');
