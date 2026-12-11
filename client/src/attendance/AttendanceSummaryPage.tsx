import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api';
import { errorMessage, formatTime } from '../events/model';
import type { AttendanceSummary } from './model';
import './attendance.css';

const STATUS_LABEL = { DRAFT: 'Draft', PUBLISHED: 'Published', CANCELLED: 'Cancelled' } as const;

/** F-10: attendance across the organizer's published and cancelled events, with the CSV export link. */
export function AttendanceSummaryPage() {
  const [data, setData] = useState<AttendanceSummary | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    apiFetch<AttendanceSummary>('/api/attendance/summary')
      .then((result) => { if (active) setData(result); })
      .catch((e) => { if (active) setError(errorMessage(e)); });
    return () => { active = false; };
  }, []);
  return <section className="events-page">
    <Link className="event-action" to="/organizer/events">Back to My events</Link>
    <h1>Attendance summary</h1>
    <a className="event-action" href="/api/attendance/summary.csv" download>Download CSV</a>
    {error ? <p role="alert" className="alert">{error}</p> : !data ? <p>Loading...</p> : data.items.length === 0 ?
      <p>No published events yet</p> :
      <table className="attendance-table"><caption>Attendance by event</caption>
        <thead><tr><th scope="col">Title</th><th scope="col">Start (Bangkok)</th><th scope="col">Status</th><th scope="col">Registered</th>
          <th scope="col">Checked in</th><th scope="col">No-shows</th><th scope="col">Not checked in yet</th><th scope="col">Cancelled</th></tr></thead>
        <tbody>{data.items.map((item) => <tr key={item.eventId}>
          <td data-label="Title"><Link to={`/organizer/events/${item.eventId}`}>{item.title}</Link></td>
          <td data-label="Start (Bangkok)"><time dateTime={item.startsAt}>{formatTime(item.startsAt)}</time></td>
          <td data-label="Status">{STATUS_LABEL[item.status]}</td>
          <td data-label="Registered">{item.registered}</td>
          <td data-label="Checked in">{item.checkedIn}</td>
          <td data-label="No-shows">{item.noShow}</td>
          <td data-label="Not checked in yet">{item.pending}</td>
          <td data-label="Cancelled">{item.cancelled}</td>
        </tr>)}</tbody>
        <tfoot><tr>
          <td colSpan={3}>Total ({data.totals.events} {data.totals.events === 1 ? 'event' : 'events'})</td>
          <td data-label="Registered">{data.totals.registered}</td>
          <td data-label="Checked in">{data.totals.checkedIn}</td>
          <td data-label="No-shows">{data.totals.noShow}</td>
          <td data-label="Not checked in yet">{data.totals.pending}</td>
          <td data-label="Cancelled">{data.totals.cancelled}</td>
        </tr></tfoot>
      </table>}
  </section>;
}
