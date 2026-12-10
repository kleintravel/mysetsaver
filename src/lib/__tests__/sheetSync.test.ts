import { describe, expect, it } from 'vitest';
import {
  buildCatalogFromSheetTabs,
  extractSpreadsheetId,
  normalizeDate,
  normalizeTime,
  parseCsv,
} from '../sheetSync';

describe('Google Sheet sync helpers', () => {
  it('extracts spreadsheet ID from full URL or raw ID', () => {
    expect(
      extractSpreadsheetId(
        'https://docs.google.com/spreadsheets/d/1Ifi6mGAd72Z6WopilMBq95rKfe5eQgLPktN34NvgPC0/edit#gid=0',
      ),
    ).toBe('1Ifi6mGAd72Z6WopilMBq95rKfe5eQgLPktN34NvgPC0');
    expect(extractSpreadsheetId('1Ifi6mGAd72Z6WopilMBq95rKfe5eQgLPktN34NvgPC0')).toBe(
      '1Ifi6mGAd72Z6WopilMBq95rKfe5eQgLPktN34NvgPC0',
    );
    expect(extractSpreadsheetId('short')).toBeNull();
  });

  it('parses RFC 4180 CSV with quoted commas and escaped quotes', () => {
    const csv = 'title,subtitle\n"Dashboard, Confessional","""Acoustic"" Set"\nYellowcard,Main';
    expect(parseCsv(csv)).toEqual([
      ['title', 'subtitle'],
      ['Dashboard, Confessional', '"Acoustic" Set'],
      ['Yellowcard', 'Main'],
    ]);
  });

  it('normalizes 12h and 24h times and dates', () => {
    expect(normalizeTime('8:30 PM')).toBe('20:30');
    expect(normalizeTime('12:15 AM')).toBe('00:15');
    expect(normalizeTime('9:05')).toBe('09:05');
    expect(normalizeTime('23:45')).toBe('23:45');
    expect(normalizeDate('1/22/2026')).toBe('2026-01-22');
    expect(normalizeDate('2026-01-23')).toBe('2026-01-23');
  });

  it('builds and validates a complete FestivalCatalog from 5 sheet CSV tabs', () => {
    const res = buildCatalogFromSheetTabs(
      {
        FestivalInfo: 'key,value\nfestivalName,E.N.D. 2026\nshipName,Norwegian Joy',
        Days: 'id,date,label,shortLabel,portStatus,themeNight\nd1,1/22/2026,Fri Jan 22,Fri 1/22,Miami,Kickoff',
        Events:
          'id,kind,title,subtitle,day,startTime,endTime,venue,venueLocation,category,notes\ne1,music,The Used,,2026-01-22,9:00 PM,10:15 PM,Joy Theater,Deck 7,,',
        DailyHours:
          'id,day,category,title,startTime,endTime,location,notes\nh1,2026-01-22,merch,Merch Store,1:00 PM,10:00 PM,Deck 8,',
        VenuesAndDining: 'type,name\nvenue,Joy Theater\ndining,Le Bistro',
      },
      2,
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.catalog.version).toBe(3);
      expect(res.catalog.events[0].startTime).toBe('21:00');
      expect(res.catalog.dailyHours[0].startTime).toBe('13:00');
      expect(res.catalog.specialtyDiningOptions).toEqual(['Le Bistro']);
    }
  });
});
