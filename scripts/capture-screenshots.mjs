import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const URL = process.env.DEMO_URL || 'http://localhost:4176/';
const OUT_DIR = path.resolve('recordings', 'screenshots');

fs.mkdirSync(OUT_DIR, { recursive: true });

async function pause(ms = 400) {
  await new Promise((r) => setTimeout(r, ms));
}

async function launchBrowser() {
  for (const channel of ['msedge', 'chrome']) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch {
      // Try next browser channel
    }
  }
  throw new Error('Could not launch Microsoft Edge or Chrome.');
}

async function snap(page, filename) {
  await pause(350);
  const fullPath = path.join(OUT_DIR, filename);
  await page.screenshot({ path: fullPath });
  const kb = (fs.statSync(fullPath).size / 1024).toFixed(1);
  console.log(`Captured ${filename} (${kb} KB)`);
}

async function main() {
  const browser = await launchBrowser();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();

  // Simulate onboard Ship Time: Fri Jan 22, 2027 10:50 PM (during Yellowcard & before We Came As Romans)
  await page.clock.install({ time: new Date(2027, 0, 22, 22, 50, 0) });

  try {
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });

    // Dismiss install/tip banners if present so screenshots stay clean
    const dismissTip = page.getByRole('button', { name: 'Dismiss tip banner' });
    if (await dismissTip.isVisible().catch(() => false)) {
      await dismissTip.click();
    }

    // Set Cabin #11204 (used on Wallpaper & Ship Map)
    await page.getByRole('button', { name: /Cabin/i }).click();
    await page.locator('#cabin-input').fill('11204');
    await page.locator('#muster-input').fill('B4 • Joy Theater');
    await page.getByRole('button', { name: 'Save Cabin' }).click();

    // Save overlapping bands on Fri 1/22
    await page.getByRole('button', { name: 'Save Mayday Parade to My Sets' }).click();
    await page.getByRole('button', { name: 'Save Yellowcard to My Sets' }).click();
    await page.getByRole('button', { name: 'Save The Fall of Troy to My Sets' }).click();
    await page.getByRole('button', { name: 'Save We Came As Romans to My Sets' }).click();

    // 06: Right Now Banner (live onboard at Fri 1/22 10:50 PM)
    await page.evaluate(() => window.scrollTo(0, 0));
    await snap(page, '06-right-now.png');

    // 02: Festival Lineup with saved sets & overlap warning badge
    await page.evaluate(() => window.scrollBy(0, 320));
    await snap(page, '02-lineup.png');

    // 03: Sat 1/23 Lineup with expanded Misery Loves Comedy comedian picker
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole('tab', { name: /Sat 1\/23/i }).click();
    const comedyToggle = page.getByRole('button', { name: /4 comedians/i }).first();
    await comedyToggle.scrollIntoViewIfNeeded();
    await comedyToggle.click();
    await page.getByRole('button', { name: 'Chad Goes Deep' }).first().click();
    await snap(page, '03-comedy-autograph.png');

    // Switch to My Timeline
    await page.getByRole('button', { name: /My Timeline/i }).click();

    // 05: Add Specialty Dining modal
    await page.getByRole('button', { name: /Add Dining \/ Break \/ Event/i }).click();
    await page.locator('#personal-preset').selectOption("Cagney's Steakhouse");
    await page.locator('#personal-day').selectOption('2027-01-22');
    await page.locator('#personal-start').fill('18:00');
    await page.locator('#personal-end').fill('19:15');
    await page.locator('#personal-notes').fill('Table for 2, Deck 8');
    await snap(page, '05-add-dining.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Add to Timeline' }).click();

    // Add a Break & Custom Event so Timeline is rich
    await page.getByRole('button', { name: /Add Dining \/ Break \/ Event/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Custom Event' }).click();
    await page.locator('#personal-custom-title').fill('Emo Group Photo Meetup');
    await page.locator('#personal-location').fill('Pool Deck Gazebo, Deck 16');
    await page.locator('#personal-day').selectOption('2027-01-22');
    await page.locator('#personal-start').fill('16:15');
    await page.locator('#personal-end').fill('16:45');
    await page.getByRole('dialog').getByRole('button', { name: 'Add to Timeline' }).click();

    // 04: My Timeline with #1 Pick / #2 Backup conflicts & dining
    await page.evaluate(() => window.scrollTo(0, 420));
    await snap(page, '04-timeline-conflicts.png');

    // 07: Ship Hours tab
    await page.getByRole('button', { name: /Ship Hours/i }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await snap(page, '07-ship-hours.png');

    // 08: Norwegian Joy Ship Map tab
    await page.getByRole('button', { name: /Ship Map/i }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await snap(page, '08-ship-map.png');

    // 10: Share / QR modal
    await page.getByRole('button', { name: 'Share schedule' }).click();
    await snap(page, '10-share-qr.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click();

    // 11: Display & Accessibility modal
    await page.getByRole('button', { name: 'Display and accessibility settings' }).click();
    await snap(page, '11-accessibility.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click();

    // 09: Lock Screen Wallpaper Export modal (via More menu)
    await page.getByRole('button', { name: /More tools/i }).click();
    await page.getByRole('menuitem', { name: 'Lock Screen Wallpaper' }).click();
    await snap(page, '09-wallpaper-export.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click();

    // 01: My Local Data & Privacy modal (via More menu)
    await page.getByRole('button', { name: /More tools/i }).click();
    await page.getByRole('menuitem', { name: /My Local Data/i }).click();
    await snap(page, '01-data-privacy.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click();
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
