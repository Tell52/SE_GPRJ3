import { Prisma } from '@prisma/client';
import { prisma } from '../db.js';
import { notFound } from '../errors.js';
import { attendanceCounts, type AttendanceTally } from './attendance-rules.js';

const eventFields = { id: true, title: true, status: true, startsAt: true, endsAt: true } as const;
type ReportEvent = Prisma.EventGetPayload<{ select: typeof eventFields }>;
const EMPTY: AttendanceTally = { active: 0, activeCheckedIn: 0, cancelled: 0 };

/** One grouped read for any number of events; uses the Registration(eventId, status) index. */
async function tallies(eventIds: number[]) {
  const result = new Map<number, AttendanceTally>();
  if (eventIds.length === 0) return result;
  const rows = await prisma.$queryRaw<{ eventId: number; active: bigint; activeCheckedIn: bigint; cancelled: bigint }[]>`
    SELECT "eventId",
      COUNT(*) FILTER (WHERE "status" = 'ACTIVE') AS "active",
      COUNT(*) FILTER (WHERE "status" = 'ACTIVE' AND "checkedInAt" IS NOT NULL) AS "activeCheckedIn",
      COUNT(*) FILTER (WHERE "status" = 'CANCELLED') AS "cancelled"
    FROM "Registration" WHERE "eventId" IN (${Prisma.join(eventIds)}) GROUP BY "eventId"`;
  for (const row of rows) {
    result.set(row.eventId, { active: Number(row.active), activeCheckedIn: Number(row.activeCheckedIn), cancelled: Number(row.cancelled) });
  }
  return result;
}

function reportItem(event: ReportEvent, tally: AttendanceTally, now: Date) {
  return {
    eventId: event.id, title: event.title, status: event.status, startsAt: event.startsAt, endsAt: event.endsAt,
    ...attendanceCounts(tally, event.endsAt, now),
  };
}
export type AttendanceItem = ReturnType<typeof reportItem>;

/** F-10: attendance of one event owned by the caller. Another organizer's event answers 404 (DEC-10). */
export async function getEventAttendance(id: number, organizerId: number) {
  const event = await prisma.event.findFirst({ where: { id, organizerId }, select: eventFields });
  if (!event) throw notFound();
  const now = new Date();
  const tally = (await tallies([event.id])).get(event.id) ?? EMPTY;
  return { ...reportItem(event, tally, now), serverTime: now };
}

/** F-10 (DEC-15): the caller's PUBLISHED and CANCELLED events by start, with totals; the CSV uses the same items. */
export async function getAttendanceSummary(organizerId: number) {
  const now = new Date();
  const events = await prisma.event.findMany({
    where: { organizerId, status: { in: ['PUBLISHED', 'CANCELLED'] } },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }], select: eventFields,
  });
  const byEvent = await tallies(events.map((event) => event.id));
  const items = events.map((event) => reportItem(event, byEvent.get(event.id) ?? EMPTY, now));
  const totals = { events: items.length, registered: 0, checkedIn: 0, noShow: 0, pending: 0, cancelled: 0 };
  for (const item of items) {
    totals.registered += item.registered; totals.checkedIn += item.checkedIn; totals.noShow += item.noShow;
    totals.pending += item.pending; totals.cancelled += item.cancelled;
  }
  return { serverTime: now, items, totals };
}
