import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Directory() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All Departments');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState('');

  // Form states for onboarding
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123'); // Default password
  const [department, setDepartment] = useState('Engineering');
  const [position, setPosition] = useState('');
  const [salary, setSalary] = useState('');
  const [role, setRole] = useState('EMPLOYEE');

  const fetchEmployees = () => {
    api.get('/employees')
      .then(res => setEmployees(res.data))
      .catch(console.error);
  };

  useEffect(() => {
    fetchEmployees();
    setCurrentUserRole(localStorage.getItem('role') || 'EMPLOYEE');
  }, []);

  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/employees', {
        firstName,
        lastName,
        email,
        password,
        department,
        position,
        salary,
        role
      });
      setIsModalOpen(false);
      // Reset form
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('password123');
      setPosition('');
      setSalary('');
      setRole('EMPLOYEE');
      // Refresh list
      fetchEmployees();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Onboarding failed.');
    }
  };

  // Filter logic
  const filteredEmployees = employees.filter((emp) => {
    const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
    const positionName = (emp.position || '').toLowerCase();
    const matchesSearch = fullName.includes(search.toLowerCase()) || positionName.includes(search.toLowerCase()) || emp.id.toString().includes(search);
    
    const matchesDept = deptFilter === 'All Departments' || emp.department === deptFilter;
    
    return matchesSearch && matchesDept;
  });

  // List of unique departments for filter dropdown
  const departments = ['Engineering', 'Design', 'Human Resources', 'People & Culture', 'Management', 'Sales'];

  return (
    <>
      <div className="h-9 bg-blue-50/50 border-b border-blue-100/50 flex items-center justify-between px-8 text-sm">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] text-primary">admin_panel_settings</span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary-container">
            {currentUserRole === 'ADMIN' || currentUserRole === 'HR' ? 'Administrator Executive View' : 'Workforce View'}
          </span>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-secondary">
          <span>Database Sync: Live</span>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-sm animate-pulse"></span>
            <span className="text-emerald-600 font-bold uppercase tracking-tighter">Active</span>
          </div>
        </div>
      </div>

      <div className="p-8 max-w-[1600px] mx-auto space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-black text-enterprise-navy tracking-tight">Employee Directory</h1>
            <p className="font-body-md text-secondary mt-1.5">Centralized workforce management, role distribution, and real-time attendance reporting.</p>
          </div>
          {(currentUserRole === 'ADMIN' || currentUserRole === 'HR') && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-primary hover:bg-primary/95 text-white px-6 py-2.5 rounded-lg shadow-md shadow-primary/20 hover:shadow-lg transition-all flex items-center gap-2 font-label-md text-sm font-bold"
            >
              <span className="material-symbols-outlined text-[20px]">add</span>
              Onboard New Employee
            </button>
          )}
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white border border-outline-variant p-2 rounded-xl flex flex-wrap items-center gap-3 shadow-sm text-sm">
          <div className="flex-1 min-w-[300px] relative">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">search</span>
            <input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-slate-surface border border-transparent rounded-lg focus:bg-white focus:border-primary/30 outline-none transition-all placeholder-secondary/50 font-body-md text-slate-700" 
              placeholder="Search by name, position, or unique ID..." 
              type="text"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <select 
                value={deptFilter}
                onChange={e => setDeptFilter(e.target.value)}
                className="appearance-none bg-slate-surface border border-transparent hover:border-outline-variant rounded-lg px-4 py-2.5 pr-10 focus:bg-white transition-all cursor-pointer outline-none text-slate-700 font-body-md"
              >
                <option value="All Departments">All Departments</option>
                {departments.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none text-[20px]">expand_more</span>
            </div>
          </div>
        </div>

        {/* Grid List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
          {filteredEmployees.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white border border-outline-variant rounded-xl shadow-sm">
              <span className="material-symbols-outlined text-5xl opacity-40">badge_off</span>
              <p className="mt-2 text-sm">No employees match the search filter.</p>
            </div>
          ) : (
            filteredEmployees.map((emp) => (
              <div 
                key={emp.id} 
                onClick={() => navigate(`/profile?id=${emp.id}`)}
                className="bg-white border border-outline-variant rounded-xl p-6 shadow-sm hover:shadow-xl hover:border-primary/20 transition-all group relative cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-5">
                    <div className="relative">
                      <div className="w-16 h-16 rounded-xl border border-outline-variant overflow-hidden flex items-center justify-center text-xl font-bold bg-slate-50 text-primary">
                        {emp.avatarUrl ? (
                          <img alt={emp.firstName} className="w-full h-full object-cover" src={emp.avatarUrl} />
                        ) : (
                          `${emp.firstName[0]}${emp.lastName[0]}`
                        )}
                      </div>
                      <div className="absolute -bottom-1 -right-1 w-4.5 h-4.5 bg-emerald-500 border-[3px] border-white rounded-full shadow-sm"></div>
                    </div>
                  </div>
                  <div className="mb-5">
                    <h3 className="font-headline-md text-base font-bold text-on-surface group-hover:text-primary transition-colors">
                      {emp.firstName} {emp.lastName}
                    </h3>
                    <p className="text-[10px] font-bold text-secondary uppercase tracking-widest mt-0.5">ID: EMP-{emp.id}</p>
                  </div>
                  <div className="space-y-2 mb-6 text-sm">
                    <div className="flex items-center gap-2.5 text-slate-600">
                      <span className="material-symbols-outlined text-[18px] opacity-70">badge</span>
                      <span className="text-body-md">{emp.position || 'Employee'}</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-slate-600">
                      <span className="material-symbols-outlined text-[18px] opacity-70">corporate_fare</span>
                      <span className="text-body-md">{emp.department || 'Not Assigned'}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/50 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Present
                  </span>
                  <span className="text-primary font-bold text-xs hover:underline decoration-2 underline-offset-4 flex items-center gap-1">
                    Profile <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Onboarding Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-on-background/60 backdrop-blur-sm transition-all duration-300">
            <div className="bg-white w-full max-w-lg rounded-xl shadow-2xl border border-outline-variant overflow-hidden">
              <div className="p-6 border-b border-surface-container flex items-center justify-between bg-slate-50">
                <h3 className="font-headline-md text-lg font-bold text-on-surface">Onboard New Employee</h3>
                <button className="p-1.5 hover:bg-slate-200 rounded-full" onClick={() => setIsModalOpen(false)}>
                  <span className="material-symbols-outlined text-slate-500">close</span>
                </button>
              </div>
              <form onSubmit={handleOnboard} className="p-6 space-y-5 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">First Name</label>
                    <input 
                      className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none" 
                      type="text" value={firstName} onChange={e => setFirstName(e.target.value)} required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Last Name</label>
                    <input 
                      className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none" 
                      type="text" value={lastName} onChange={e => setLastName(e.target.value)} required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Login Email</label>
                  <input 
                    className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none" 
                    type="email" placeholder="john.doe@company.com" value={email} onChange={e => setEmail(e.target.value)} required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Department</label>
                    <select 
                      value={department} onChange={e => setDepartment(e.target.value)}
                      className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none"
                    >
                      {departments.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Position</label>
                    <input 
                      className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none" 
                      type="text" placeholder="e.g. Developer" value={position} onChange={e => setPosition(e.target.value)} required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Monthly Salary (₹)</label>
                    <input 
                      className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none" 
                      type="number" placeholder="60000" value={salary} onChange={e => setSalary(e.target.value)} required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-secondary mb-2 uppercase tracking-widest">Access Role</label>
                    <select 
                      value={role} onChange={e => setRole(e.target.value)}
                      className="w-full bg-white border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary outline-none font-bold text-primary"
                    >
                      <option value="EMPLOYEE">EMPLOYEE</option>
                      <option value="HR">HR PARTNER</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="ADMIN">ADMINISTRATOR</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t border-slate-100">
                  <button 
                    type="button" 
                    className="flex-1 px-4 py-2.5 border border-outline-variant rounded-lg font-bold text-slate-600 hover:bg-slate-50 transition-all" 
                    onClick={() => setIsModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 px-4 py-2.5 bg-primary text-white rounded-lg font-bold hover:shadow-lg transition-all"
                  >
                    Save &amp; Onboard
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </>
  );
}
