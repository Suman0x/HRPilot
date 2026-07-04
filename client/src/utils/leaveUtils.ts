// Fix #14: Shared leave utility functions — eliminates duplication across Dashboard and LeaveManager

import type { LeaveRequest } from '../types';

/** Count calendar days between two date strings (inclusive) */
export function countLeaveDays(start: string, end: string): number {
  const s = new Date(start);
  const e = new Date(end);
  return Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

/** Sum approved days for a given leave type from an array of leave requests */
export function approvedDays(leaves: LeaveRequest[], type: LeaveRequest['type']): number {
  return leaves
    .filter((l) => l.status === 'APPROVED' && l.type === type)
    .reduce((sum, l) => sum + countLeaveDays(l.startDate, l.endDate), 0);
}

/** Format a date string to a readable short date like "Jul 04" */
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString([], { month: 'short', day: '2-digit' });
}

/** Format a date string to a readable long date like "Jul 04, 2026" */
export function formatDateLong(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString([], { year: 'numeric', month: 'short', day: '2-digit' });
}

/** Return Tailwind classes for a leave/attendance status badge */
export function getStatusColor(status: string): string {
  switch (status) {
    case 'APPROVED':
    case 'PRESENT':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/50';
    case 'REJECTED':
    case 'ABSENT':
      return 'bg-rose-50 text-rose-700 border-rose-200/50';
    case 'LATE':
      return 'bg-amber-50 text-amber-700 border-amber-200/50';
    default:
      return 'bg-amber-50 text-amber-700 border-amber-200/50';
  }
}

/** Calculate hours between a clockIn and clockOut string */
export function getWorkHours(clockIn: string, clockOut: string | null): string {
  if (!clockIn) return '—';
  const inTime = new Date(clockIn);
  const outTime = clockOut ? new Date(clockOut) : new Date();
  const diffMs = outTime.getTime() - inTime.getTime();
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${diffHrs}h ${diffMins}m`;
}
