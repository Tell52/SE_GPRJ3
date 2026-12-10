export type AttendanceCounts = { registered: number; checkedIn: number; noShow: number; pending: number; cancelled: number };
export type AttendanceItem = AttendanceCounts & {
  eventId: number; title: string; status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED'; startsAt: string; endsAt: string; ended: boolean;
};
export type EventAttendance = AttendanceItem & { serverTime: string };
export type AttendanceSummary = { serverTime: string; items: AttendanceItem[]; totals: AttendanceCounts & { events: number } };
