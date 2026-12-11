import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const URL = process.env.DEMO_URL || 'http://localhost:5174/';
const OUT_DIR = path.resolve('recordings');
const FINAL_FILE = path.join(OUT_DIR, 'mysetsaver-walkthrough.webm');

fs.mkdirSync(OUT_DIR, { recursive: true });

async function pause(ms = 2000) {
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

async function main() {
  const browser = await launchBrowser();
  const context = await browser.newContext({
    viewport: { width: 430, height: 932 },
    deviceScaleFactor: 2,
    recordVideo: {
      dir: OUT_DIR,
      size: { width: 430, height: 932 },
    },
  });

  const page = await context.newPage();
  const video = page.video();

  try {
    // 1. Clean start & load live app
    await page.goto(URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await pause(2200);

    // 2. Set Cabin Number
    await page.getByRole('button', { name: /Set Cabin/i }).click();
    await pause(1200);
    await page.locator('#cabin-input').pressSequentially('11204', { delay: 90 });
    await pause(1000);
    await page.getByRole('button', { name: 'Save Cabin' }).click();
    await pause(1800);

    // 3. Browse Lineup & Save overlapping sets on Fri 1/22
    await page.getByRole('button', { name: 'Save Mayday Parade to My Sets' }).click();
    await pause(1200);
    await page.getByRole('button', { name: 'Save Yellowcard to My Sets' }).click();
    await pause(1200);
    await page.getByRole('button', { name: 'Save The Fall of Troy to My Sets' }).click();
    await pause(1600);

    // 4. Open My Timeline -> Conflict-Only Priority (#1 Pick / #2 Backup)
    await page.getByRole('button', { name: /My Timeline/i }).click();
    await pause(2400);

    // Scroll slightly to center the conflict cards
    await page.evaluate(() => window.scrollBy({ top: 180, behavior: 'smooth' }));
    await pause(2000);

    // Promote The Fall of Troy to #1 Pick
    await page.getByRole('button', { name: 'Make #1 Pick' }).click();
    await pause(2600);

    // 5. Add Specialty Dining (Cagney's Steakhouse)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await pause(800);
    await page.getByRole('button', { name: /Add Dining \/ Break \/ Event/i }).click();
    await pause(1600);
    await page.locator('#personal-preset').selectOption("Cagney's Steakhouse");
    await pause(900);
    await page.locator('#personal-day').selectOption('2027-01-22');
    await page.locator('#personal-start').fill('18:00');
    await page.locator('#personal-end').fill('19:15');
    await page.locator('#personal-notes').pressSequentially('Table for 2, Deck 8', { delay: 65 });
    await pause(1800);
    await page.getByRole('button', { name: 'Add to Timeline' }).click();
    await pause(2500);

    // 6. Add Break / Lunch (Cabin Rest / Nap)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await pause(600);
    await page.getByRole('button', { name: /Add Dining \/ Break \/ Event/i }).click();
    await pause(1400);
    await page.getByRole('dialog').getByRole('button', { name: 'Break / Lunch' }).click();
    await pause(1200);
    await page.locator('#personal-preset').selectOption('Cabin Rest / Nap');
    await pause(900);
    await page.locator('#personal-day').selectOption('2027-01-22');
    await page.locator('#personal-start').fill('15:00');
    await page.locator('#personal-end').fill('16:00');
    await page.locator('#personal-notes').pressSequentially('Recharge before sail away', { delay: 65 });
    await pause(1800);
    await page.getByRole('dialog').getByRole('button', { name: 'Add to Timeline' }).click();
    await pause(2500);

    // 7. Add Custom Event (Group Photo Meetup)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await pause(600);
    await page.getByRole('button', { name: /Add Dining \/ Break \/ Event/i }).click();
    await pause(1400);
    await page.getByRole('dialog').getByRole('button', { name: 'Custom Event' }).click();
    await pause(1200);
    await page.locator('#personal-custom-title').pressSequentially('Emo Group Photo Meetup', { delay: 65 });
    await page.locator('#personal-location').pressSequentially('Pool Deck Gazebo, Deck 16', { delay: 60 });
    await page.locator('#personal-day').selectOption('2027-01-22');
    await page.locator('#personal-start').fill('16:15');
    await page.locator('#personal-end').fill('16:45');
    await page.locator('#personal-notes').pressSequentially('Wear black! Hosted by FB group', { delay: 60 });
    await pause(1800);
    await page.getByRole('dialog').getByRole('button', { name: 'Add to Timeline' }).click();
    await pause(2600);

    // 8. Simulate "Where Should I Be Right Now?" (Fri 1/22 at 10:50 PM)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await pause(1200);
    await page.getByRole('button', { name: /Test Time/i }).click();
    await pause(1100);
    await page.getByLabel('Cruise Day').selectOption('2027-01-22');
    await page.getByLabel('Phone Time').fill('22:50');
    await pause(2800);

    // 9. Open Ship Hours tab
    await page.getByRole('button', { name: /Ship Hours/i }).click();
    await pause(2000);
    await page.evaluate(() => window.scrollBy({ top: 340, behavior: 'smooth' }));
    await pause(2000);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await pause(1000);

    // 10. Open Lock Screen Wallpaper Export
    await page.getByRole('button', { name: /Export phone wallpaper/i }).click();
    await pause(2800);
    await page.locator('dialog[open]').getByRole('button', { name: 'Close dialog' }).click();
    await pause(1000);

    // 11. Open Share / QR Code modal
    await page.getByRole('button', { name: /Share schedule/i }).click();
    await pause(2400);
    await page.locator('dialog[open]').getByRole('button', { name: 'Close dialog' }).click();
    await pause(1000);

    // 12. Open My Local Data & Privacy modal
    await page.getByRole('button', { name: /My local data and privacy/i }).click();
    await pause(2400);
    await page.locator('dialog[open]').getByRole('button', { name: 'Close dialog' }).click();
    await pause(1200);
  } finally {
    await context.close();
    await browser.close();
  }

  if (video) {
    const rawPath = await video.path();
    if (fs.existsSync(FINAL_FILE)) fs.unlinkSync(FINAL_FILE);
    fs.renameSync(rawPath, FINAL_FILE);
    const sizeKb = (fs.statSync(FINAL_FILE).size / 1024).toFixed(1);
    console.log(`Saved walkthrough video: ${FINAL_FILE} (${sizeKb} KB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
