import { build } from 'esbuild';

await build({
  entryPoints: ['site/nova/voice-native.js'],
  outfile: 'site/nova/voice-native.bundle.js',
  bundle: true,
  minify: true,
  sourcemap: false,
  format: 'esm',
  platform: 'browser',
  target: ['es2020'],
  legalComments: 'none'
});
console.log('NOVA native voice adapter bundled.');
