import { describe, expect, test } from 'vitest';
import { attendanceCounts } from '../../src/services/attendance-rules.js';
import { attendanceCsv } from '../../src/services/attendance-csv.js';

// F-10 (Sprint 3): T-40 counting rule and T-41 CSV writer, docs/sprints/sprint-3/contracts.md.
describe('T-40 / AC-40, BR-12: attendance counts at the event end boundary', () => {
  const endsAt = new Date('2026-12-12T05:00:00.000Z');
  const tally = { active: 3, activeCheckedIn: 1, cancelled: 2 };

  test('end - 1 ms: unchecked ACTIVE rows are pending, not no-shows', () => {
    expect(attendanceCounts(tally, endsAt, new Date(endsAt.getTime() - 1))).toEqual({
      ended: false, registered: 3, checkedIn: 1, noShow: 0, pending: 2, cancelled: 2,
    });
  });

  test('exactly at end: the same rows become no-shows', () => {
    expect(attendanceCounts(tally, endsAt, endsAt)).toEqual({
      ended: true, registered: 3, checkedIn: 1, noShow: 2, pending: 0, cancelled: 2,
    });
  });

  test('registered always equals checked in + no-shows + pending', () => {
    for (const now of [new Date(0), endsAt, new Date(endsAt.getTime() + 86400000)]) {
      const c = attendanceCounts({ active: 7, activeCheckedIn: 4, cancelled: 0 }, endsAt, now);
      expect(c.checkedIn + c.noShow + c.pending).toBe(c.registered);
    }
  });
});

describe('T-41 / AC-41: CSV writer', () => {
  const HEADER = 'event_id,title,status,starts_at,ends_at,registered,checked_in,no_show,pending,cancelled';
  const row = (title: string) => ({
    eventId: 5, title, status: 'PUBLISHED', startsAt: new Date('2026-12-12T02:00:00.000Z'), endsAt: new Date('2026-12-12T04:00:00.000Z'),
    registered: 3, checkedIn: 1, noShow: 2, pending: 0, cancelled: 2,
  });

  test('no events: BOM and the header row only', () => {
    expect(attendanceCsv([])).toBe(`﻿${HEADER}\r\n`);
  });

  test('plain row: ISO UTC times, counts in contract order, CRLF line ends', () => {
    expect(attendanceCsv([row('Git workshop')])).toBe(
      `﻿${HEADER}\r\n5,Git workshop,PUBLISHED,2026-12-12T02:00:00.000Z,2026-12-12T04:00:00.000Z,3,1,2,0,2\r\n`);
  });

  test.each([
    ['comma and quotes', 'Workshop, "Intro" & more', '"Workshop, ""Intro"" & more"'],
    ['line break', 'Line one\nLine two', '"Line one\nLine two"'],
    ['Thai text is kept', 'อบรม Git', 'อบรม Git'],
  ])('RFC 4180 quoting: %s', (_label, title, cell) => {
    expect(attendanceCsv([row(title)]).split('\r\n')[1]).toBe(`5,${cell},PUBLISHED,2026-12-12T02:00:00.000Z,2026-12-12T04:00:00.000Z,3,1,2,0,2`);
  });

  test.each([['=SUM(1)', "'=SUM(1)"], ['+1', "'+1"], ['-1', "'-1"], ['@cmd', "'@cmd"], ['\tTab', "'\tTab"], ['=A1,B1', `"'=A1,B1"`]])(
    'formula guard: %j becomes %j', (title, cell) => {
      expect(attendanceCsv([row(title)]).split('\r\n')[1].startsWith(`5,${cell},`)).toBe(true);
    });
});
