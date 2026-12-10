import {
  DailyHourCategorySchema,
  FestivalCatalogSchema,
  type DailyHourCategory,
  type DailyHourItem,
  type FestivalCatalog,
  type FestivalDay,
  type ScheduleEvent,
} from '../types/schedule';

export const DEFAULT_GOOGLE_SHEET_ID = '1Ifi6mGAd72Z6WopilMBq95rKfe5eQgLPktN34NvgPC0';

export const SHEET_TABS = [
  'FestivalInfo',
  'Days',
  'Events',
  'DailyHours',
  'VenuesAndDining',
] as const;

export type SheetTabName = (typeof SHEET_TABS)[number];

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch) return urlMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export function buildTabCsvUrl(spreadsheetId: string, tabName: string): string {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}`;
}

/**
 * RFC 4180 compliant CSV parser handling quoted fields, escaped quotes, and CRLF/LF.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function normalizeTime(raw: string): string | null {
  const s = raw.trim().toUpperCase();
  if (!s) return null;

  const ampmMatch = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/);
  if (ampmMatch) {
    let hour = Number(ampmMatch[1]);
    const min = Number(ampmMatch[2]);
    const period = ampmMatch[3];
    if (hour < 1 || hour > 12 || min < 0 || min > 59) return null;
    if (period === 'AM' && hour === 12) hour = 0;
    if (period === 'PM' && hour !== 12) hour += 12;
    return `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  }

  const h24Match = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (h24Match) {
    const hour = Number(h24Match[1]);
    const min = Number(h24Match[2]);
    if (hour < 0 || hour > 23 || min < 0 || min > 59) return null;
    return `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  }

  return null;
}

export function normalizeDate(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  const slashMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const month = Number(slashMatch[1]);
    const day = Number(slashMatch[2]);
    const year = Number(slashMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }
  return null;
}

function rowsToObjects(rows: string[][]): Array<Record<string, string>> {
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = (r[idx] ?? '').trim();
    });
    return obj;
  });
}

export function buildCatalogFromSheetTabs(
  tabs: Record<SheetTabName, string>,
  currentVersion = 1,
): { ok: true; catalog: FestivalCatalog } | { ok: false; error: string } {
  try {
    const infoRows = rowsToObjects(parseCsv(tabs.FestivalInfo));
    const infoMap = new Map(infoRows.map((r) => [r.key, r.value]));
    const festivalName = infoMap.get('festivalName') || "Emo's Not Dead Cruise 2026";
    const shipName = infoMap.get('shipName') || 'Norwegian Joy';

    const dayRows = rowsToObjects(parseCsv(tabs.Days));
    const days: FestivalDay[] = [];
    for (let i = 0; i < dayRows.length; i++) {
      const r = dayRows[i];
      const date = normalizeDate(r.date ?? '');
      if (!date || !r.label || !r.shortLabel) {
        return { ok: false, error: `Days tab row ${i + 2} is missing valid date/label/shortLabel.` };
      }
      days.push({
        id: r.id || `day-${i + 1}`,
        date,
        label: r.label,
        shortLabel: r.shortLabel,
        portStatus: r.portStatus || 'At Sea',
        themeNight: r.themeNight || undefined,
      });
    }

    if (days.length === 0) {
      return { ok: false, error: 'Days tab must contain at least one festival day.' };
    }

    const eventRows = rowsToObjects(parseCsv(tabs.Events));
    const events: ScheduleEvent[] = [];
    for (let i = 0; i < eventRows.length; i++) {
      const r = eventRows[i];
      if (!r.title) continue;
      const day = normalizeDate(r.day ?? '');
      const startTime = normalizeTime(r.startTime ?? '');
      const endTime = normalizeTime(r.endTime ?? '');
      if (!day || !startTime || !endTime) {
        return {
          ok: false,
          error: `Events tab row ${i + 2} ("${r.title}") has invalid day/startTime/endTime.`,
        };
      }
      const kind = r.kind === 'non-music' ? 'non-music' : 'music';
      events.push({
        id: r.id || `evt-${i + 1}`,
        kind,
        title: r.title,
        subtitle: r.subtitle || undefined,
        day,
        startTime,
        endTime,
        venue: r.venue || 'TBA',
        venueLocation: r.venueLocation || undefined,
        category: r.category || undefined,
        notes: r.notes || undefined,
      });
    }

    const hourRows = rowsToObjects(parseCsv(tabs.DailyHours));
    const dailyHours: DailyHourItem[] = [];
    for (let i = 0; i < hourRows.length; i++) {
      const r = hourRows[i];
      if (!r.title) continue;
      const day = normalizeDate(r.day ?? '');
      const startTime = normalizeTime(r.startTime ?? '');
      const endTime = normalizeTime(r.endTime ?? '');
      if (!day || !startTime || !endTime) {
        return {
          ok: false,
          error: `DailyHours tab row ${i + 2} ("${r.title}") has invalid day/startTime/endTime.`,
        };
      }
      const catParsed = DailyHourCategorySchema.safeParse(r.category || 'other');
      const category: DailyHourCategory = catParsed.success ? catParsed.data : 'other';
      dailyHours.push({
        id: r.id || `hr-${i + 1}`,
        day,
        category,
        title: r.title,
        startTime,
        endTime,
        location: r.location || 'Shipwide',
        notes: r.notes || undefined,
      });
    }

    const vdRows = rowsToObjects(parseCsv(tabs.VenuesAndDining));
    const venues: string[] = [];
    const specialtyDiningOptions: string[] = [];
    for (const r of vdRows) {
      if (!r.name) continue;
      if (r.type === 'dining') {
        if (!specialtyDiningOptions.includes(r.name)) specialtyDiningOptions.push(r.name);
      } else {
        if (!venues.includes(r.name)) venues.push(r.name);
      }
    }

    // Ensure any venue referenced in Events is also in venues list
    for (const ev of events) {
      if (ev.venue && !venues.includes(ev.venue)) venues.push(ev.venue);
    }

    const candidate: FestivalCatalog = {
      version: currentVersion + 1,
      updatedAt: new Date().toISOString(),
      festivalName,
      shipName,
      days,
      venues,
      specialtyDiningOptions,
      events,
      dailyHours,
    };

    const validated = FestivalCatalogSchema.safeParse(candidate);
    if (!validated.success) {
      return {
        ok: false,
        error: `Validation failed: ${validated.error.issues[0]?.message ?? 'Invalid schema'}`,
      };
    }

    return { ok: true, catalog: validated.data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse Google Sheet data.',
    };
  }
}

export async function fetchCatalogFromPublicSheet(
  spreadsheetUrlOrId: string,
  currentVersion = 1,
): Promise<{ ok: true; catalog: FestivalCatalog } | { ok: false; error: string }> {
  const spreadsheetId = extractSpreadsheetId(spreadsheetUrlOrId);
  if (!spreadsheetId) {
    return { ok: false, error: 'Invalid Google Sheet URL or Spreadsheet ID.' };
  }

  const entries = await Promise.all(
    SHEET_TABS.map(async (tab) => {
      const res = await fetch(buildTabCsvUrl(spreadsheetId, tab));
      if (!res.ok) {
        throw new Error(`Could not fetch "${tab}" tab (HTTP ${res.status}). Make sure the sheet is shared as "Anyone with the link → Viewer".`);
      }
      const text = await res.text();
      if (text.trimStart().startsWith('<!DOCTYPE') || text.trimStart().startsWith('<html')) {
        throw new Error(`Google returned a sign-in page for "${tab}". Set Sheet sharing to "Anyone with the link → Viewer".`);
      }
      return [tab, text] as const;
    }),
  );

  const tabs = Object.fromEntries(entries) as Record<SheetTabName, string>;
  return buildCatalogFromSheetTabs(tabs, currentVersion);
}
