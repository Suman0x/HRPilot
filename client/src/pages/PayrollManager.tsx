import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import type { Employee } from '../types';

export default function PayrollManager() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState('');
  const [loading, setLoading] = useState(true);

  // Edit salary structure modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newGrossSalary, setNewGrossSalary] = useState('');
  const [updating, setUpdating] = useState(false);

  // Get employee ID from query params
  const queryParams = new URLSearchParams(location.search);
  const employeeIdFilter = queryParams.get('id');

  // Fix #18: Per-page <title>
  useEffect(() => {
    document.title = 'Payroll Control | HRPilot';
  }, []);

  const fetchPayrollData = useCallback(() => {
    setLoading(true);
    // Determine endpoints
    const isEmployee = localStorage.getItem('role') === 'EMPLOYEE';
    const endpoint = (employeeIdFilter && !isEmployee) ? `/employees/${employeeIdFilter}` : '/employees/me';

    api.get<Employee>(endpoint)
      .then((res) => {
        setEmployee(res.data);
        setNewGrossSalary(res.data.salary?.toString() || '0');
      })
      .catch((err) => {
        console.error(err);
        toast.error('Failed to load salary/payroll details.');
      })
      .finally(() => setLoading(false));
  }, [employeeIdFilter]);

  useEffect(() => {
    fetchPayrollData();
    setCurrentUserRole(localStorage.getItem('role') || 'EMPLOYEE');
  }, [fetchPayrollData]);

  const handleUpdateSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    const salaryVal = parseFloat(newGrossSalary);

    if (isNaN(salaryVal) || salaryVal < 0) {
      toast.error('Please enter a valid non-negative salary.');
      return;
    }

    setUpdating(true);
    try {
      await api.put(`/employees/${employee.id}`, {
        salary: salaryVal,
      });
      setIsModalOpen(false);
      fetchPayrollData();
      toast.success('Salary structure updated successfully.');
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to update salary.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading || !employee) {
    return (
      <div className="p-8 text-center text-slate-500 animate-pulse">
        <span className="material-symbols-outlined text-4xl animate-spin">sync</span>
        <p className="mt-2 text-sm">Loading payroll calculations...</p>
      </div>
    );
  }

  const defaultAvatar = "https://lh3.googleusercontent.com/aida-public/AB6AXuACjeyAEt00S-N0nI9-9AciSxQL3BQ7Ly1kOfQ4gtrVIDAZLliNX-_imQXtWmThrDuztQN7TtRoHQsj7Kfnhk5HK-Yd2PZykEU723cAOGfn63A2wFQeLrfehJWfBQyCnHkAhTFWEpnIAZp7-zQswDaHbli1cz2KCr4fN7eHAW8Ks3tJw-vJPXOeLaQjJlw2cVIbqqPWEuwQ7L4wlsiXtTOBhFi11vtV9snHkE7FvDAy_9HvAmfNiYMxZ3hkLwV7uTXF58oH5mrVsBY";

  // Dynamic salary breakdowns (Base unit: Monthly gross salary in INR)
  const monthlyGross = employee.salary || 0;
  
  // Earnings
  const basic = monthlyGross * 0.50;
  const hra = monthlyGross * 0.25;
  const conveyance = monthlyGross * 0.05;
  const medical = monthlyGross * 0.05;
  const other = monthlyGross * 0.15;
  
  // Deductions
  const pfEE = basic * 0.12; // 12% of basic
  const professionalTax = monthlyGross > 15000 ? 200 : 0; // Flat 200 in IN if > 15000
  const incomeTaxTds = monthlyGross * 0.08; // Flat 8% TDS estimation
  
  const totalDeductions = pfEE + professionalTax + incomeTaxTds;
  const netMonthlyPay = monthlyGross - totalDeductions;
  
  const yearlyCtc = monthlyGross * 12;

  const isAdminOrHr = currentUserRole === 'ADMIN' || currentUserRole === 'HR';

  return (
    <>
      {isAdminOrHr && (
        <div className="bg-slate-100 px-8 py-2.5 border-b border-outline-variant flex items-center justify-between text-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[18px]">verified_user</span>
            <span className="font-label-sm text-primary uppercase font-bold tracking-tight">Viewing as Administrator / HR Manager</span>
          </div>
          <button 
            onClick={() => navigate('/payroll')}
            className="text-primary font-bold hover:underline"
          >
            Switch to My Pay Slip
          </button>
        </div>
      )}

      <div className="max-w-[1200px] mx-auto p-8 space-y-6 text-sm animate-fade-in">
        
        {/* Profile Info Summary */}
        <div className="bg-white border border-outline-variant rounded-xl p-6 mb-4 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="w-20 h-20 rounded-xl overflow-hidden border border-outline-variant shadow-sm bg-slate-50 shrink-0">
              <img 
                className="w-full h-full object-cover" 
                alt="Employee headshot" 
                src={employee.avatarUrl || defaultAvatar}
              />
            </div>
            <div className="text-center md:text-left">
              <h3 className="font-display text-2xl font-black text-on-surface">
                {employee.firstName} {employee.lastName}
              </h3>
              <p className="font-body-md text-secondary mt-0.5">
                {employee.position || 'Employee'} • {employee.department || 'Not Assigned'} Dept.
              </p>
              <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-2 text-slate-500 text-xs">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">mail</span> {employee.user?.email || '—'}
                </span>
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">call</span> {employee.mobile || '—'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            {isAdminOrHr && (
              <button 
                onClick={() => setIsModalOpen(true)}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center gap-2 hover:shadow-md transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">edit_note</span> Update Structure
              </button>
            )}
            <button 
              onClick={() => navigate(`/profile${employeeIdFilter ? `?id=${employee.id}` : ''}`)}
              className="px-5 py-2.5 bg-primary hover:bg-primary/95 text-white font-bold rounded-lg flex items-center gap-2 hover:shadow-md transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">person</span> View Profile File
            </button>
          </div>
        </div>

        {/* Tab Selection Header */}
        <div className="flex items-center border-b border-outline-variant mb-6 overflow-x-auto text-sm">
          <button onClick={() => navigate(`/profile${employeeIdFilter ? `?id=${employee.id}` : ''}`)} className="px-6 py-4 text-secondary hover:text-primary font-bold transition-all">Profile File</button>
          <button className="px-6 py-4 text-primary font-bold border-b-2 border-primary transition-all">Salary Info &amp; Slip</button>
          <button onClick={() => navigate(`/attendance${employeeIdFilter ? `?id=${employee.id}` : ''}`)} className="px-6 py-4 text-secondary hover:text-primary font-bold transition-all">Attendance Register</button>
        </div>

        {/* Salary Details Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Main CTC block */}
          <div className="col-span-12">
            <div className="bg-white border border-outline-variant rounded-xl overflow-hidden shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-outline-variant">
                
                {/* Primary earnings */}
                <div className="md:col-span-5 p-8 space-y-6">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">payments</span>
                    <h5 className="font-label-sm text-secondary uppercase tracking-wider font-bold text-[11px]">Primary Earnings</h5>
                  </div>
                  <div>
                    <p className="text-secondary text-xs mb-1">Monthly Gross Pay</p>
                    <div className="flex items-baseline gap-2">
                      <h4 className="font-display text-4xl font-black text-primary">₹ {monthlyGross.toLocaleString()}.00</h4>
                      <span className="text-secondary text-xs">/ month</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-6 border-t border-outline-variant">
                    <div>
                      <p className="text-secondary text-[11px] mb-1">Yearly CTC</p>
                      <p className="font-headline-md text-base font-bold text-slate-800">₹ {yearlyCtc.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-secondary text-[11px] mb-1">PF Contribution (EE)</p>
                      <p className="font-headline-md text-base font-bold text-slate-800">₹ {pfEE.toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                {/* Time stats */}
                <div className="md:col-span-4 p-8 bg-slate-50/50 space-y-6">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary">schedule</span>
                    <h5 className="font-label-sm text-secondary uppercase tracking-wider font-bold text-[11px]">Contractual Term</h5>
                  </div>
                  <div className="grid grid-cols-1 gap-3.5">
                    <div className="flex items-center justify-between p-3.5 bg-white border border-outline-variant rounded-xl shadow-sm">
                      <span className="text-secondary">Standard Work Week</span>
                      <span className="font-bold text-primary">5 days</span>
                    </div>
                    <div className="flex items-center justify-between p-3.5 bg-white border border-outline-variant rounded-xl shadow-sm">
                      <span className="text-secondary">Break Duration</span>
                      <span className="font-bold text-primary">1.0 hr / day</span>
                    </div>
                  </div>
                </div>

                {/* Tax information */}
                <div className="md:col-span-3 p-8 space-y-6">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">account_balance_wallet</span>
                    <h5 className="font-label-sm text-secondary uppercase tracking-wider font-bold text-[11px]">Financial Profile</h5>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-secondary text-xs mb-2">Tax Regime</p>
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold bg-slate-900 text-white shadow-sm uppercase tracking-wide">
                        New Regime (FY 25-26)
                      </span>
                    </div>
                    <div className="pt-2">
                      <p className="text-secondary text-xs mb-1">TDS Flat Rate</p>
                      <p className="font-bold text-slate-800 text-sm">8% estimated deduction</p>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* Breakdown column panels */}
          <div className="col-span-12 grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Earnings details */}
            <div className="col-span-12 md:col-span-7">
              <div className="bg-white border border-outline-variant rounded-xl p-8 shadow-sm">
                <h5 className="font-headline-md text-base font-bold text-on-surface mb-6 border-b border-slate-100 pb-3">Earnings Breakdown</h5>
                <div className="space-y-4 text-slate-700">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                    <span className="text-secondary">Basic Salary (50%)</span>
                    <span className="font-bold">₹ {basic.toLocaleString()}.00</span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                    <span className="text-secondary">House Rent Allowance (HRA 25%)</span>
                    <span className="font-bold">₹ {hra.toLocaleString()}.00</span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                    <span className="text-secondary">Conveyance Allowance (5%)</span>
                    <span className="font-bold">₹ {conveyance.toLocaleString()}.00</span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                    <span className="text-secondary">Medical Allowance (5%)</span>
                    <span className="font-bold">₹ {medical.toLocaleString()}.00</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-secondary">Other Special Allowances (15%)</span>
                    <span className="font-bold">₹ {other.toLocaleString()}.00</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Deductions details */}
            <div className="col-span-12 md:col-span-5">
              <div className="bg-white border border-outline-variant rounded-xl p-8 shadow-sm flex flex-col justify-between h-full">
                <div>
                  <h5 className="font-headline-md text-base font-bold text-on-surface mb-6 border-b border-slate-100 pb-3">Deductions Register</h5>
                  <div className="space-y-4 text-slate-700">
                    <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                      <span className="text-secondary">Provident Fund (EE 12% Basic)</span>
                      <span className="font-bold text-rose-600">₹ {pfEE.toLocaleString()}.00</span>
                    </div>
                    <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                      <span className="text-secondary">Professional Tax (Flat)</span>
                      <span className="font-bold text-rose-600">₹ {professionalTax.toLocaleString()}.00</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-secondary">TDS Income Tax (8% Gross)</span>
                      <span className="font-bold text-rose-600">₹ {incomeTaxTds.toLocaleString()}.00</span>
                    </div>
                  </div>
                </div>
                
                <div className="mt-8 pt-6 border-t-2 border-dashed border-outline-variant">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Net Monthly Take-Home</p>
                      <span className="font-headline-md text-lg font-bold text-slate-800">Net Take-Home Pay</span>
                    </div>
                    <span className="font-display text-3xl font-black text-primary">₹ {netMonthlyPay.toLocaleString()}.00</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* UPDATE SALARY STRUCTURE MODAL (PDF SPECIFICATION FEATURE) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-on-background/60 backdrop-blur-sm transition-all duration-300">
          <div className="bg-white w-full max-w-md rounded-xl shadow-2xl border border-outline-variant overflow-hidden">
            <div className="p-6 border-b border-surface-container flex items-center justify-between bg-slate-50 text-sm">
              <h3 className="font-headline-md text-base font-bold text-on-surface">Update Salary Structure</h3>
              <button className="p-1.5 hover:bg-slate-200 rounded-full" onClick={() => setIsModalOpen(false)}>
                <span className="material-symbols-outlined text-slate-500">close</span>
              </button>
            </div>
            <form onSubmit={handleUpdateSalary} className="p-6 space-y-5 text-sm">
              <div>
                <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Gross Monthly Salary (₹)</label>
                <input
                  type="number"
                  value={newGrossSalary}
                  onChange={e => setNewGrossSalary(e.target.value)}
                  placeholder="e.g. 75000"
                  className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none font-medium"
                  required
                  min={0}
                />
                <p className="text-[10px] text-slate-400 mt-1.5">This will recalculate basic, HRA, PF contribution, and net take-home pay automatically.</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2.5 border border-outline-variant rounded-lg font-bold text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="flex-1 px-4 py-2.5 bg-primary hover:bg-primary/95 text-white rounded-lg font-bold hover:shadow-lg transition-all"
                >
                  {updating ? 'Updating...' : 'Save Structure'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
