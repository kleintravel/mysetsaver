import {
  buildTabCsvUrl,
  extractSpreadsheetId,
  SHEET_TABS,
  buildCatalogFromSheetTabs,
  type SheetTabName,
} from '../../../src/lib/sheetSync';

interface Env {
  SCHEDULE_KV?: KVNamespace;
  ADMIN_PASSCODE?: string;
  GOOGLE_SHEET_ID?: string;
}

const KV_KEY = 'festival_schedule_v1';

async function timingSafePasscodeCheck(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.ADMIN_PASSCODE) {
    return Response.json(
      { error: 'ADMIN_PASSCODE is not configured on the server.' },
      { status: 503 },
    );
  }
  const provided = request.headers.get('X-Admin-Passcode') ?? '';
  if (!provided || !(await timingSafePasscodeCheck(provided, env.ADMIN_PASSCODE))) {
    return Response.json({ error: 'Invalid admin passcode.' }, { status: 401 });
  }

  if (!env.SCHEDULE_KV) {
    return Response.json(
      { error: 'SCHEDULE_KV namespace is not bound in Cloudflare Pages.' },
      { status: 503 },
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      spreadsheetUrlOrId?: string;
    };
    const rawSheet = body.spreadsheetUrlOrId?.trim() || env.GOOGLE_SHEET_ID || '';
    const spreadsheetId = extractSpreadsheetId(rawSheet);
    if (!spreadsheetId) {
      return Response.json(
        { error: 'Provide a valid Google Sheet URL or ID (or set GOOGLE_SHEET_ID).' },
        { status: 400 },
      );
    }

    let currentVersion = 1;
    const existingRaw = await env.SCHEDULE_KV.get(KV_KEY, 'text');
    if (existingRaw) {
      try {
        const existing = JSON.parse(existingRaw) as { version?: number };
        if (typeof existing.version === 'number') currentVersion = existing.version;
      } catch {
        // Ignore corrupt previous version
      }
    }

    const entries = await Promise.all(
      SHEET_TABS.map(async (tab) => {
        const res = await fetch(buildTabCsvUrl(spreadsheetId, tab));
        if (!res.ok) {
          throw new Error(
            `Failed to fetch "${tab}" tab (HTTP ${res.status}). Ensure Sheet sharing is "Anyone with the link → Viewer".`,
          );
        }
        const text = await res.text();
        if (text.trimStart().startsWith('<!DOCTYPE') || text.trimStart().startsWith('<html')) {
          throw new Error(
            `Google returned an HTML login page for "${tab}". Set Sheet sharing to "Anyone with the link → Viewer".`,
          );
        }
        return [tab, text] as const;
      }),
    );

    const tabs = Object.fromEntries(entries) as Record<SheetTabName, string>;
    const result = buildCatalogFromSheetTabs(tabs, currentVersion);
    if (!result.ok) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    await env.SCHEDULE_KV.put(KV_KEY, JSON.stringify(result.catalog));

    return Response.json({
      ok: true,
      catalog: result.catalog,
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Google Sheet sync failed.' },
      { status: 500 },
    );
  }
};
