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
await page.waitForFunction(() => !!window.__forge, null, { timeout: 15000 });

const get = () => page.evaluate(() => ({ ...window.__forge }));
// monotonic thresholds (emberPulse, bladeReveal, cool only rise) → screenshot the
// instant we cross, before the value advances much. Avoids racing narrow bands.
const waitCross = (pred, timeout = 15000) =>
  page.waitForFunction(pred, null, { timeout, polling: 30 });

// ACT 1 — void: ember breathing in, blade not yet revealed
await waitCross(() => window.__forge.emberPulse > 0.5 && window.__forge.bladeReveal < 0.05);
await page.screenshot({ path: `${OUT}/act1-void.png` });
console.log('act1-void', await get());

// ACT 2 — pour: blade extruding, still molten
await waitCross(() => window.__forge.bladeReveal > 0.5);
await page.screenshot({ path: `${OUT}/act2-pour.png` });
console.log('act2-pour', await get());

// ACT 3 — cooling: the centerpiece, caught just past the midpoint
await waitCross(() => window.__forge.cool > 0.45);
await page.screenshot({ path: `${OUT}/act3-cooling.png` });
console.log('act3-cooling', await get());

// ACT 4 — mark: fully cooled + spark burst (the burst is brief; sample around it)
await waitCross(() => window.__forge.cool > 0.97);
await page.waitForTimeout(180);
await page.screenshot({ path: `${OUT}/act4-mark.png` });
console.log('act4-mark', await get());

// settled hero
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/hero-final.png` });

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
