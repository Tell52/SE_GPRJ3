import request from 'supertest';
import { PrismaClient, type User } from '@prisma/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { loadTestEnvironment } from '../helpers/test-database.js';
import { createUser, loginAs, resetTables } from '../helpers/api.js';

// F-10 attendance report, summary and CSV (Sprint 3): T-40 to T-42 in docs/sprints/sprint-3/contracts.md.
const env = loadTestEnvironment() as unknown as { DATABASE_URL: string };
process.env.DATABASE_URL = env.DATABASE_URL;
process.env.NODE_ENV = 'test';
const { createApp } = await import('../../src/app.js');
const { prisma: appPrisma } = await import('../../src/db.js');
const prisma = new PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } });
const app = createApp();

type Login = Awaited<ReturnType<typeof loginAs>>;
let owner: User; let other: User; let people: User[];
let o: Login; let q: Login; let p: Login;

const MIN = 60000;
const HOUR = 60 * MIN;
// Only Date is faked, so the server's `new Date()` is fixed while PostgreSQL and HTTP run normally.
const freezeAt = (time: Date) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(time); };

/** Times stay within the 8 h session that started at login. */
async function makeEvent(organizerId: number, title: string, startsInMs: number, status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED' = 'PUBLISHED') {
  const startsAt = new Date(Date.now() + startsInMs);
  return prisma.event.create({ data: {
    organizerId, title, location: 'CB2301', capacity: 10, status, publishedAt: status === 'DRAFT' ? null : new Date(),
    startsAt, endsAt: new Date(startsAt.getTime() + 2 * HOUR),
  } });
}
type Row = { checkedIn?: boolean; cancelledBy?: 'PARTICIPANT' | 'ORGANIZER' };
async function addRegistrations(eventId: number, rows: Row[]) {
  for (const [i, row] of rows.entries()) {
    await prisma.registration.create({ data: {
      eventId, participantId: people[i].id, status: row.cancelledBy ? 'CANCELLED' : 'ACTIVE',
      checkedInAt: row.checkedIn ? new Date() : null,
      ...(row.cancelledBy && { cancelledAt: new Date(), cancelledBy: row.cancelledBy }),
    } });
  }
}
/** AC-40 fixture: one checked in, two not checked in, one cancelled by the participant, one checked in then cancelled (DEC-14). */
const AC40_ROWS: Row[] = [{ checkedIn: true }, {}, {}, { cancelledBy: 'PARTICIPANT' }, { checkedIn: true, cancelledBy: 'PARTICIPANT' }];
async function ac40Event(title = 'Attendance workshop') {
  const event = await makeEvent(owner.id, title, HOUR / 2);
  await addRegistrations(event.id, AC40_ROWS);
  return event;
}
async function cancelledEvent(startsInMs = HOUR) {
  const event = await makeEvent(owner.id, 'Cancelled seminar', startsInMs, 'CANCELLED');
  await addRegistrations(event.id, [{ cancelledBy: 'ORGANIZER' }, { cancelledBy: 'ORGANIZER' }]);
  return event;
}
const report = (login: Login, id: number) => login.agent.get(`/api/events/${id}/attendance`);
const binary = (res: NodeJS.ReadableStream, done: (err: Error | null, body: Buffer) => void) => {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => done(null, Buffer.concat(chunks)));
};
const csv = (login: Login) => login.agent.get('/api/attendance/summary.csv').buffer(true).parse(binary);

/** Independent RFC 4180 reader for the test, so the export is not checked with its own writer. */
function parseCsv(text: string) {
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\r' && text[i + 1] === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
async function snapshot() {
  return {
    events: await prisma.event.findMany({ orderBy: { id: 'asc' } }),
    registrations: await prisma.registration.findMany({ orderBy: { id: 'asc' } }),
  };
}

beforeAll(async () => {
  await resetTables(prisma);
  owner = await createUser(prisma, 'ORGANIZER', 'att-o');
  other = await createUser(prisma, 'ORGANIZER', 'att-q');
  people = [];
  for (let i = 1; i <= 5; i++) people.push(await createUser(prisma, 'PARTICIPANT', `att-p${i}`));
  o = await loginAs(app, 'att-o@example.test');
  q = await loginAs(app, 'att-q@example.test');
  p = await loginAs(app, 'att-p1@example.test');
});
beforeEach(async () => { await prisma.registration.deleteMany(); await prisma.event.deleteMany(); });
afterEach(() => vi.useRealTimers());
afterAll(async () => { await prisma.$disconnect(); await appPrisma.$disconnect(); });

describe('T-40 / AC-40: event report and the end boundary', () => {
  test('end - 1 ms: two pending, no no-shows; the panel data matches the fixture', async () => {
    const event = await ac40Event();
    const now = new Date(event.endsAt.getTime() - 1);
    freezeAt(now);
    const response = await report(o, event.id);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      eventId: event.id, title: 'Attendance workshop', status: 'PUBLISHED',
      startsAt: event.startsAt.toISOString(), endsAt: event.endsAt.toISOString(), serverTime: now.toISOString(),
      ended: false, registered: 3, checkedIn: 1, noShow: 0, pending: 2, cancelled: 2,
    });
  });

  test('exactly at end: the two unchecked rows are no-shows', async () => {
    const event = await ac40Event();
    freezeAt(event.endsAt);
    const response = await report(o, event.id);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ ended: true, registered: 3, checkedIn: 1, noShow: 2, pending: 0, cancelled: 2 });
  });

  test('a cancelled event (F-08) reports no registered and two cancelled', async () => {
    const event = await cancelledEvent();
    const response = await report(o, event.id);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'CANCELLED', registered: 0, checkedIn: 0, noShow: 0, pending: 0, cancelled: 2 });
  });
});

describe('T-41 / AC-41: summary and CSV agree', () => {
  async function fixture() {
    const e1 = await ac40Event('=SUM(1)');
    const e2 = await makeEvent(owner.id, 'Workshop, "Intro" & more', 3 * HOUR);
    await addRegistrations(e2.id, [{}]);
    const e3 = await cancelledEvent(HOUR);
    await makeEvent(owner.id, 'Draft only', 45 * MIN, 'DRAFT');
    const e4 = await makeEvent(other.id, 'Other organizer event', HOUR);
    await addRegistrations(e4.id, [{}, {}]);
    freezeAt(e1.endsAt);
    return { e1, e2, e3, e4 };
  }

  test('summary lists only own published and cancelled events in start order with matching totals', async () => {
    const { e1, e2, e3 } = await fixture();
    const response = await o.agent.get('/api/attendance/summary');
    expect(response.status).toBe(200);
    expect(response.body.serverTime).toBe(e1.endsAt.toISOString());
    expect(response.body.items.map((i: { eventId: number }) => i.eventId)).toEqual([e1.id, e3.id, e2.id]);
    expect(response.body.items).toEqual([
      { eventId: e1.id, title: '=SUM(1)', status: 'PUBLISHED', startsAt: e1.startsAt.toISOString(), endsAt: e1.endsAt.toISOString(),
        ended: true, registered: 3, checkedIn: 1, noShow: 2, pending: 0, cancelled: 2 },
      { eventId: e3.id, title: 'Cancelled seminar', status: 'CANCELLED', startsAt: e3.startsAt.toISOString(), endsAt: e3.endsAt.toISOString(),
        ended: false, registered: 0, checkedIn: 0, noShow: 0, pending: 0, cancelled: 2 },
      { eventId: e2.id, title: 'Workshop, "Intro" & more', status: 'PUBLISHED', startsAt: e2.startsAt.toISOString(), endsAt: e2.endsAt.toISOString(),
        ended: false, registered: 1, checkedIn: 0, noShow: 0, pending: 1, cancelled: 0 },
    ]);
    expect(response.body.totals).toEqual({ events: 3, registered: 4, checkedIn: 1, noShow: 2, pending: 1, cancelled: 4 });
  });

  test('CSV has the BOM, headers and the same rows; quoted and guarded titles round-trip', async () => {
    const { e1, e2, e3 } = await fixture();
    const response = await csv(o);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(response.headers['content-disposition']).toBe('attachment; filename="attendance-summary.csv"');
    expect(response.headers['cache-control']).toBe('no-store');
    const bytes = response.body as Buffer;
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const text = bytes.subarray(3).toString('utf8');
    expect(text.endsWith('\r\n')).toBe(true);
    expect(parseCsv(text)).toEqual([
      ['event_id', 'title', 'status', 'starts_at', 'ends_at', 'registered', 'checked_in', 'no_show', 'pending', 'cancelled'],
      [String(e1.id), "'=SUM(1)", 'PUBLISHED', e1.startsAt.toISOString(), e1.endsAt.toISOString(), '3', '1', '2', '0', '2'],
      [String(e3.id), 'Cancelled seminar', 'CANCELLED', e3.startsAt.toISOString(), e3.endsAt.toISOString(), '0', '0', '0', '0', '2'],
      [String(e2.id), 'Workshop, "Intro" & more', 'PUBLISHED', e2.startsAt.toISOString(), e2.endsAt.toISOString(), '1', '0', '0', '1', '0'],
    ]);
  });

  test('an organizer with no events gets an empty summary and a header-only CSV', async () => {
    const summary = await q.agent.get('/api/attendance/summary');
    expect(summary.body).toMatchObject({ items: [], totals: { events: 0, registered: 0, checkedIn: 0, noShow: 0, pending: 0, cancelled: 0 } });
    const text = (await csv(q)).body.toString('utf8');
    expect(text).toBe('﻿event_id,title,status,starts_at,ends_at,registered,checked_in,no_show,pending,cancelled\r\n');
  });
});

describe('T-42 / AC-42: owner only and read only', () => {
  test('anonymous 401, participant 403, other organizer and missing id 404; Q sees only Q; nothing changes', async () => {
    const event = await ac40Event();
    const theirs = await makeEvent(other.id, 'Q event', HOUR);
    await addRegistrations(theirs.id, [{}]);
    const before = await snapshot();

    for (const path of [`/api/events/${event.id}/attendance`, '/api/attendance/summary', '/api/attendance/summary.csv']) {
      const anonymous = await request(app).get(path);
      expect([anonymous.status, anonymous.body.error?.code], path).toEqual([401, 'UNAUTHENTICATED']);
      const participant = await p.agent.get(path);
      expect([participant.status, participant.body.error?.code], path).toEqual([403, 'FORBIDDEN']);
    }
    const foreign = await report(q, event.id);
    expect([foreign.status, foreign.body.error.code]).toEqual([404, 'NOT_FOUND']);
    expect(foreign.body).not.toHaveProperty('registered');
    expect((await report(o, 999999)).status).toBe(404);

    const summary = await q.agent.get('/api/attendance/summary');
    expect(summary.body.items.map((i: { eventId: number }) => i.eventId)).toEqual([theirs.id]);
    const rows = parseCsv((await csv(q)).body.subarray(3).toString('utf8'));
    expect(rows.slice(1).map((r) => r[0])).toEqual([String(theirs.id)]);

    expect(await snapshot()).toEqual(before);
  });
});
