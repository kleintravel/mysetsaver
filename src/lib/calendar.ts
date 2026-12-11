import type { FestivalCatalog, TimelineEntry } from '../types/schedule';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function addDays(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function toIcsDateTime(day: string, hhmm: string, isEnd = false, startHhmm?: string): string {
  let effectiveDay = day;
  const [h, m] = hhmm.split(':').map(Number);
  if (h < 5) {
    effectiveDay = addDays(day, 1);
  } else if (isEnd && startHhmm) {
    const [sh] = startHhmm.split(':').map(Number);
    if (sh >= 5 && h < sh) {
      effectiveDay = addDays(day, 1);
    }
  }
  return `${effectiveDay.replace(/-/g, '')}T${pad2(h)}${pad2(m)}00`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function sanitizeIcsUidPart(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned || 'item';
}

export function generateIcsCalendar(
  catalog: FestivalCatalog,
  items: TimelineEntry[],
  reminderMinutes = 15,
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//My Set Saver//END Cruise//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(catalog.festivalName)}`,
  ];

  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

  for (const item of items) {
    const dtStart = toIcsDateTime(item.day, item.startTime);
    const dtEnd = toIcsDateTime(item.day, item.endTime, true, item.startTime);
    const location = item.venueLocation ? `${item.venue} (${item.venueLocation})` : item.venue;
    const descParts = [item.subtitle, item.notes].filter(Boolean).join(' • ');

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:mysetsaver-${sanitizeIcsUidPart(item.id)}@mysetsaver.com`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcsText(item.title)}`);
    lines.push(`LOCATION:${escapeIcsText(location)}`);
    if (descParts) {
      lines.push(`DESCRIPTION:${escapeIcsText(descParts)}`);
    }
    if (reminderMinutes > 0) {
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcsText(`${item.title} starts in ${reminderMinutes} min at ${location}`)}`);
      lines.push(`TRIGGER:-PT${reminderMinutes}M`);
      lines.push('END:VALARM');
    }
    lines.push('END:VEVENT');
  }

  // Also include Port Day Last Tender / All Aboard reminders
  for (const hr of catalog.dailyHours) {
    if (hr.category !== 'port') continue;
    const noteText = `${hr.title} ${hr.notes ?? ''}`.toLowerCase();
    if (!noteText.includes('tender') && !noteText.includes('aboard') && !noteText.includes('safety')) {
      continue;
    }
    const dtStart = toIcsDateTime(hr.day, hr.startTime);
    const dtEnd = toIcsDateTime(hr.day, hr.endTime, true, hr.startTime);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:mysetsaver-port-${sanitizeIcsUidPart(hr.id)}@mysetsaver.com`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcsText(`PORT ALERT: ${hr.title}`)}`);
    lines.push(`LOCATION:${escapeIcsText(hr.location)}`);
    if (hr.notes) {
      lines.push(`DESCRIPTION:${escapeIcsText(hr.notes)}`);
    }
    lines.push('BEGIN:VALARM');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeIcsText(hr.notes || hr.title)}`);
    lines.push('TRIGGER:-PT30M');
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(icsContent: string, filename = 'mysetsaver-schedule.ics'): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
