import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from '../src/App';

// F-10 attendance panel and summary page (Sprint 3, T-40/T-41 UI, AC-42 hidden controls).
const organizer = { id: 1, name: 'Organizer One', email: 'org@example.test', role: 'ORGANIZER' };
const participant = { ...organizer, id: 2, role: 'PARTICIPANT' };
const event = { id: 7, title: 'Attendance workshop', description: '', location: 'Room 1', startsAt: '2099-11-20T07:00:00Z', endsAt: '2099-11-20T09:00:00Z',
  capacity: 10, activeCount: 3, remainingPlaces: 7, status: 'PUBLISHED', publishedAt: '2099-11-01T00:00:00Z', organizer: { id: 1, name: 'Organizer One' } };
const report = (over: Record<string, unknown> = {}) => ({ eventId: 7, title: event.title, status: 'PUBLISHED', startsAt: event.startsAt, endsAt: event.endsAt,
  serverTime: '2099-11-20T08:59:59.999Z', ended: false, registered: 3, checkedIn: 1, noShow: 0, pending: 2, cancelled: 2, ...over });
const rosterRow = (checkedInAt: string | null) => ({ id: 11, status: 'ACTIVE', registeredAt: '2099-11-06T01:00:00Z', checkedInAt,
  participant: { id: 3, name: 'First Participant', email: 'first@example.test' } });
const summary = {
  serverTime: '2099-11-20T09:00:00.000Z',
  items: [
    { eventId: 7, title: 'Attendance workshop', status: 'PUBLISHED', startsAt: '2099-11-20T07:00:00Z', endsAt: '2099-11-20T09:00:00Z', ended: true, registered: 3, checkedIn: 1, noShow: 2, pending: 0, cancelled: 2 },
    { eventId: 8, title: 'Workshop, "Intro" & more', status: 'CANCELLED', startsAt: '2099-11-21T07:00:00Z', endsAt: '2099-11-21T09:00:00Z', ended: false, registered: 0, checkedIn: 0, noShow: 0, pending: 0, cancelled: 2 },
  ],
  totals: { events: 2, registered: 3, checkedIn: 1, noShow: 2, pending: 0, cancelled: 4 },
};
type Reply = { status: number; body: unknown };
let routes: Record<string, Reply | (() => Promise<Reply>)>;
let calls: { url: string; init: RequestInit }[];
beforeEach(() => {
  calls = [];
  routes = {
    'GET /api/auth/me': { status: 200, body: { user: organizer, csrfToken: 'csrf' } },
    'GET /api/events/mine': { status: 200, body: { items: [event] } },
    'GET /api/events/7': { status: 200, body: event },
    'GET /api/events/7/registrations': { status: 200, body: { event: { id: 7, title: event.title, capacity: 10 }, count: 1, items: [rosterRow(null)] } },
    'GET /api/events/7/attendance': { status: 200, body: report() },
    'GET /api/attendance/summary': { status: 200, body: summary },
  };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    const route = routes[`${init.method ?? 'GET'} ${url}`];
    if (!route) throw new TypeError('Failed to fetch');
    const reply = typeof route === 'function' ? await route() : route;
    return new Response(JSON.stringify(reply.body), { status: reply.status });
  }));
});
afterEach(() => vi.unstubAllGlobals());
const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const panel = () => screen.getByRole('region', { name: 'Attendance' });
const valueOf = (term: string) => within(panel()).getByText(term, { selector: 'dt' }).nextElementSibling?.textContent;
const attendanceCalls = () => calls.filter((c) => c.url === '/api/events/7/attendance').length;

describe('T-40 (UI) / AC-40: attendance panel on the owner event page', () => {
  test('before the end: counts with "Not checked in yet" and no no-shows', async () => {
    renderAt('/organizer/events/7');
    await within(await screen.findByRole('region', { name: 'Attendance' })).findByText('Registered');
    expect(valueOf('Registered')).toBe('3');
    expect(valueOf('Checked in')).toBe('1');
    expect(valueOf('Not checked in yet')).toBe('2');
    expect(valueOf('Cancelled registrations')).toBe('2');
    expect(within(panel()).queryByText('No-shows')).not.toBeInTheDocument();
  });

  test('after the end: the unchecked registrations are shown as no-shows', async () => {
    routes['GET /api/events/7/attendance'] = { status: 200, body: report({ ended: true, serverTime: event.endsAt, noShow: 2, pending: 0 }) };
    renderAt('/organizer/events/7');
    await within(await screen.findByRole('region', { name: 'Attendance' })).findByText('No-shows');
    expect(valueOf('No-shows')).toBe('2');
    expect(within(panel()).queryByText('Not checked in yet')).not.toBeInTheDocument();
  });

  test('a check-in from the roster refreshes the panel', async () => {
    routes['POST /api/registrations/11/check-in'] = { status: 200, body: rosterRow('2099-11-20T06:30:00Z') };
    renderAt('/organizer/events/7');
    await within(await screen.findByRole('region', { name: 'Attendance' })).findByText('Registered');
    expect(attendanceCalls()).toBe(1);
    routes['GET /api/events/7/attendance'] = { status: 200, body: report({ checkedIn: 2, pending: 1 }) };
    await act(async () => fireEvent.click(await screen.findByRole('button', { name: 'Check in First Participant' })));
    await vi.waitFor(() => expect(valueOf('Checked in')).toBe('2'));
    expect(valueOf('Not checked in yet')).toBe('1');
    expect(attendanceCalls()).toBe(2);
  });

  test('a failed load shows an alert and can be retried', async () => {
    routes['GET /api/events/7/attendance'] = { status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } } };
    renderAt('/organizer/events/7');
    expect(await within(await screen.findByRole('region', { name: 'Attendance' })).findByRole('alert')).toHaveTextContent('An unexpected error occurred.');
    routes['GET /api/events/7/attendance'] = { status: 200, body: report() };
    fireEvent.click(within(panel()).getByRole('button', { name: 'Retry attendance' }));
    await vi.waitFor(() => expect(valueOf('Registered')).toBe('3'));
  });

  test.each([
    ['a draft', () => { routes['GET /api/events/7'] = { status: 200, body: { ...event, status: 'DRAFT', publishedAt: null } }; }, '/organizer/events/7'],
    ['a participant', () => { routes['GET /api/auth/me'] = { status: 200, body: { user: participant, csrfToken: 'csrf' } }; }, '/events/7'],
  ])('%s gets no panel and no attendance request', async (_label, setup, path) => {
    setup();
    renderAt(path);
    await screen.findByRole('heading', { name: event.title });
    expect(screen.queryByRole('region', { name: 'Attendance' })).not.toBeInTheDocument();
    expect(attendanceCalls()).toBe(0);
  });
});

describe('T-41 (UI) / AC-41: attendance summary page', () => {
  test('My events links to the summary: rows in order, totals row and a CSV download link', async () => {
    renderAt('/organizer/events');
    fireEvent.click(await screen.findByRole('link', { name: 'Attendance summary' }));
    expect(await screen.findByRole('heading', { name: 'Attendance summary' })).toBeInTheDocument();
    const table = await screen.findByRole('table', { name: 'Attendance by event' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent('TitleStart (Bangkok)StatusRegisteredChecked inNo-showsNot checked in yetCancelled');
    expect(rows[1]).toHaveTextContent('Attendance workshop20 Nov 2099, 14:00Published31202');
    expect(rows[2]).toHaveTextContent('Workshop, "Intro" & more21 Nov 2099, 14:00Cancelled00002');
    expect(rows[3]).toHaveTextContent('Total (2 events)31204');
    expect(within(rows[1]).getByRole('link', { name: 'Attendance workshop' })).toHaveAttribute('href', '/organizer/events/7');
    const download = screen.getByRole('link', { name: 'Download CSV' });
    expect(download).toHaveAttribute('href', '/api/attendance/summary.csv');
    expect(download).toHaveAttribute('download');
  });

  test('no events shows the empty state instead of a table', async () => {
    routes['GET /api/attendance/summary'] = { status: 200, body: { serverTime: summary.serverTime, items: [], totals: { events: 0, registered: 0, checkedIn: 0, noShow: 0, pending: 0, cancelled: 0 } } };
    renderAt('/organizer/attendance');
    expect(await screen.findByText('No published events yet')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  test('a failed load shows the server message', async () => {
    routes['GET /api/attendance/summary'] = { status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } } };
    renderAt('/organizer/attendance');
    expect(await screen.findByRole('alert')).toHaveTextContent('An unexpected error occurred.');
    expect(screen.queryByText('No published events yet')).not.toBeInTheDocument();
  });

  test('a participant cannot open the summary page and no summary request is sent', async () => {
    routes['GET /api/auth/me'] = { status: 200, body: { user: participant, csrfToken: 'csrf' } };
    renderAt('/organizer/attendance');
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Attendance summary' })).not.toBeInTheDocument();
    expect(calls.some((c) => c.url === '/api/attendance/summary')).toBe(false);
  });
});
