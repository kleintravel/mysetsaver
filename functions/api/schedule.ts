import {
  DEFAULT_GOOGLE_SHEET_ID,
  SHEET_TABS,
  buildCatalogFromSheetTabs,
  buildTabCsvUrl,
  extractSpreadsheetId,
  type SheetTabName,
} from '../../src/lib/sheetSync';

interface Env {
  SCHEDULE_KV?: KVNamespace;
  ASSETS: Fetcher;
  GOOGLE_SHEET_ID?: string;
}

const KV_KEY = 'festival_schedule_v1';
const MAX_CSV_BYTES = 512 * 1024;
const SHEET_FETCH_TIMEOUT_MS = 10_000;
const SPREADSHEET_ID_RE = /^[a-zA-Z0-9-_]{20,80}$/;

function jsonScheduleResponse(
  body: string,
  source: string,
  sMaxAgeSeconds: number,
): Response {
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=60, s-maxage=${sMaxAgeSeconds}`,
      'X-Content-Type-Options': 'nosniff',
      'X-Schedule-Source': source,
    },
  });
}

async function fetchFromGoogleSheet(
  spreadsheetId: string,
  currentVersion: number,
): Promise<string | null> {
  if (!SPREADSHEET_ID_RE.test(spreadsheetId)) return null;

  const entries = await Promise.all(
    SHEET_TABS.map(async (tab) => {
      const res = await fetch(buildTabCsvUrl(spreadsheetId, tab), {
        signal: AbortSignal.timeout(SHEET_FETCH_TIMEOUT_MS),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} on ${tab}`);
      }
      const text = await res.text();
      if (new TextEncoder().encode(text).byteLength > MAX_CSV_BYTES) {
        throw new Error(`CSV too large on ${tab}`);
      }
      if (text.trimStart().startsWith('<!DOCTYPE') || text.trimStart().startsWith('<html')) {
        throw new Error(`HTML login page returned for ${tab}`);
      }
      return [tab, text] as const;
    }),
  );

  const tabs = Object.fromEntries(entries) as Record<SheetTabName, string>;
  const result = buildCatalogFromSheetTabs(tabs, currentVersion);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return JSON.stringify(result.catalog);
}

export const onRequestGet: PagesFunction<Env> = async ({ env, request, waitUntil }) => {
  try {
    const reqUrl = new URL(request.url);
    const isManualRefresh = reqUrl.searchParams.get('refresh') === '1';
    const sMaxAge = isManualRefresh ? 60 : 300;

    const cacheStorage = caches as unknown as { default?: Cache };
    const edgeCache = cacheStorage.default;
    const baseKeyUrl = new URL('/api/schedule', request.url).toString();
    const refreshKeyUrl = `${baseKeyUrl}?refresh=1`;
    const cacheKey = new Request(isManualRefresh ? refreshKeyUrl : baseKeyUrl);

    if (edgeCache) {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        return cached;
      }
    }

    let currentVersion = 1;
    let kvFallback: string | null = null;
    if (env.SCHEDULE_KV) {
      try {
        kvFallback = await env.SCHEDULE_KV.get(KV_KEY, 'text');
        if (kvFallback) {
          const parsed = JSON.parse(kvFallback) as { version?: number };
          if (typeof parsed.version === 'number') currentVersion = parsed.version;
        }
      } catch {
        // Ignore KV read/parse errors
      }
    }

    const rawSheet = env.GOOGLE_SHEET_ID?.trim() || DEFAULT_GOOGLE_SHEET_ID;
    const spreadsheetId = extractSpreadsheetId(rawSheet) ?? DEFAULT_GOOGLE_SHEET_ID;

    let response: Response | null = null;

    try {
      const sheetJson = await fetchFromGoogleSheet(spreadsheetId, currentVersion);
      if (sheetJson) {
        if (env.SCHEDULE_KV) {
          waitUntil(env.SCHEDULE_KV.put(KV_KEY, sheetJson).catch(() => undefined));
        }
        response = jsonScheduleResponse(sheetJson, 'google-sheet', sMaxAge);
      }
    } catch (err) {
      console.error('Google Sheet fetch failed, falling back:', err);
    }

    if (!response && kvFallback) {
      response = jsonScheduleResponse(kvFallback, 'kv-fallback', 60);
    }

    if (!response) {
      const staticUrl = new URL('/data/schedule.json', request.url);
      const assetRes = await env.ASSETS.fetch(staticUrl);
      if (!assetRes.ok) {
        return new Response(JSON.stringify({ error: 'Schedule catalog not found' }), {
          status: 404,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
      const body = await assetRes.text();
      response = jsonScheduleResponse(body, 'static-fallback', 60);
    }

    if (edgeCache) {
      waitUntil(edgeCache.put(cacheKey, response.clone()));
      if (isManualRefresh) {
        waitUntil(edgeCache.put(new Request(baseKeyUrl), response.clone()));
      }
    }

    return response;
  } catch {
    return new Response(JSON.stringify({ error: 'Failed to load festival schedule' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
};
