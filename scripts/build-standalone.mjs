import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname, sep } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist-standalone');
let html = await readFile(resolve(dist, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)];
const styles = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/g)];

if (scripts.length !== 1 || styles.length !== 1) {
  throw new Error('Expected one bundled script and stylesheet. Check the Vite output before making an offline build.');
}

async function readAsset(url) {
  const path = resolve(dist, url.replace(/^\//, ''));
  if (!path.startsWith(dist + sep)) throw new Error('Asset path escapes the build directory.');
  return readFile(path, 'utf8');
}

const scriptUrl = scripts[0][1];
const script = await readAsset(scriptUrl);
let css = await readAsset(styles[0][1]);
const favicon = await readFile(resolve(root, 'public/favicon.svg'), 'utf8');
const imageDirectory = dirname(resolve(dist, scriptUrl.replace(/^\//, '')));
const images = (await readdir(imageDirectory)).filter(name => name.endsWith('.webp'));
const embeddedImages = await Promise.all(images.map(async name => {
  const data = await readFile(resolve(imageDirectory, name));
  return [name, `data:image/webp;base64,${data.toString('base64')}`];
}));
const offlineScript = embeddedImages.reduce((source, [name, data]) => source.replaceAll(name, data), script);
for (const url of new Set([...css.matchAll(/url\(["']?([^"'()]+\.woff)["']?\)/g)].map(match => match[1]))) {
  const font = await readFile(resolve(imageDirectory, url));
  css = css.replaceAll(url, `data:font/woff;base64,${font.toString('base64')}`);
}

// Inline modules run from file:// too, as long as they have no external imports.
// Keep script parsing safe if future copy contains an HTML closing tag.
html = html.replace(scripts[0][0], '');
html = html.replace(styles[0][0], () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`);
html = html.replace(/href="\.?\/favicon\.svg"/, `href="data:image/svg+xml,${encodeURIComponent(favicon)}"`);
html = html.replace('</body>', () => `<script type="module">${offlineScript.replace(/<\/script/gi, '<\\/script')}</script>\n</body>`);

if (/<(?:script|link)\b[^>]*(?:src|href)="\//i.test(html)) {
  throw new Error('The offline page still references an external asset.');
}

const out = resolve(root, 'standalone');
await mkdir(out, { recursive: true });
const file = resolve(out, '奇物扭蛋社.html');
await writeFile(file, html);
console.log(`Offline website: ${file} (${Buffer.byteLength(html)} bytes)`);
