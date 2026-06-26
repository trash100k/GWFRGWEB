// Drives the built app in Chromium and screenshots each ACT (timed off the real
// forge state via the ?probe hook), plus the rack and a service route, so the
// forging sequence can be eyeballed. Run after `vite preview`.

import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const BASE = process.env.BASE || 'http://localhost:4173';
const OUT = 'verify-shots';
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/opt/pw-browsers/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'no-preference',
});

const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

await page.goto(BASE + '/?probe', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => !!window.__tl, null, { timeout: 15000 });

const get = () => page.evaluate(() => ({ ...window.__forge }));
// Deterministic: pause the GSAP timeline and scrub to an exact second, then let
// a couple of frames render (software GL is slow) before the screenshot.
const scrub = async (t) => {
  await page.evaluate((tt) => {
    window.__tl.pause();
    window.__tl.time(tt);
  }, t);
  await page.waitForTimeout(450);
};

await scrub(1.0); // ACT 1 — void
await page.screenshot({ path: `${OUT}/act1-void.png` });
console.log('act1-void', await get());

await scrub(4.0); // ACT 2 — pour
await page.screenshot({ path: `${OUT}/act2-pour.png` });
console.log('act2-pour', await get());

await scrub(6.6); // ACT 3 — cooling centerpiece (camera pushed in)
await page.screenshot({ path: `${OUT}/act3-cooling.png` });
console.log('act3-cooling', await get());

await scrub(8.4); // ACT 4 — mark / lock-in
await page.screenshot({ path: `${OUT}/act4-mark.png` });
console.log('act4-mark', await get());

await scrub(9.6); // settled hero
await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/hero-final.png` });

// resume so the rack scroll behaves normally
await page.evaluate(() => window.__tl.resume());

// ACT 5 — rack
await page.evaluate(() => window.scrollTo({ top: window.innerHeight * 1.5, behavior: 'instant' }));
await page.waitForTimeout(1800);
await page.screenshot({ path: `${OUT}/act5-rack.png` });
console.log('act5-rack');

// hover a blade → rim glow + label
await page.mouse.move(480, 540);
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/act5-rack-hover.png` });

// service route
await page.goto(BASE + '/services/software', { waitUntil: 'load' });
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/service-software.png` });

// reduced motion → snap to forged final
const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const page2 = await ctx2.newPage();
await page2.goto(BASE + '/', { waitUntil: 'load' });
await page2.waitForTimeout(1800);
await page2.screenshot({ path: `${OUT}/reduced-motion.png` });

await browser.close();

if (errors.length) {
  console.log('\n--- console/page errors ---');
  for (const e of [...new Set(errors)].slice(0, 30)) console.log(e);
} else {
  console.log('\nno console errors');
}
