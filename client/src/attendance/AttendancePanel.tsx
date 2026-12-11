import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { errorMessage, formatTime } from '../events/model';
import type { EventAttendance } from './model';
import './attendance.css';

/** F-10: attendance of one owned event. `refreshKey` changes after a check-in so the counts reload. */
export function AttendancePanel({ eventId, refreshKey = 0 }: { eventId: number; refreshKey?: number }) {
  const [data, setData] = useState<EventAttendance | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    apiFetch<EventAttendance>(`/api/events/${eventId}/attendance`)
      .then((result) => { if (active) setData(result); })
      .catch((e) => { if (active) { setData(null); setError(errorMessage(e)); } });
    return () => { active = false; };
  }, [eventId, refreshKey, attempt]);
  return <section className="attendance-panel" aria-labelledby="attendance-heading">
    <h2 id="attendance-heading">Attendance</h2>
    {error ? <>
      <p role="alert" className="alert">{error}</p>
      <button className="secondary" onClick={() => setAttempt(attempt + 1)}>Retry attendance</button>
    </> : !data ? <p>Loading attendance...</p> : <>
      <dl className="attendance-counts">
        <div><dt>Registered</dt><dd>{data.registered}</dd></div>
        <div><dt>Checked in</dt><dd>{data.checkedIn}</dd></div>
        {data.ended
          ? <div><dt>No-shows</dt><dd>{data.noShow}</dd></div>
          : <div><dt>Not checked in yet</dt><dd>{data.pending}</dd></div>}
        <div><dt>Cancelled registrations</dt><dd>{data.cancelled}</dd></div>
      </dl>
      <p>{data.ended ? 'The event has ended: active registrations without a check-in are no-shows.'
        : `No-shows are counted from the event end, ${formatTime(data.endsAt)} (Bangkok).`}</p>
    </>}
  </section>;
}
