import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useEmployee } from '../contexts/EmployeeContext';
import { getWorkHours, getStatusColor } from '../utils/leaveUtils';
import type { Attendance, LeaveRequest, ClockStatus, LeaveBalance, Employee } from '../types';

export default function Dashboard() {
  const navigate = useNavigate();
  // Logged-in user's employee profile
  const { employee: loggedInEmployee, loading: employeeLoading } = useEmployee();

  // Switched employee states (for Admin/HR switching view)
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [activeEmployee, setActiveEmployee] = useState<Employee | null>(null);
  const [employeesList, setEmployeesList] = useState<Employee[]>([]);

  const [clockStatus, setClockStatus] = useState<ClockStatus>({ isClockedIn: false, attendance: null });
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [timeStr, setTimeStr] = useState('');

  // Fix #18: Per-page <title>
  useEffect(() => {
    document.title = 'Dashboard | HRPilot';
  }, []);

  // Clock tick
  useEffect(() => {
    const update = () => setTimeStr(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  // Check if logged-in user is Admin or HR
  const isAdminOrHr = loggedInEmployee?.user?.role === 'ADMIN' || loggedInEmployee?.user?.role === 'HR';

  // Load employee list for switcher
  useEffect(() => {
    if (isAdminOrHr) {
      api.get<Employee[]>('/employees')
        .then(res => setEmployeesList(res.data))
        .catch(console.error);
    }
  }, [isAdminOrHr]);

  // Set activeEmployee based on selector choice
  useEffect(() => {
    if (selectedEmployeeId) {
      const matched = employeesList.find(e => e.id.toString() === selectedEmployeeId);
      if (matched) {
        setActiveEmployee(matched);
      } else {
        api.get<Employee>(`/employees/${selectedEmployeeId}`)
          .then(res => setActiveEmployee(res.data))
          .catch(console.error);
      }
    } else {
      setActiveEmployee(loggedInEmployee);
    }
  }, [selectedEmployeeId, loggedInEmployee, employeesList]);

  // Fix #5: loadDashboardData wrapped in useCallback for stable reference
  const loadDashboardData = useCallback(() => {
    setPageLoading(true);
    
    const statusUrl = selectedEmployeeId ? `/attendance/status?employeeId=${selectedEmployeeId}` : '/attendance/status';
    const balanceUrl = selectedEmployeeId ? `/leaves/balance?employeeId=${selectedEmployeeId}` : '/leaves/balance';

    Promise.all([
      api.get<ClockStatus>(statusUrl),
      api.get<Attendance[]>('/attendance'),
      api.get<LeaveRequest[]>('/leaves'),
      api.get<LeaveBalance[]>(balanceUrl),
    ])
      .then(([statusRes, attRes, leavesRes, balanceRes]) => {
        setClockStatus(statusRes.data);
        
        let atts = attRes.data;
        let lvs = leavesRes.data;
        
        if (selectedEmployeeId) {
          atts = atts.filter(a => a.employeeId === parseInt(selectedEmployeeId));
          lvs = lvs.filter(l => l.employeeId === parseInt(selectedEmployeeId));
        }

        setAttendances(atts.slice(0, 3));
        setLeaves(lvs.slice(0, 3));
        setLeaveBalance(balanceRes.data);
      })
      .catch((err) => {
        console.error('Dashboard load error', err);
        toast.error('Failed to load dashboard data.');
      })
      .finally(() => setPageLoading(false));
  }, [selectedEmployeeId]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleClockToggle = async () => {
    // You cannot punch the clock on behalf of someone else
    if (selectedEmployeeId) {
      toast.error('Cannot modify clock status for another employee.');
      return;
    }

    try {
      if (clockStatus.isClockedIn) {
        await api.post('/attendance/clock-out');
        toast.success('Clocked out successfully.');
      } else {
        await api.post('/attendance/clock-in');
        toast.success('Clocked in! Have a productive day.');
      }
      loadDashboardData();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Action failed.';
      const apiErr = err as { response?: { data?: { message?: string } } };
      toast.error(apiErr.response?.data?.message || message);
    }
  };

  const defaultAvatar = "https://lh3.googleusercontent.com/aida-public/AB6AXuDNpu1GcIvF3EfHIq07y-jfSf8GZZhw5arFxImbKZQudMyFtsJ_3zMFcjQlC0An5e4IdL9gN-aiB8PWIeDQ202HeStddya42HiPzJx5ENiVyBPl1l2fEvSlxhH2MYmWg83jjxz14OzTiEl3KuWkAHydVrhFtetAsC4nprhYCq1pb9E-d9nRmx2S8OqsaRuWDKCgb9oA1xsKrb-N6u5bk-EJSrZXevPGeM-zPw6xLn8K76Sj8aqAdtWMGW0uuWR7TryFKZwYpeJKEc4";

  // Derive balance values from response
  const annualBalance = leaveBalance.find((b) => b.type === 'ANNUAL');
  const sickBalance = leaveBalance.find((b) => b.type === 'SICK');

  if (pageLoading || employeeLoading) {
    return (
      <div className="max-w-[1400px] mx-auto p-6 space-y-8 animate-pulse">
        <div className="h-10 bg-slate-200 rounded-xl w-64" />
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-8 h-48 bg-slate-200 rounded-2xl" />
          <div className="col-span-12 lg:col-span-4 h-48 bg-slate-200 rounded-2xl" />
          <div className="col-span-12 lg:col-span-4 h-48 bg-slate-200 rounded-2xl" />
          <div className="col-span-12 lg:col-span-4 h-48 bg-slate-200 rounded-2xl" />
          <div className="col-span-12 lg:col-span-4 h-48 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Impersonation bar */}
      {isAdminOrHr && (
        <div className="bg-blue-50/50 border-b border-blue-100/50 px-8 py-2.5 flex items-center justify-between text-xs text-slate-700 animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[18px]">group</span>
            <span className="font-bold uppercase tracking-wider text-[10px] text-primary">Switch Employee Dashboard:</span>
            <select
              value={selectedEmployeeId}
              onChange={e => setSelectedEmployeeId(e.target.value)}
              className="bg-white border border-slate-200 rounded px-2.5 py-1 focus:ring-1 focus:ring-primary outline-none font-semibold cursor-pointer"
            >
              <option value="">My Dashboard ({loggedInEmployee?.firstName})</option>
              {employeesList
                .filter(e => e.id !== loggedInEmployee?.id)
                .map(e => (
                  <option key={e.id} value={e.id}>{e.firstName} {e.lastName} (EMP-{e.id})</option>
                ))
              }
            </select>
          </div>
          {selectedEmployeeId && (
            <button
              onClick={() => setSelectedEmployeeId('')}
              className="text-primary font-bold hover:underline flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">restart_alt</span>
              Reset to Me
            </button>
          )}
        </div>
      )}

      <div className="max-w-[1400px] mx-auto space-y-8 p-6">
        {/* Top Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-black text-on-surface tracking-tight">
              {selectedEmployeeId ? 'Viewing Dashboard:' : 'Good Morning,'} {activeEmployee?.firstName || 'Employee'}
            </h1>
            <p className="font-body-md text-slate-500 flex items-center gap-2 text-sm">
              <span className="material-symbols-outlined text-[18px]">calendar_month</span>
              {new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-2xl border border-outline-variant shadow-sm text-sm">
            <div className={`w-2.5 h-2.5 rounded-full ${clockStatus.isClockedIn ? 'bg-emerald-500 animate-pulse' : 'bg-rose-400'}`} />
            <span className="text-on-surface font-label-md">
              Status: <span className="font-bold text-primary">{clockStatus.isClockedIn ? 'Active Shift' : 'Off-Clock'}</span>
            </span>
          </div>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-12 gap-6">

          {/* Main Attendance Card */}
          <section className="col-span-12 lg:col-span-8 bg-white border border-outline-variant p-8 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] relative overflow-hidden group">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 relative z-10">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100">
                    <span className="material-symbols-outlined text-primary">schedule</span>
                  </div>
                  <h3 className="font-headline-md text-lg font-bold">Punch Attendance Clock</h3>
                </div>
                <div className="flex items-baseline gap-4">
                  <span className="font-display text-5xl font-bold tabular-nums tracking-tighter text-enterprise-navy">
                    {timeStr}
                  </span>
                  <div className={`px-3 py-1 rounded-full border flex items-center gap-2 ${clockStatus.isClockedIn ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${clockStatus.isClockedIn ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                    <span className="font-label-sm text-[10px] font-bold uppercase tracking-wider">
                      {clockStatus.isClockedIn ? 'Shift Active' : 'Off Duty'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <div className="flex flex-col">
                    <span className="text-[11px] text-on-surface-variant uppercase font-bold tracking-wider">Standard Hours</span>
                    <span className="text-body-md font-medium text-slate-700">09:00 AM - 06:00 PM</span>
                  </div>
                  <div className="w-px h-8 bg-slate-100" />
                  <div className="flex flex-col">
                    <span className="text-[11px] text-on-surface-variant uppercase font-bold tracking-wider">Shift Duration</span>
                    <span className="text-body-md font-medium text-slate-700">
                      {clockStatus.isClockedIn && clockStatus.attendance?.clockIn
                        ? getWorkHours(clockStatus.attendance.clockIn, null)
                        : '0h 0m'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4 w-full md:w-64">
                <button
                  onClick={handleClockToggle}
                  disabled={!!selectedEmployeeId}
                  title={selectedEmployeeId ? 'Cannot punch clock for another employee' : ''}
                  className={`h-20 rounded-2xl font-headline-md text-lg font-bold flex items-center justify-center gap-4 shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${clockStatus.isClockedIn ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/10' : 'bg-primary hover:bg-primary/95 text-white shadow-primary/25'}`}
                >
                  <span className="material-symbols-outlined text-[28px]">
                    {clockStatus.isClockedIn ? 'logout' : 'login'}
                  </span>
                  <span>{clockStatus.isClockedIn ? 'Check Out' : 'Check In'}</span>
                </button>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex items-center justify-center gap-3 text-sm">
                  <span className="material-symbols-outlined text-slate-400 text-[18px]">history</span>
                  <p className="text-on-surface-variant font-label-sm">
                    {clockStatus.isClockedIn && clockStatus.attendance?.clockIn ? (
                      <>Checked in at <span className="font-bold text-on-surface">{new Date(clockStatus.attendance.clockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></>
                    ) : (
                      'No active shift for today'
                    )}
                  </p>
                </div>
              </div>
            </div>
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl opacity-50" />
          </section>

          {/* Quick Profile Summary */}
          <section className="col-span-12 md:col-span-6 lg:col-span-4 bg-white border border-outline-variant p-6 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between">
            <div className="flex items-start justify-between mb-8">
              <div className="flex gap-4 items-center">
                <div className="w-16 h-16 rounded-2xl overflow-hidden ring-4 ring-slate-50 border border-outline-variant">
                  <img alt="Employee Avatar" className="w-full h-full object-cover" src={activeEmployee?.avatarUrl || defaultAvatar} />
                </div>
                <div>
                  <h4 className="font-headline-md text-base font-bold text-enterprise-navy">
                    {activeEmployee ? `${activeEmployee.firstName} ${activeEmployee.lastName}` : '—'}
                  </h4>
                  <p className="text-on-surface-variant font-label-md text-xs mt-0.5">{activeEmployee?.position || '—'}</p>
                </div>
              </div>
            </div>
            <div className="space-y-4 mb-8 text-sm">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-slate-400 text-[20px]">corporate_fare</span>
                  <span className="text-on-surface-variant font-body-md">Department</span>
                </div>
                <span className="font-label-md font-bold text-slate-800">{activeEmployee?.department || '—'}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-slate-400 text-[20px]">badge</span>
                  <span className="text-on-surface-variant font-body-md">Employee ID</span>
                </div>
                <span className="font-label-md font-bold text-slate-800">{activeEmployee ? `EMP-${activeEmployee.id}` : '—'}</span>
              </div>
            </div>
            <button
              onClick={() => navigate(`/profile${selectedEmployeeId ? `?id=${selectedEmployeeId}` : ''}`)}
              className="w-full py-3 border border-outline-variant hover:bg-slate-50 rounded-xl font-label-md text-sm font-semibold text-on-surface transition-colors flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">person</span>
              <span>View Full Profile</span>
            </button>
          </section>

          {/* Leave Balance Section */}
          <section className="col-span-12 md:col-span-6 lg:col-span-4 bg-white border border-outline-variant p-6 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between mb-6">
              <h4 className="font-headline-md text-base font-bold text-enterprise-navy">Leave Balance</h4>
              <span className="material-symbols-outlined text-primary/40">event_note</span>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100 group hover:border-primary/30 transition-all">
                <span className="font-label-sm text-[10px] text-indigo-600 font-bold uppercase tracking-wider">Annual Leave</span>
                <div className="flex items-baseline gap-1 mt-1">
                  <p className="font-display text-3xl font-black text-primary">{annualBalance?.remaining ?? '—'}</p>
                  <span className="text-primary/60 text-xs">Days</span>
                </div>
                <div className="mt-3 w-full bg-indigo-100 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-primary h-full transition-all duration-300"
                    style={{ width: annualBalance ? `${(annualBalance.remaining / annualBalance.quota) * 100}%` : '0%' }}
                  />
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="font-label-sm text-[10px] text-slate-500 font-bold uppercase tracking-wider">Sick Leave</span>
                <div className="flex items-baseline gap-1 mt-1">
                  <p className="font-display text-3xl font-black text-on-surface">{sickBalance?.remaining ?? '—'}</p>
                  <span className="text-slate-400 text-xs">Days</span>
                </div>
                <div className="mt-3 w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-slate-400 h-full transition-all duration-300"
                    style={{ width: sickBalance ? `${(sickBalance.remaining / sickBalance.quota) * 100}%` : '0%' }}
                  />
                </div>
              </div>
            </div>
            <button
              onClick={() => navigate('/leave')}
              className="w-full py-3.5 bg-enterprise-navy hover:bg-slate-800 text-white rounded-xl font-label-md text-sm font-bold transition-all shadow-md shadow-enterprise-navy/15"
            >
              Apply for Leave
            </button>
          </section>

          {/* Recent Attendance Activity */}
          <section className="col-span-12 md:col-span-6 lg:col-span-4 bg-white border border-outline-variant p-6 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h4 className="font-headline-md text-base font-bold text-enterprise-navy">Activity History</h4>
                <button onClick={() => navigate(`/attendance${selectedEmployeeId ? `?id=${selectedEmployeeId}` : ''}`)} className="text-primary font-label-sm text-xs font-bold hover:underline">View Reports</button>
              </div>
              <div className="space-y-3">
                {attendances.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">No recent attendance records.</p>
                ) : (
                  attendances.map((att) => (
                    <div key={att.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all text-sm">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center border ${getStatusColor(att.status)}`}>
                          <span className="material-symbols-outlined text-[20px]">
                            {att.status === 'PRESENT' ? 'verified' : 'error'}
                          </span>
                        </div>
                        <div>
                          <p className="font-label-md font-bold text-slate-800">
                            {new Date(att.date).toLocaleDateString([], { month: 'short', day: '2-digit', year: 'numeric' })}
                          </p>
                          <p className="text-xs text-on-surface-variant">
                            {att.status} • {att.clockIn ? new Date(att.clockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-700">
                          {att.clockIn && att.clockOut ? getWorkHours(att.clockIn, att.clockOut) : '—'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          {/* Upcoming Leaves */}
          <section className="col-span-12 md:col-span-6 lg:col-span-4 bg-white border border-outline-variant rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-outline-variant flex items-center justify-between">
              <h4 className="font-headline-md text-base font-bold text-enterprise-navy">Upcoming Requests</h4>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-500 uppercase">Tracked</span>
            </div>
            <div className="overflow-x-auto text-sm">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-3 font-label-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">Type</th>
                    <th className="px-6 py-3 font-label-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">Timeline</th>
                    <th className="px-6 py-3 font-label-sm text-[10px] text-on-surface-variant uppercase tracking-wider text-right font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leaves.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-slate-400">No leave requests found.</td>
                    </tr>
                  ) : (
                    leaves.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${l.type === 'SICK' ? 'bg-rose-500' : 'bg-blue-500'}`} />
                            <span className="font-body-md font-medium text-slate-800">{l.type}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-on-surface-variant text-xs">
                          {new Date(l.startDate).toLocaleDateString([], { month: 'short', day: '2-digit' })} –{' '}
                          {new Date(l.endDate).toLocaleDateString([], { month: 'short', day: '2-digit' })}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span className={`px-2 py-0.5 rounded-full border font-bold text-[9px] uppercase ${getStatusColor(l.status)}`}>
                            {l.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

        </div>
      </div>
    </>
  );
}
