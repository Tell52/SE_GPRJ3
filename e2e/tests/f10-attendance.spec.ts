import { writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { ApiServer } from '../support/api-server.ts';
import { expectNoOverflow, login } from '../support/journey.ts';

// F-10 (Sprint 3): summary page, CSV export and the event attendance panel at both viewports.
const api = new ApiServer();
test.beforeAll(async () => { await api.start(); });
test.afterAll(async () => { await api.stop(); });

test('F-10: organizer opens the attendance summary, exports CSV and sees the event panel', async ({ page }, info) => {
  await login(page, 'organizer1@example.test');
  await page.getByRole('link', { name: 'Attendance summary' }).click();
  await expect(page.getByRole('heading', { name: 'Attendance summary' })).toBeVisible();
  const table = page.getByRole('table', { name: 'Attendance by event' });
  await expect(table.getByRole('link', { name: 'Introduction to Git' })).toBeVisible();
  await expect(table.getByText('Workshop planning practice')).toHaveCount(0);
  await expectNoOverflow(page);
  await page.screenshot({ path: info.outputPath('summary.png'), fullPage: true });

  const summary = await (await page.request.get('/api/attendance/summary')).json();
  const download = await page.request.get('/api/attendance/summary.csv');
  expect(download.status()).toBe(200);
  expect(download.headers()['content-type']).toBe('text/csv; charset=utf-8');
  const bytes = await download.body();
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const lines = bytes.subarray(3).toString('utf8').trimEnd().split('\r\n');
  expect(lines[0]).toBe('event_id,title,status,starts_at,ends_at,registered,checked_in,no_show,pending,cancelled');
  expect(lines).toHaveLength(summary.items.length + 1);
  await writeFile(info.outputPath('attendance-summary.csv'), bytes);

  await table.getByRole('link', { name: 'Introduction to Git' }).click();
  const panel = page.getByRole('region', { name: 'Attendance' });
  await expect(panel.getByText('Registered', { exact: true })).toBeVisible();
  await expect(panel.getByText('Cancelled registrations')).toBeVisible();
  await expectNoOverflow(page);
  await page.screenshot({ path: info.outputPath('event-panel.png'), fullPage: true });
});
