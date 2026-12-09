import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';

const TARGET = process.env.MORBILE_URL || 'https://morbile.vercel.app';
const SHOTS_DIR = 'C:\\Users\\akpan\\.gemini\\antigravity\\brain\\ee37c1b7-8bfe-4a09-ab22-336a8309e3ac\\scratch\\playwright-shots';
fs.mkdirSync(SHOTS_DIR, { recursive: true });

function findChromiumExe() {
  const base = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
  const dirs = fs.readdirSync(base).filter(d => d.startsWith('chromium-')).sort().reverse();
  for (const d of dirs) {
    const candidate = path.join(base, d, 'chrome-win64', 'chrome.exe');
    if (fs.existsSync(candidate)) return candidate;
  }
  const hsDirs = fs.readdirSync(base).filter(d => d.startsWith('chromium_headless_shell-')).sort().reverse();
  for (const d of hsDirs) {
    const candidate = path.join(base, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe');
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('No cached Chromium found in ' + base);
}

async function runViewport(browser, name, viewport, doTx) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('pageerror', err => consoleErrors.push(err.message));

  await page.goto(`${TARGET}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1400);
  const h1Aria = await page.locator('h1').getAttribute('aria-label');
  const h1Text = (await page.locator('h1').textContent())?.replace(/\s+/g, ' ').trim();
  const h1Clip = await page.locator('h1').evaluate(el => {
    const r = el.getBoundingClientRect();
    return { width: r.width, height: r.height, overflowX: document.documentElement.scrollWidth > window.innerWidth };
  });
  await page.screenshot({ path: path.join(SHOTS_DIR, `${name}-hero.png`) });

  await page.goto(`${TARGET}/app`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const appOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  await page.screenshot({ path: path.join(SHOTS_DIR, `${name}-01-initial.png`) });

  // Step 1: Create demo wallet
  await page.getByRole('button', { name: /Create a demo wallet/i }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS_DIR, `${name}-02-created.png`) });

  let seedUrl = null;
  let refuelUrl = null;

  if (doTx) {
    // Step 2: Seed 0.40 tUSD8
    await page.getByRole('button', { name: /Seed Demo Wallet/i }).click();
    await page.waitForSelector('text=Sign EIP-3009 & Refuel', { timeout: 30000 }).catch(() => {});
    await page.waitForSelector('button:has-text("Refuel (0.40 tUSD8")', { timeout: 30000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS_DIR, `${name}-03-seeded.png`) });

    // Step 3: Refuel
    await page.getByRole('button', { name: /Refuel \(0\.40 tUSD8/i }).click();
    await page.waitForSelector('text=Your wallet now holds', { timeout: 35000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS_DIR, `${name}-04-refueled.png`) });

    const links = await page.locator('a[href*="explorer-test.qday.info/tx/"]').evaluateAll(els => els.map(e => e.href));
    seedUrl = links[0] || null;
    refuelUrl = links[1] || null;
  }

  // Test all 4 cheat buttons
  const cheatOutputs = {};
  for (const [key, pattern] of [
    ['E1', /1\. Solver underpays/i],
    ['E2', /2\. Replay authorization/i],
    ['E3', /3\. Expired authorization/i],
    ['E4', /4\. Tampered minimum/i],
  ]) {
    await page.getByRole('button', { name: pattern }).click();
    await page.waitForSelector(`text=${key} ·`, { timeout: 15000 });
    await page.waitForTimeout(300);
    const boxText = await page.locator('.border-red-500\\/30').last().textContent();
    cheatOutputs[key] = boxText?.replace(/\s+/g, ' ').trim();
    await page.screenshot({ path: path.join(SHOTS_DIR, `${name}-05-cheat-${key}.png`) });
  }

  const finalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  await context.close();

  return {
    name,
    viewport,
    h1Aria,
    h1Text,
    h1Clip,
    appOverflow,
    finalOverflow,
    seedUrl,
    refuelUrl,
    cheatOutputs,
    consoleErrors,
  };
}

async function main() {
  const executablePath = findChromiumExe();
  console.log('Using Chromium:', executablePath);
  const browser = await chromium.launch({ executablePath, headless: true });

  const desktop = await runViewport(browser, 'desktop-1280', { width: 1280, height: 800 }, true);
  const mobile = await runViewport(browser, 'mobile-390', { width: 390, height: 844 }, true);

  await browser.close();
  const report = { target: TARGET, desktop, mobile };
  fs.writeFileSync(path.join(SHOTS_DIR, 'playwright-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
