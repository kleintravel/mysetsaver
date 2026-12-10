# Deploying My Set Saver to Cloudflare Pages

## 1. Push Code to GitHub
```bash
git add .
git commit -m "feat: My Set Saver v2 for E.N.D. Cruise 2026"
git push -u origin main
```
Repository: `https://github.com/kleintravel/mysetsaver.git`

---

## 2. Create the Cloudflare Pages Project
1. Log into the **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select `kleintravel/mysetsaver`.
3. Configure build settings:
   - **Production branch**: `main`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Click **Save and Deploy**.

---

## 3. Enable Live Admin Publishing (Cloudflare KV + Passcode)
The app works out-of-the-box using `/data/schedule.json`, and adding Cloudflare KV lets you publish updates from `/admin` in seconds without redeploying.

1. In Cloudflare Dashboard → **Storage & Databases** → **KV** → **Create a namespace** named `SCHEDULE_KV`.
2. Copy the KV **Namespace ID** and paste it into `wrangler.jsonc` (optional for CLI deploys).
3. In your **Pages project** → **Settings** → **Bindings** → **Add**:
   - **Variable name**: `SCHEDULE_KV`
   - **KV namespace**: select your `SCHEDULE_KV` namespace (for both **Production** and **Preview**).
4. In **Settings** → **Environment variables** → **Add variable**:
   - **Variable name**: `ADMIN_PASSCODE`
   - **Value**: choose a strong passcode and mark **Encrypt** (Secret).
   - *(Optional)* **Variable name**: `GOOGLE_SHEET_ID` → `1Ifi6mGAd72Z6WopilMBq95rKfe5eQgLPktN34NvgPC0`
5. Trigger a **Retry deployment** so the new bindings and secret take effect.

---

## 3b. Syncing Bulk Schedule Updates from Google Sheets
Your base Google Sheet has 5 tabs: `FestivalInfo`, `Days`, `Events`, `DailyHours`, and `VenuesAndDining`.
1. Open your Google Sheet and click **Share** → set General access to **Anyone with the link → Viewer**.
2. Edit bands, non-music events, daily ship hours, venues, or specialty dining directly in the sheet (both `14:00` and `2:00 PM` formats are accepted).
3. Open `/admin` on your site, unlock with your `ADMIN_PASSCODE`, and click **Sync from Sheet** — Cloudflare validates the sheet and publishes it live to `SCHEDULE_KV`.

---

## 4. How to Use a Different Domain (or Migrate `mysetsaver.com` from Vercel)

Cloudflare Pages lets you attach **multiple custom domains** to the same Pages project at the same time — so you can test on a new domain first without touching your live `mysetsaver.com` site!

### Option A: Add a Second / Alternate Domain (Zero Impact on Current Site)
1. Open your **Cloudflare Pages** project → **Custom domains** → **Set up a custom domain**.
2. Enter your alternate domain or subdomain (for example `end2026.yourdomain.com` or `newdomain.com`).
3. **If the domain is already on Cloudflare DNS**: Cloudflare automatically adds the `CNAME` record pointing to `mysetsaver.pages.dev` and provisions an SSL certificate in ~1–2 minutes.
4. **If the domain's DNS is elsewhere** (Namecheap, GoDaddy, etc.):
   - Add a `CNAME` record at your DNS provider:
     - For a subdomain (`end2026`): `CNAME` `end2026` → `mysetsaver.pages.dev`
     - For an apex/root domain (`newdomain.com`): use CNAME flattening if supported, or transfer DNS to Cloudflare (recommended, free).
5. Your app will be live on both `mysetsaver.pages.dev` and your new domain simultaneously.

### Option B: Migrate `mysetsaver.com` from Vercel to Cloudflare Pages
1. Test everything first on `mysetsaver.pages.dev` or a staging subdomain (e.g. `beta.mysetsaver.com`).
2. In your Cloudflare Pages project → **Custom domains**, add `mysetsaver.com` and `www.mysetsaver.com`.
3. Update DNS records (remove the old Vercel `A` record `76.76.21.21` / `cname.vercel-dns.com` and point `mysetsaver.com` & `www` to `mysetsaver.pages.dev`).
4. Ensure Cloudflare **SSL/TLS** mode is set to **Full (strict)**.
