import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ApiError, apiFetch } from '../api';
import { useAuth } from '../auth/AuthContext';
import { errorMessage, formatTime, type EventRecord } from './model';
import { RegisterPanel } from '../registrations/RegisterPanel';
import { RosterPanel } from '../roster/RosterPanel';
import { AttendancePanel } from '../attendance/AttendancePanel';
import './events.css';

export function EventsPage({ mine = false }: { mine?: boolean }) {
  const [items, setItems] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true); setItems([]); setError('');
    apiFetch<{ items: EventRecord[] }>(mine ? '/api/events/mine' : '/api/events')
      .then((data) => { if (active) setItems(data.items); })
      .catch((e) => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [mine]);
  return <section className="events-page">
    <h1>{mine ? 'My events' : 'Events'}</h1>
    {mine && <div className="event-actions"><Link className="event-action" to="/organizer/events/new">Create event</Link>
      <Link className="event-action" to="/organizer/attendance">Attendance summary</Link></div>}
    {loading ? <p>Loading...</p> : error ? <p role="alert" className="alert">{error}</p> : items.length === 0 ?
      <p>{mine ? 'You have not created any events yet' : 'No upcoming events'}</p> : mine ?
      <table className="event-table"><thead><tr><th>Title</th><th>Start (Bangkok)</th><th>Status</th><th>Registered / capacity</th></tr></thead>
        <tbody>{items.map((event) => <tr key={event.id}>
          <td><Link to={`/organizer/events/${event.id}`}>{event.title}</Link></td><td>{formatTime(event.startsAt)}</td>
          <td><Status event={event} /></td><td>{event.activeCount} / {event.capacity}</td>
        </tr>)}</tbody></table> :
      <div className="event-grid">{items.map((event) => <article className="event-card" key={event.id}>
        <h2><Link to={`/events/${event.id}`}>{event.title}</Link></h2>
        <p>{formatTime(event.startsAt)} (Bangkok)</p><p>{event.location}</p><Places event={event} />
      </article>)}</div>}
  </section>;
}

const STATUS_LABEL = { DRAFT: 'Draft', PUBLISHED: 'Published', CANCELLED: 'Cancelled' } as const;
function Status({ event }: { event: EventRecord }) { return <span className="role-badge">{STATUS_LABEL[event.status]}</span>; }
function Places({ event }: { event: EventRecord }) { return <p>{event.remainingPlaces > 0 ? `${event.remainingPlaces} ${event.remainingPlaces === 1 ? 'place' : 'places'} left` : 'Full'}</p>; }

export function EventDetailPage({ organizer = false }: { organizer?: boolean }) {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [checkIns, setCheckIns] = useState(0);
  const [success, setSuccess] = useState('');
  useEffect(() => {
    let active = true;
    setEvent(null); setLoading(true); setError(''); setConfirm(false); setConfirmCancel(false); setBusy(false);
    setSuccess('');
    apiFetch<EventRecord>(`/api/events/${id}`).then((data) => {
      if (!active) return;
      if (organizer && data.organizer.id !== user?.id) setError('Event not found');
      else {
        setEvent(data);
        // #45: history state survives a reload, so only confirm the save while the event is still a draft.
        if (location.state?.saved && data.status === 'DRAFT') setSuccess('Event saved as draft');
        // #52: confirm a saved edit once, then drop the flag so a reload does not repeat it (lesson from #45).
        if (location.state?.updated) { setSuccess('Event updated'); window.history.replaceState({}, ''); }
      }
    }).catch((e) => { if (active) setError(e instanceof ApiError && e.status === 404 ? 'Event not found' : errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, organizer, user?.id, location.key]);

  async function refreshEvent() {
    try { setEvent(await apiFetch<EventRecord>(`/api/events/${id}`)); } catch { /* keep the current view */ }
  }

  async function publish() {
    setBusy(true); setError(''); setSuccess('');
    try {
      setEvent(await apiFetch<EventRecord>(`/api/events/${id}/publish`, { method: 'POST' }));
      setSuccess('Event published'); setConfirm(false);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  // F-08 (#54): the API cancels the event and its ACTIVE registrations together.
  async function cancelEvent() {
    setBusy(true); setError(''); setSuccess('');
    try {
      setEvent(await apiFetch<EventRecord>(`/api/events/${id}/cancel`, { method: 'POST' }));
      setSuccess('Event cancelled'); setConfirmCancel(false);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  const owns = organizer && event?.organizer.id === user?.id;
  return <section className="events-page">
    <Link className="event-action" to={organizer ? '/organizer/events' : '/events'}>Back to {organizer ? 'My events' : 'Events'}</Link>
    {loading && <p>Loading...</p>}{error && <p role="alert" className="alert">{error}</p>}
    {event && <article className="event-card">
      <h1>{event.title}</h1><Status event={event} />
      {success && <p role="status">{success}</p>}
      <p className="event-description">{event.description}</p><p>{event.location}</p>
      <p>Start: {formatTime(event.startsAt)} (Bangkok)</p><p>End: {formatTime(event.endsAt)} (Bangkok)</p>
      {event.effectiveCutoff && <p>Registration closes: {formatTime(event.effectiveCutoff)} (Bangkok)</p>}
      <p>Organizer: {event.organizer.name}</p><Places event={event} />
      {!organizer && user?.role === 'PARTICIPANT' && event.status === 'PUBLISHED' && <RegisterPanel event={event} onFull={() => setEvent({ ...event, remainingPlaces: 0 })} onRefresh={refreshEvent} />}
      {organizer && event.organizer.id === user?.id && event.status === 'DRAFT' &&
        (confirm ? <div role="group" aria-label="Confirm publication">
          <p>Publish this event? Participants will be able to register.</p>
          <div className="event-actions"><button disabled={busy} onClick={publish}>{busy ? 'Publishing...' : 'Confirm publish'}</button>
            <button className="secondary" disabled={busy} onClick={() => setConfirm(false)}>Cancel</button></div>
        </div> : <button onClick={() => setConfirm(true)}>Publish</button>)}
      {owns && event.status === 'PUBLISHED' &&
        (confirmCancel ? <div role="group" aria-label="Confirm event cancellation">
          <p>Cancel this event? All active registrations will be cancelled.</p>
          <div className="event-actions"><button disabled={busy} onClick={cancelEvent}>{busy ? 'Cancelling...' : 'Confirm event cancellation'}</button>
            <button className="secondary" disabled={busy} onClick={() => setConfirmCancel(false)}>Keep event</button></div>
        </div> : <button className="secondary" onClick={() => setConfirmCancel(true)}>Cancel event</button>)}
      {owns && event.status !== 'CANCELLED' && <Link className="event-action" to={`/organizer/events/${event.id}/edit`}>Edit event</Link>}
      {owns && event.status !== 'DRAFT' && <AttendancePanel key={`${event.id}-${event.status}`} eventId={event.id} refreshKey={checkIns} />}
      {organizer && event.organizer.id === user?.id && <RosterPanel key={event.id} eventId={event.id} onCheckedIn={() => setCheckIns((n) => n + 1)} />}
    </article>}
  </section>;
}
