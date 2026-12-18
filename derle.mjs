// Derleme: src/ui/main.ts -> tek satır IIFE -> sablon.html içine gömülür -> dist/index.html (mobil PWA uyumlu HTML5)
// Görseller, videolar, yazı tipleri, aydınlatma metni ve manifest.webmanifest dist/ altına kopyalanır.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const sonuc = await build({
  entryPoints: ['src/ui/main.ts'], bundle: true, format: 'iife', target: 'es2020', minify: true, write: false,
});
const js = sonuc.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const sablon = readFileSync('src/ui/sablon.html', 'utf8');
const govde = sablon.replace('/*UYGULAMA*/', () => js);

const styleSonu = govde.indexOf('</style>');
const baslikBolumu = styleSonu >= 0 ? govde.slice(0, styleSonu + 8) : '';
const icerikBolumu = styleSonu >= 0 ? govde.slice(styleSonu + 8) : govde;

const gecerliHtml = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#131715">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="ikon/apple-touch-icon.png">
${baslikBolumu}
</head>
<body>
${icerikBolumu}
<script>if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});}</script>
</body>
</html>`;

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', gecerliHtml);
cpSync('public/g', 'dist/g', { recursive: true });
cpSync('public/ikon', 'dist/ikon', { recursive: true });
cpSync('public/yazi', 'dist/yazi', { recursive: true });
const surum = createHash('sha256').update(gecerliHtml).digest('hex').slice(0, 12);
writeFileSync('dist/sw.js', readFileSync('public/sw.js', 'utf8').replace('__SURUM__', surum));
cpSync('public/aydinlatma.html', 'dist/aydinlatma.html');
if (existsSync('public/manifest.webmanifest')) cpSync('public/manifest.webmanifest', 'dist/manifest.webmanifest');
console.log(`dist/index.html ${(readFileSync('dist/index.html').length / 1024).toFixed(1)} KB`);
