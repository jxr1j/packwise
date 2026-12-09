// Erzeugt die PNG-Icons aus dem SVG (einmalig ausführen: node scripts/make-icons.mjs)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, writeFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
// Vollflächige Variante (iOS/maskable rundet selbst ab): Hintergrund ohne Radius, Inhalt kleiner
const inner = svg.replace(/<svg[^>]*>/, '').replace('</svg>', '').replace(/<rect width="512" height="512" rx="112" fill="#0b1020"\/>/, '');
const fullBleed = (scale) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0b1020"/><g transform="translate(${256 - 256 * scale} ${256 - 256 * scale}) scale(${scale})">${inner}</g></svg>`;

const jobs = [
  ['pwa-192.png', 192, svg],
  ['pwa-512.png', 512, svg],
  ['maskable-512.png', 512, fullBleed(0.72)],
  ['apple-touch-icon.png', 180, fullBleed(0.86)],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, markup] of jobs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${markup.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  const buf = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  writeFileSync(new URL(`../public/${name}`, import.meta.url), buf);
  console.log('wrote', name);
}
await browser.close();
