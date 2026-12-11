import {
  buildTabCsvUrl,
  extractSpreadsheetId,
  SHEET_TABS,
  buildCatalogFromSheetTabs,
  type SheetTabName,
} from '../../../src/lib/sheetSync';
import {
  adminJsonResponse,
  checkAdminAuth,
  purgeScheduleEdgeCache,
  readBoundedText,
  type AdminEnv,
} from '../_lib/auth';

interface Env extends AdminEnv {
  GOOGLE_SHEET_ID?: string;
}

const KV_KEY = 'festival_schedule_v1';
const MAX_REQUEST_BYTES = 16 * 1024;
const MAX_CSV_BYTES = 512 * 1024;
const SHEET_FETCH_TIMEOUT_MS = 10_000;
const SPREADSHEET_ID_RE = /^[a-zA-Z0-9-_]{20,80}$/;

class SheetFetchValidationError extends Error {}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const auth = await checkAdminAuth(request, env);
  if (!auth.ok) return auth.response;

  if (!env.SCHEDULE_KV) {
    return adminJsonResponse(
      { error: 'SCHEDULE_KV namespace is not bound in Cloudflare Pages.' },
      503,
    );
  }

  const bodyResult = await readBoundedText(request, MAX_REQUEST_BYTES);
  if (!bodyResult.ok) return bodyResult.response;

  try {
    let body: { spreadsheetUrlOrId?: string } = {};
    if (bodyResult.text.trim()) {
      try {
        body = JSON.parse(bodyResult.text) as { spreadsheetUrlOrId?: string };
      } catch {
        return adminJsonResponse({ error: 'Invalid JSON payload.' }, 400);
      }
    }

    const rawSheet =
      typeof body.spreadsheetUrlOrId === 'string' && body.spreadsheetUrlOrId.trim()
        ? body.spreadsheetUrlOrId.trim()
        : env.GOOGLE_SHEET_ID || '';
    const spreadsheetId = extractSpreadsheetId(rawSheet);
    if (!spreadsheetId || !SPREADSHEET_ID_RE.test(spreadsheetId)) {
      return adminJsonResponse(
        { error: 'Provide a valid Google Sheet URL or ID (or set GOOGLE_SHEET_ID).' },
        400,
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
        const res = await fetch(buildTabCsvUrl(spreadsheetId, tab), {
          signal: AbortSignal.timeout(SHEET_FETCH_TIMEOUT_MS),
        });
        if (!res.ok) {
          throw new SheetFetchValidationError(
            `Failed to fetch "${tab}" tab (HTTP ${res.status}). Ensure Sheet sharing is "Anyone with the link → Viewer".`,
          );
        }
        const text = await res.text();
        if (new TextEncoder().encode(text).byteLength > MAX_CSV_BYTES) {
          throw new SheetFetchValidationError(
            `Google Sheet "${tab}" tab exceeds the 512 KB limit.`,
          );
        }
        if (text.trimStart().startsWith('<!DOCTYPE') || text.trimStart().startsWith('<html')) {
          throw new SheetFetchValidationError(
            `Google returned an HTML login page for "${tab}". Set Sheet sharing to "Anyone with the link → Viewer".`,
          );
        }
        return [tab, text] as const;
      }),
    );

    const tabs = Object.fromEntries(entries) as Record<SheetTabName, string>;
    const result = buildCatalogFromSheetTabs(tabs, currentVersion);
    if (!result.ok) {
      return adminJsonResponse({ error: result.error }, 400);
    }

    await env.SCHEDULE_KV.put(KV_KEY, JSON.stringify(result.catalog));
    await purgeScheduleEdgeCache(request.url);

    return adminJsonResponse({
      ok: true,
      catalog: result.catalog,
    });
  } catch (err) {
    if (err instanceof SheetFetchValidationError) {
      return adminJsonResponse({ error: err.message }, 400);
    }
    console.error('Google Sheet sync error:', err);
    return adminJsonResponse({ error: 'Failed to sync Google Sheet.' }, 500);
  }
};
