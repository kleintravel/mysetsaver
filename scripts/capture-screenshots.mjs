import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const URL = process.env.DEMO_URL || 'http://localhost:5175/';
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
    viewport: { width: 430, height: 932 },
    deviceScaleFactor: 2,
  });

  const page = await context.newPage();

  try {
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });

    // 02: Cabin modal
    await page.getByRole('button', { name: /Set Cabin/i }).click();
    await page.locator('#cabin-input').fill('11204');
    await snap(page, '02-cabin-modal.png');
    await page.getByRole('button', { name: 'Save Cabin' }).click();

    // 01: Lineup screen with saved overlapping bands
    await page.getByRole('button', { name: 'Save Mayday Parade to My Sets' }).click();
    await page.getByRole('button', { name: 'Save Yellowcard to My Sets' }).click();
    await page.getByRole('button', { name: 'Save The Fall of Troy to My Sets' }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await snap(page, '01-lineup.png');

    // Switch to My Timeline
    await page.getByRole('button', { name: /My Timeline/i }).click();

    // 04: Add Specialty Dining modal
    await page.getByRole('button', { name: /Add Dining \/ Break \/ Event/i }).click();
    await page.locator('#personal-preset').selectOption("Cagney's Steakhouse");
    await page.locator('#personal-day').selectOption('2027-01-22');
    await page.locator('#personal-start').fill('18:00');
    await page.locator('#personal-end').fill('19:15');
    await page.locator('#personal-notes').fill('Table for 2, Deck 8');
    await snap(page, '04-add-specialty-dining.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Add to Timeline' }).click();

    // 05: Add Break / Lunch modal
    await page.getByRole('button', { name: /Add Dining \/ Break \/ Event/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Break / Lunch' }).click();
    await page.locator('#personal-preset').selectOption('Cabin Rest / Nap');
    await page.locator('#personal-day').selectOption('2027-01-22');
    await page.locator('#personal-start').fill('15:00');
    await page.locator('#personal-end').fill('16:00');
    await page.locator('#personal-notes').fill('Recharge before sail away');
    await snap(page, '05-add-break.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Add to Timeline' }).click();

    // 06: Add Custom Event modal
    await page.getByRole('button', { name: /Add Dining \/ Break \/ Event/i }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Custom Event' }).click();
    await page.locator('#personal-custom-title').fill('Emo Group Photo Meetup');
    await page.locator('#personal-location').fill('Pool Deck Gazebo, Deck 16');
    await page.locator('#personal-day').selectOption('2027-01-22');
    await page.locator('#personal-start').fill('16:15');
    await page.locator('#personal-end').fill('16:45');
    await page.locator('#personal-notes').fill('Wear black! Hosted by FB group');
    await snap(page, '06-add-custom-event.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Add to Timeline' }).click();

    // 03: Timeline with conflicts (#1 Pick / #2 Backup), dining, break, custom event
    await page.evaluate(() => window.scrollBy(0, 420));
    await snap(page, '03-timeline-conflicts.png');

    // 07: Edit Local Time modal (on Yellowcard)
    await page.getByRole('button', { name: 'Edit Time' }).first().click();
    await snap(page, '07-edit-local-time.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click();

    // 08: Where Should I Be Right Now? simulated at Fri 1/22 10:50 PM
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole('button', { name: /Test Time/i }).click();
    await page.getByLabel('Cruise Day').selectOption('2027-01-22');
    await page.getByLabel('Phone Time').fill('22:50');
    await snap(page, '08-right-now.png');

    // 09: Ship Hours tab
    await page.getByRole('button', { name: /Ship Hours/i }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await snap(page, '09-ship-hours.png');

    // 10: Wallpaper Export modal
    await page.getByRole('button', { name: /Export phone wallpaper/i }).click();
    await snap(page, '10-wallpaper-export.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click();

    // 11: Share / QR modal
    await page.getByRole('button', { name: /Share schedule/i }).click();
    await snap(page, '11-share-qr.png');
    await page.getByRole('dialog').getByRole('button', { name: 'Close dialog' }).click();

    // 12: My Local Data & Privacy modal
    await page.getByRole('button', { name: /My local data and privacy/i }).click();
    await snap(page, '12-data-privacy.png');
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
