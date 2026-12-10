export type AttendanceCsvItem = {
  eventId: number; title: string; status: string; startsAt: Date; endsAt: Date;
  registered: number; checkedIn: number; noShow: number; pending: number; cancelled: number;
};

const HEADER = ['event_id', 'title', 'status', 'starts_at', 'ends_at', 'registered', 'checked_in', 'no_show', 'pending', 'cancelled'];

/** Spreadsheet formula guard: text that a spreadsheet would run as a formula gets a leading apostrophe. */
function guard(text: string) {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

/** RFC 4180: wrap a field holding a comma, quote, CR or LF in quotes and double its quotes. */
function field(value: string) {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** F-10 CSV export (contract v0.3): UTF-8 BOM, header, one CRLF-terminated row per summary item. */
export function attendanceCsv(items: AttendanceCsvItem[]) {
  const rows = items.map((item) => [
    String(item.eventId), guard(item.title), item.status, item.startsAt.toISOString(), item.endsAt.toISOString(),
    String(item.registered), String(item.checkedIn), String(item.noShow), String(item.pending), String(item.cancelled),
  ]);
  return '﻿' + [HEADER, ...rows].map((row) => row.map(field).join(',') + '\r\n').join('');
}
