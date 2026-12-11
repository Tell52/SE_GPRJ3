import { Router } from 'express';
import { requireRole, requireSession } from '../middleware/auth.js';
import { getAttendanceSummary } from '../services/attendance.js';
import { attendanceCsv } from '../services/attendance-csv.js';

/** F-10: read-only attendance summary and its CSV export, Organizers only, own events only. */
export const attendanceRouter = Router();
attendanceRouter.use(requireSession, requireRole('ORGANIZER'));
attendanceRouter.get('/summary', async (req, res) => { res.json(await getAttendanceSummary(req.user!.id)); });
attendanceRouter.get('/summary.csv', async (req, res) => {
  const { items } = await getAttendanceSummary(req.user!.id);
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="attendance-summary.csv"',
    'Cache-Control': 'no-store',
  });
  res.send(Buffer.from(attendanceCsv(items), 'utf8'));
});
