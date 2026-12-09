import { readFileSync, writeFileSync } from 'node:fs';
import { extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const entry = new URL('dist/index.html', root);
const read = path => readFileSync(path, 'utf8');
const mimeTypes = {
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

function dataUrl(path, base) {
  const asset = new URL(path, base);
  const mime = mimeTypes[extname(asset.pathname)];
  if (!mime) throw new Error('Unsupported asset: ' + path);
  return 'data:' + mime + ';base64,' + readFileSync(asset).toString('base64');
}

const scriptTag = /<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/;
const cssTag = /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/;
let html = read(entry);
if (!scriptTag.test(html) || !cssTag.test(html)) throw new Error('Vite entry is missing its script or stylesheet');

html = html.replace(/^ *<link rel="manifest"[^>]*>\r?\n/m, '');
html = html.replace(/(<link rel="(?:apple-touch-icon|icon)"[^>]*\bhref=")([^"]+)"/g,
  (_, tag, url) => tag + dataUrl(url, entry) + '"');
const licenses = ['node_modules/phaser/LICENSE.md', 'public/art/barlow-OFL.txt']
  .map(path => read(new URL(path, root)).trim()).join('\n\n');
html = html.replace('</body>', () => '<!--\n' + licenses + '\n-->\n</body>');

html = html.replace(cssTag, (_, source) => {
  const stylesheet = new URL(source, entry);
  const css = read(stylesheet).replace(/url\(\s*(['"]?)([^'")\s]+)\1\s*\)/g,
    (_, quote, url) => url.startsWith('data:') ? 'url(' + quote + url + quote + ')' : 'url("' + dataUrl(url, stylesheet) + '")');
  return '<style>\n' + css + '\n</style>';
});
html = html.replace(scriptTag, (_, source) => {
  const bundle = new URL(source, entry);
  // With a relative Vite base, emitted assets are resolved from the module URL.
  const code = read(bundle).replace(/new URL\("([^"]+)",\s*import\.meta\.url\)\.href/g,
    (_, asset) => JSON.stringify(dataUrl(asset, bundle)));
  if (code.includes('import.meta.url')) throw new Error('Unpacked module-relative resource');
  return '<script type="module">\n' + code.replace(/<\/script/gi, '<\\/script') + '</script>';
});

const { version } = JSON.parse(read(new URL('package.json', root)));
const output = new URL('NEON-DIVE-' + version + '.html', entry);
writeFileSync(output, html);
console.log(relative(process.cwd(), fileURLToPath(output)));
