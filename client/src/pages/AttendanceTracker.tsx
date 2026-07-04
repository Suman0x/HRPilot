import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';
import type { Attendance } from '../types';

export default function AttendanceTracker() {
  const location = useLocation();
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [activeViewTab, setActiveViewTab] = useState<'daily' | 'weekly'>('daily');

  // Parse query parameter id if admin is looking at a specific employee's attendance
  const queryParams = new URLSearchParams(location.search);
  const employeeIdFilter = queryParams.get('id');

  // Fix #18: Per-page <title>
  useEffect(() => {
    document.title = 'Workforce Attendance | HRPilot';
  }, []);

  const fetchAttendance = () => {
    api.get<Attendance[]>('/attendance')
      .then((res) => {
        let logs = res.data;
        if (employeeIdFilter) {
          logs = logs.filter((l) => l.employeeId.toString() === employeeIdFilter);
        }
        setAttendances(logs);
      })
      .catch(console.error);
  };

  useEffect(() => {
    fetchAttendance();
  }, [employeeIdFilter]);

  // Calculations for Stats
  const activeToday = attendances.filter(att => {
    const today = new Date().toDateString();
    return new Date(att.date).toDateString() === today;
  }).length;

  const lateToday = attendances.filter(att => {
    const today = new Date().toDateString();
    return new Date(att.date).toDateString() === today && att.status === 'LATE';
  }).length;

  const getWorkHoursNum = (clockIn: string | null, clockOut: string | null) => {
    if (!clockIn) return 0;
    const inTime = new Date(clockIn);
    const outTime = clockOut ? new Date(clockOut) : new Date();
    return (outTime.getTime() - inTime.getTime()) / (1000 * 60 * 60);
  };

  const formatHours = (hoursNum: number) => {
    const h = Math.floor(hoursNum);
    const m = Math.round((hoursNum - h) * 60);
    return `${h}h ${m}m`;
  };

  const getOvertimeNum = (hoursNum: number) => {
    return hoursNum > 8 ? hoursNum - 8 : 0;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PRESENT': return 'bg-emerald-50 text-emerald-700 border-emerald-200/50';
      case 'LATE': return 'bg-amber-50 text-amber-700 border-amber-200/50';
      default: return 'bg-rose-50 text-rose-700 border-rose-200/50';
    }
  };

  // Calculate Average Work Hours from logs
  const validLogs = attendances.filter(att => att.clockIn && att.clockOut);
  const avgWorkHours = validLogs.length > 0
    ? validLogs.reduce((sum, att) => sum + getWorkHoursNum(att.clockIn, att.clockOut), 0) / validLogs.length
    : 8.0;

  const totalOvertime = attendances.reduce((sum, att) => sum + getOvertimeNum(getWorkHoursNum(att.clockIn, att.clockOut)), 0);

  // Grouping logic for Weekly View
  // We will group logs by the calendar week representation (e.g., Year-WeekNumber)
  const getWeekIdentifier = (dateStr: string) => {
    const date = new Date(dateStr);
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
    return `${date.getFullYear()} - Week ${weekNumber}`;
  };

  const getWeekRange = (dateStr: string) => {
    const current = new Date(dateStr);
    const first = current.getDate() - current.getDay() + 1; // Mon
    const last = first + 4; // Fri

    const mon = new Date(current.setDate(first));
    const fri = new Date(current.setDate(last));
    
    return `${mon.toLocaleDateString([], { month: 'short', day: '2-digit' })} – ${fri.toLocaleDateString([], { month: 'short', day: '2-digit', year: 'numeric' })}`;
  };

  interface WeeklyGroup {
    weekId: string;
    dateRange: string;
    logs: Attendance[];
    totalHours: number;
    totalOT: number;
    presentCount: number;
  }

  const getWeeklyGroups = (): WeeklyGroup[] => {
    const groups: Record<string, WeeklyGroup> = {};

    attendances.forEach(att => {
      const weekId = getWeekIdentifier(att.date);
      if (!groups[weekId]) {
        groups[weekId] = {
          weekId,
          dateRange: getWeekRange(att.date),
          logs: [],
          totalHours: 0,
          totalOT: 0,
          presentCount: 0,
        };
      }

      groups[weekId].logs.push(att);
      const hours = getWorkHoursNum(att.clockIn, att.clockOut);
      groups[weekId].totalHours += hours;
      groups[weekId].totalOT += getOvertimeNum(hours);
      if (att.status === 'PRESENT' || att.status === 'LATE') {
        groups[weekId].presentCount += 1;
      }
    });

    return Object.values(groups).sort((a, b) => b.weekId.localeCompare(a.weekId));
  };

  const weeklyGroups = getWeeklyGroups();

  return (
    <>
      <div className="max-w-[1440px] mx-auto p-6 space-y-6 text-sm animate-fade-in">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="text-3xl font-display font-black text-slate-900 tracking-tight">Workforce Attendance</h2>
            <p className="text-secondary mt-1">
              {employeeIdFilter ? 'Viewing filtered employee attendance records' : 'Daily punch locks and active employee work logs.'}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-white border border-slate-200 rounded-lg p-1 shadow-sm">
              <span className="px-4 py-1.5 flex items-center gap-2 rounded text-slate-700 font-bold text-xs">
                <span className="material-symbols-outlined text-[18px] text-slate-500">calendar_month</span>
                <span>{new Date().toLocaleDateString([], { month: 'long', year: 'numeric' })}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm hover:border-slate-300 transition-all">
            <div className="flex justify-between items-start mb-4">
              <span className="text-slate-500 font-label-sm text-xs font-bold uppercase tracking-wider">Active Shifts Today</span>
              <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
                <span className="material-symbols-outlined text-[20px]">person_check</span>
              </div>
            </div>
            <span className="text-3xl font-display font-black text-slate-900">{activeToday}</span>
            <div className="mt-4 flex items-center text-emerald-600 text-xs font-bold">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              <span className="ml-1">System Live</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm hover:border-slate-300 transition-all">
            <div className="flex justify-between items-start mb-4">
              <span className="text-slate-500 font-label-sm text-xs font-bold uppercase tracking-wider">Late Clock-Ins</span>
              <div className="p-2 bg-rose-50 rounded-lg text-rose-600">
                <span className="material-symbols-outlined text-[20px]">timer</span>
              </div>
            </div>
            <span className="text-3xl font-display font-black text-rose-600">{lateToday}</span>
            <div className="mt-4 flex items-center text-slate-500 text-xs font-bold">
              <span className="material-symbols-outlined text-[14px]">info</span>
              <span className="ml-1">After 09:00 AM</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm hover:border-slate-300 transition-all">
            <div className="flex justify-between items-start mb-4">
              <span className="text-slate-500 font-label-sm text-xs font-bold uppercase tracking-wider">Avg. Work Hours</span>
              <div className="p-2 bg-slate-50 rounded-lg text-slate-600">
                <span className="material-symbols-outlined text-[20px]">query_builder</span>
              </div>
            </div>
            <span className="text-3xl font-display font-black text-slate-900">{formatHours(avgWorkHours)}</span>
            <div className="mt-4 flex items-center text-slate-500 text-xs font-bold">
              <span className="material-symbols-outlined text-[14px]">check_circle</span>
              <span className="ml-1">Standard 8h base</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm hover:border-slate-300 transition-all">
            <div className="flex justify-between items-start mb-4">
              <span className="text-slate-500 font-label-sm text-xs font-bold uppercase tracking-wider">Total Overtime</span>
              <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                <span className="material-symbols-outlined text-[20px]">add_task</span>
              </div>
            </div>
            <span className="text-3xl font-display font-black text-primary">{formatHours(totalOvertime)}</span>
            <div className="mt-4 flex items-center text-slate-500 text-xs font-bold">
              <span className="material-symbols-outlined text-[14px]">layers</span>
              <span className="ml-1">Accumulated</span>
            </div>
          </div>
        </div>

        {/* Toggle Register Mode */}
        <div className="bg-slate-200/40 p-1 rounded-xl flex w-64">
          <button 
            type="button"
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeViewTab === 'daily' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-800'}`}
            onClick={() => setActiveViewTab('daily')}
          >
            Daily Register
          </button>
          <button 
            type="button"
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeViewTab === 'weekly' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-800'}`}
            onClick={() => setActiveViewTab('weekly')}
          >
            Weekly Summary
          </button>
        </div>

        {/* MODE: DAILY LOG REGISTER */}
        {activeViewTab === 'daily' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm animate-fade-in">
            <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <h3 className="font-headline-md text-base font-bold text-slate-900">Attendance Log Register</h3>
                <span className="px-2.5 py-0.5 bg-slate-200 text-slate-700 text-xs rounded-full uppercase tracking-wider font-bold">Live database</span>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold text-[10px]">
                    <th className="px-6 py-3 min-w-[280px]">Employee Details</th>
                    <th className="px-6 py-3">Work Date</th>
                    <th className="px-6 py-3">Check In</th>
                    <th className="px-6 py-3">Check Out</th>
                    <th className="px-6 py-3">Total Hours</th>
                    <th className="px-6 py-3">Overtime</th>
                    <th className="px-6 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-body-md text-slate-700">
                  {attendances.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-slate-400">No attendance logs found.</td>
                    </tr>
                  ) : (
                    attendances.map((att: Attendance) => {
                      const hoursNum = getWorkHoursNum(att.clockIn, att.clockOut);
                      const otNum = getOvertimeNum(hoursNum);
                      
                      return (
                        <tr key={att.id} className="hover:bg-slate-50/80 transition-colors group text-xs">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg border border-slate-200 overflow-hidden flex items-center justify-center font-bold text-primary bg-slate-50 shrink-0">
                                {att.employee?.avatarUrl ? (
                                  <img className="w-full h-full object-cover" alt={att.employee?.firstName} src={att.employee?.avatarUrl} />
                                ) : (
                                  `${att.employee?.firstName[0] || ''}${att.employee?.lastName[0] || ''}`
                                )}
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900 group-hover:text-primary transition-colors">
                                  {att.employee?.firstName} {att.employee?.lastName}
                                </p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">ID: EMP-{att.employee?.id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-medium">
                            {new Date(att.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: '2-digit' })}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-700">
                            {att.clockIn ? new Date(att.clockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-700">
                            {att.clockOut 
                              ? new Date(att.clockOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                              : att.clockIn ? <span className="text-emerald-600 font-bold">Active Shift</span> : '—'
                            }
                          </td>
                          <td className="px-6 py-4 font-mono text-slate-700 font-semibold">
                            {hoursNum > 0 ? formatHours(hoursNum) : '—'}
                          </td>
                          <td className="px-6 py-4 font-mono text-primary font-bold">
                            {otNum > 0 ? formatHours(otNum) : '—'}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span className={`px-3 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide ${getStatusColor(att.status)}`}>
                              {att.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODE: WEEKLY VIEW SUMMARY (PDF SPECIFICATION FEATURE) */}
        {activeViewTab === 'weekly' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm animate-fade-in">
            <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/50">
              <h3 className="font-headline-md text-base font-bold text-slate-900">Weekly Performance Report</h3>
              <p className="text-xs text-slate-500 mt-1">Aggregated statistics by work week showing active days and logged hours.</p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold text-[10px]">
                    <th className="px-6 py-3">Work Week</th>
                    <th className="px-6 py-3">Calendar Date Range</th>
                    <th className="px-6 py-3">Active Days Logged</th>
                    <th className="px-6 py-3">Total Worked Hours</th>
                    <th className="px-6 py-3 text-right">Weekly Overtime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-body-md text-slate-700">
                  {weeklyGroups.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-slate-400">No weekly records compiled yet.</td>
                    </tr>
                  ) : (
                    weeklyGroups.map((g) => (
                      <tr key={g.weekId} className="hover:bg-slate-50/50 transition-colors text-xs font-medium">
                        <td className="px-6 py-4 font-bold text-enterprise-navy">
                          {g.weekId}
                        </td>
                        <td className="px-6 py-4 text-slate-500">
                          {g.dateRange}
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-slate-700">
                          {g.presentCount} {g.presentCount === 1 ? 'day' : 'days'}
                        </td>
                        <td className="px-6 py-4 font-mono font-bold text-primary">
                          {formatHours(g.totalHours)}
                        </td>
                        <td className="px-6 py-4 text-right font-mono font-bold text-emerald-600">
                          {g.totalOT > 0 ? formatHours(g.totalOT) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
