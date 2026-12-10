/** Registration totals for one event, read from the database: ACTIVE, ACTIVE with a check-in, CANCELLED. */
export type AttendanceTally = { active: number; activeCheckedIn: number; cancelled: number };

/**
 * F-10 (BR-12, DEC-14): only ACTIVE registrations count as registered. An ACTIVE registration without a
 * check-in is pending before the event end and a no-show from the end on (server time >= end, the same
 * half-open end as the F-09 window). A registration cancelled after its check-in counts as cancelled.
 */
export function attendanceCounts({ active, activeCheckedIn, cancelled }: AttendanceTally, endsAt: Date, now: Date) {
  const ended = now.getTime() >= endsAt.getTime();
  const notCheckedIn = active - activeCheckedIn;
  return {
    ended, registered: active, checkedIn: activeCheckedIn,
    noShow: ended ? notCheckedIn : 0, pending: ended ? 0 : notCheckedIn, cancelled,
  };
}
