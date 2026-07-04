import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useEmployee } from '../contexts/EmployeeContext';
import { countLeaveDays, formatDateLong, getStatusColor } from '../utils/leaveUtils';
import type { LeaveRequest, LeaveBalance, Attendance } from '../types';

export default function LeaveManager() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance[]>([]);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  // Calendar states
  const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date());

  // Fix #4 & #11: Role from API context, not localStorage
  const { employee } = useEmployee();
  const currentUserRole = employee?.user?.role || 'EMPLOYEE';
  const isAdmin = currentUserRole === 'ADMIN' || currentUserRole === 'HR';

  // Fix #18: Per-page title
  useEffect(() => {
    document.title = 'Leave Manager | HRPilot';
  }, []);

  // Request leave form states
  const [leaveType, setLeaveType] = useState<'ANNUAL' | 'SICK' | 'CASUAL'>('ANNUAL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Admin approval comment state
  const [adminComments, setAdminComments] = useState<Record<number, string>>({});

  // Fix #5: Stable useCallback — no ESLint warning
  const loadLeaveData = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get<LeaveRequest[]>('/leaves'),
      api.get<LeaveBalance[]>('/leaves/balance'),
      api.get<Attendance[]>('/attendance'),
    ])
      .then(([leavesRes, balanceRes, attendanceRes]) => {
        setLeaves(leavesRes.data);
        setLeaveBalance(balanceRes.data);
        setAttendances(attendanceRes.data);
      })
      .catch((err) => {
        console.error('Leave data load error', err);
        toast.error('Failed to load leave database.');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadLeaveData();
  }, [loadLeaveData]);

  const handleRequestSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/leaves', { type: leaveType, startDate, endDate, reason });
      setIsModalOpen(false);
      setLeaveType('ANNUAL');
      setStartDate('');
      setEndDate('');
      setReason('');
      loadLeaveData();
      toast.success('Leave request submitted successfully.');
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveReject = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    const comment = adminComments[id] || '';
    try {
      await api.patch(`/leaves/${id}/status`, { status, adminComment: comment });
      // Reset comments for that ID
      setAdminComments(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      loadLeaveData();
      toast.success(`Request ${status.toLowerCase()} successfully.`);
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  // Balances from server
  const annualBalance = leaveBalance.find((b) => b.type === 'ANNUAL');
  const sickBalance = leaveBalance.find((b) => b.type === 'SICK');
  const pendingRequests = leaves.filter((l) => l.status === 'PENDING');
  const approvedCount = leaves.filter((l) => l.status === 'APPROVED').length;

  // Monthly Calendar logic
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = currentCalendarDate.getFullYear();
  const month = currentCalendarDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  // Month navigation
  const prevMonth = () => setCurrentCalendarDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentCalendarDate(new Date(year, month + 1, 1));

  // Calendar Day cell click handler for date range selection
  const handleCalendarDayClick = (day: number) => {
    const clickedDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    if (!startDate || (startDate && endDate)) {
      setStartDate(clickedDateStr);
      setEndDate('');
      toast.success(`Selected Start Date: ${clickedDateStr}`);
    } else {
      if (new Date(clickedDateStr) < new Date(startDate)) {
        setStartDate(clickedDateStr);
        setEndDate('');
        toast.success(`Selected Start Date: ${clickedDateStr}`);
      } else {
        setEndDate(clickedDateStr);
        toast.success(`Selected End Date: ${clickedDateStr}`);
      }
    }
  };

  // Helper to determine day status markers
  const getDayStatusMarkers = (day: number) => {
    const checkDate = new Date(year, month, day);
    const dateStr = checkDate.toDateString();
    
    // Check approved leave status
    const isLeave = leaves.some(l => {
      if (l.status !== 'APPROVED') return false;
      const s = new Date(l.startDate);
      const e = new Date(l.endDate);
      // Reset times to compare dates
      s.setHours(0,0,0,0);
      e.setHours(0,0,0,0);
      const c = new Date(checkDate);
      c.setHours(0,0,0,0);
      return c >= s && c <= e;
    });

    if (isLeave) {
      return { type: 'LEAVE', color: 'bg-indigo-500 text-white rounded-lg shadow-sm border border-indigo-600' };
    }

    // Check attendance
    const dayAttendance = attendances.find(att => {
      return new Date(att.date).toDateString() === dateStr;
    });

    if (dayAttendance) {
      if (dayAttendance.status === 'PRESENT') {
        return { type: 'PRESENT', markerColor: 'bg-emerald-500' };
      } else if (dayAttendance.status === 'LATE') {
        return { type: 'LATE', markerColor: 'bg-amber-500' };
      } else if (dayAttendance.status === 'ABSENT') {
        return { type: 'ABSENT', markerColor: 'bg-rose-500' };
      }
    }

    // Weekend check
    const dayOfWeek = checkDate.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return { type: 'WEEKEND' };
    }

    // Absent check (if date is in the past, no attendance logged and not weekend)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (checkDate < today) {
      return { type: 'ABSENT', markerColor: 'bg-rose-500' };
    }

    return null;
  };

  // Helper to check if a day is currently highlighted in the selected range
  const isDayHighlighted = (day: number) => {
    if (!startDate) return false;
    const c = new Date(year, month, day);
    c.setHours(0, 0, 0, 0);
    const s = new Date(startDate);
    s.setHours(0, 0, 0, 0);
    
    if (!endDate) {
      return c.getTime() === s.getTime();
    }
    
    const e = new Date(endDate);
    e.setHours(0, 0, 0, 0);
    return c >= s && c <= e;
  };

  // Generate calendar grid array
  const calendarCells = [];
  // Empty slots before first day
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push(null);
  }
  // Days of the month
  for (let i = 1; i <= daysInMonth; i++) {
    calendarCells.push(i);
  }

  // Fix #15: Loading skeleton
  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto p-6 space-y-6 animate-pulse">
        <div className="h-10 bg-slate-200 rounded-xl w-64" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-slate-200 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-8 h-64 bg-slate-200 rounded-xl" />
          <div className="col-span-4 h-64 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-[1440px] mx-auto space-y-8 p-6 text-sm animate-fade-in">

        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
          <div>
            <h1 className="font-display text-3xl font-black text-enterprise-navy mb-1">Leave Manager</h1>
            <p className="font-body-md text-secondary mt-0.5">Overview of personnel availability and time-off requests.</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-2.5 bg-primary hover:bg-primary/95 text-white rounded-lg font-bold flex items-center gap-2 hover:shadow-lg transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              Request Leave Form
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 border border-outline-variant rounded-xl shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
                <span className="material-symbols-outlined">payments</span>
              </span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">Paid Leave</span>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-on-surface">{annualBalance?.remaining ?? '—'}</span>
              <span className="text-slate-500 mb-1 text-xs">/ {annualBalance?.quota ?? '—'} days left</span>
            </div>
          </div>
          <div className="bg-white p-6 border border-outline-variant rounded-xl shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="p-2 bg-rose-50 text-rose-700 rounded-lg">
                <span className="material-symbols-outlined">medical_services</span>
              </span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">Sick Leave</span>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-on-surface">{sickBalance?.remaining ?? '—'}</span>
              <span className="text-slate-500 mb-1 text-xs">/ {sickBalance?.quota ?? '—'} days left</span>
            </div>
          </div>
          <div className="bg-white p-6 border border-outline-variant rounded-xl shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="p-2 bg-amber-50 text-amber-700 rounded-lg">
                <span className="material-symbols-outlined">pending_actions</span>
              </span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">Pending</span>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-on-surface">{pendingRequests.length}</span>
              <span className="text-slate-500 mb-1 text-xs">requests</span>
            </div>
          </div>
          <div className="bg-white p-6 border border-outline-variant rounded-xl shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <span className="p-2 bg-indigo-50 text-primary rounded-lg">
                <span className="material-symbols-outlined">event_available</span>
              </span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">Total Approved</span>
            </div>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold text-on-surface">{approvedCount}</span>
              <span className="text-slate-500 mb-1 text-xs">approved leaves</span>
            </div>
          </div>
        </div>

        {/* Leave Requests Log & Approval Queue */}
        <div className="grid grid-cols-12 gap-6">

          {/* Left Side: Main Log Table */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <div className="bg-white rounded-xl border border-outline-variant overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-headline-md text-base font-bold text-on-surface">Time Off Log</h3>
                <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-bold text-slate-500 uppercase">Realtime Database</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="px-6 py-3">Employee</th>
                      <th className="px-6 py-3">Classification</th>
                      <th className="px-6 py-3">Timeline</th>
                      <th className="px-6 py-3">Reason & comments</th>
                      <th className="px-6 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-body-md text-slate-700">
                    {leaves.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-slate-400">No time off logs found.</td>
                      </tr>
                    ) : (
                      leaves.map((l: LeaveRequest) => (
                        <tr key={l.id} className="hover:bg-slate-50/50 transition-colors text-xs">
                          <td className="px-6 py-4">
                            <p className="font-bold text-enterprise-navy">{l.employee?.firstName} {l.employee?.lastName}</p>
                            <p className="text-[10px] text-slate-400 font-medium">EMP-{l.employee?.id}</p>
                          </td>
                          <td className="px-6 py-4 font-bold text-[11px] text-primary">{l.type}</td>
                          <td className="px-6 py-4 font-medium">
                            {formatDateLong(l.startDate)} – {formatDateLong(l.endDate)}
                            <p className="text-[10px] text-slate-400 mt-0.5">({countLeaveDays(l.startDate, l.endDate)} days)</p>
                          </td>
                          <td className="px-6 py-4 max-w-xs space-y-1">
                            <p className="truncate text-slate-700 font-medium" title={l.reason || ''}>
                              {l.reason || '—'}
                            </p>
                            {l.adminComment && (
                              <p className="text-[10px] text-indigo-600 bg-indigo-50 border border-indigo-100/50 rounded-lg px-2.5 py-1">
                                <span className="font-bold uppercase text-[8px]">Admin Comment:</span> "{l.adminComment}"
                              </p>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${getStatusColor(l.status)}`}>
                              {l.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quick date range selection box */}
            <div className="bg-white border border-outline-variant rounded-xl p-6 shadow-sm">
              <h3 className="font-headline-md text-base font-bold text-on-surface mb-2">Request Time-Off Selection</h3>
              <p className="text-xs text-slate-500 mb-6">Select a date range by clicking directly on the calendar grid, then complete submission below.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-primary outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-primary outline-none focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2">Reason</label>
                  <input
                    type="text"
                    placeholder="Brief description..."
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-primary outline-none focus:bg-white"
                  />
                </div>
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  onClick={handleRequestSubmit}
                  disabled={submitting || !startDate || !endDate || reason.length < 5}
                  className="px-6 py-2.5 bg-primary hover:bg-primary/95 text-white rounded-lg font-bold text-xs shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
                <button
                  onClick={() => { setStartDate(''); setEndDate(''); setReason(''); }}
                  className="px-4 py-2.5 border border-slate-200 hover:bg-slate-50 rounded-lg font-bold text-slate-500 text-xs transition-all"
                >
                  Clear Fields
                </button>
              </div>
            </div>
          </div>

          {/* Right Side: Interactive Month Calendar & Approval Queue */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            
            {/* MONTH CALENDAR WIDGET WITH PRESENT/ABSENT MARKERS */}
            <div className="bg-white border border-outline-variant rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-bold text-slate-800 uppercase tracking-wide text-xs">Work Calendar Grid</h4>
                <div className="flex items-center gap-1.5">
                  <button onClick={prevMonth} className="p-1 hover:bg-slate-100 rounded-full" title="Previous Month">
                    <span className="material-symbols-outlined text-[18px] text-slate-600">chevron_left</span>
                  </button>
                  <span className="font-bold text-xs text-slate-800">
                    {currentCalendarDate.toLocaleDateString([], { month: 'long', year: 'numeric' })}
                  </span>
                  <button onClick={nextMonth} className="p-1 hover:bg-slate-100 rounded-full" title="Next Month">
                    <span className="material-symbols-outlined text-[18px] text-slate-600">chevron_right</span>
                  </button>
                </div>
              </div>

              {/* Weekday headers */}
              <div className="grid grid-cols-7 gap-1 text-center font-bold text-[10px] text-slate-400 mb-1 uppercase">
                <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
              </div>

              {/* Month calendar cells */}
              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((day, idx) => {
                  if (day === null) {
                    return <div key={`empty-${idx}`} className="h-10" />;
                  }

                  const info = getDayStatusMarkers(day);
                  const isHighlighted = isDayHighlighted(day);

                  let cellClasses = "h-10 relative flex flex-col items-center justify-center rounded-lg cursor-pointer transition-all border text-xs font-semibold select-none ";
                  
                  if (info?.type === 'LEAVE') {
                    cellClasses += info.color;
                  } else if (isHighlighted) {
                    cellClasses += "bg-indigo-600 text-white border-indigo-700 shadow-sm";
                  } else {
                    cellClasses += "bg-slate-50/50 border-slate-100 hover:bg-slate-100 text-slate-800";
                  }

                  return (
                    <div
                      key={`day-${day}`}
                      onClick={() => handleCalendarDayClick(day)}
                      className={cellClasses}
                    >
                      <span>{day}</span>
                      
                      {/* Render status dot marker */}
                      {info && info.type !== 'LEAVE' && info.markerColor && (
                        <span className={`w-1.5 h-1.5 rounded-full absolute bottom-1 ${info.markerColor}`} />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Calendar Legend */}
              <div className="pt-3 border-t border-slate-100 grid grid-cols-4 gap-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-tight text-center">
                <div className="flex items-center justify-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Present</span>
                </div>
                <div className="flex items-center justify-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  <span>Late</span>
                </div>
                <div className="flex items-center justify-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  <span>Absent</span>
                </div>
                <div className="flex items-center justify-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  <span>Leave</span>
                </div>
              </div>
            </div>

            {/* ADMIN/HR Approval Queue Panel */}
            {isAdmin && (
              <div className="bg-white border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h4 className="font-headline-md text-base font-bold text-on-surface">Leave Approval Queue</h4>
                  <p className="text-xs text-slate-500 mt-0.5">Approve or reject pending requests.</p>
                </div>
                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                  {pendingRequests.length === 0 ? (
                    <div className="text-center py-6 text-slate-400">
                      <span className="material-symbols-outlined text-3xl opacity-30">verified</span>
                      <p className="text-xs mt-1">All leave approvals complete!</p>
                    </div>
                  ) : (
                    pendingRequests.map((req) => (
                      <div key={req.id} className="p-4 border border-outline-variant rounded-xl bg-slate-50 space-y-3 text-xs">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold text-slate-800">{req.employee?.firstName} {req.employee?.lastName}</p>
                            <p className="text-[10px] text-slate-400">ID: EMP-{req.employee?.id} • {req.type}</p>
                          </div>
                          <span className="px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200/50 rounded font-bold text-[9px] uppercase">Pending</span>
                        </div>
                        <div className="text-[11px] text-slate-600 space-y-1">
                          <p><span className="font-bold text-slate-800">Timeline:</span> {formatDateLong(req.startDate)} – {formatDateLong(req.endDate)} ({req.startDate && req.endDate ? countLeaveDays(req.startDate, req.endDate) : 0} days)</p>
                          <p className="italic text-slate-500">"{req.reason || 'No reason provided.'}"</p>
                        </div>
                        
                        {/* Fix #8: Admin Comment box (PDF spec feature) */}
                        <div className="space-y-1.5 pt-1">
                          <label className="block text-[9px] font-bold text-slate-400 uppercase">Reviewer Comment / Remarks</label>
                          <input
                            type="text"
                            placeholder="Add approval comment..."
                            value={adminComments[req.id] || ''}
                            onChange={(e) => setAdminComments(prev => ({ ...prev, [req.id]: e.target.value }))}
                            className="w-full bg-white border border-slate-200 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-primary outline-none"
                          />
                        </div>

                        <div className="flex gap-2 pt-1.5 border-t border-slate-200/50">
                          <button
                            onClick={() => handleApproveReject(req.id, 'REJECTED')}
                            className="flex-1 py-1.5 border border-rose-200 hover:bg-rose-50 text-rose-700 rounded-lg font-bold text-[11px] transition-all"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() => handleApproveReject(req.id, 'APPROVED')}
                            className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] transition-all"
                          >
                            Approve
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* REQUEST LEAVE FORM MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-on-background/60 backdrop-blur-sm transition-all duration-300 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-xl shadow-2xl border border-outline-variant overflow-hidden">
            <div className="p-6 border-b border-surface-container flex items-center justify-between bg-slate-50 text-sm">
              <h3 className="font-headline-md text-base font-bold text-on-surface">Request Leave</h3>
              <button className="p-1.5 hover:bg-slate-200 rounded-full" onClick={() => setIsModalOpen(false)}>
                <span className="material-symbols-outlined text-slate-500">close</span>
              </button>
            </div>
            <form onSubmit={handleRequestSubmit} className="p-6 space-y-5 text-sm">
              <div>
                <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Leave Classification</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as 'ANNUAL' | 'SICK' | 'CASUAL')}
                  className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none font-medium"
                >
                  <option value="ANNUAL">Paid / Annual Leave</option>
                  <option value="SICK">Sick Leave</option>
                  <option value="CASUAL">Casual / Personal Leave</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Start Date</label>
                  <input
                    className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none"
                    type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">End Date</label>
                  <input
                    className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none"
                    type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} required
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Detailed Reason</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none resize-none font-body-md"
                  placeholder="Provide context for approval (min 5 characters)…"
                  rows={3}
                  required
                  minLength={5}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  className="flex-1 px-4 py-2.5 border border-outline-variant rounded-lg font-bold text-slate-600 hover:bg-slate-50 transition-all"
                  onClick={() => setIsModalOpen(false)}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="flex-1 px-4 py-2.5 bg-primary hover:bg-primary/95 text-white rounded-lg font-bold hover:shadow-lg transition-all disabled:opacity-60"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting…' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
