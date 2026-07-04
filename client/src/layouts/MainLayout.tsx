import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useEmployee } from '../contexts/EmployeeContext';

const navItems = [
  { to: '/', icon: 'dashboard', label: 'Dashboard' },
  { to: '/directory', icon: 'groups', label: 'Directory', iconFilled: true },
  { to: '/leave', icon: 'event_available', label: 'Leave', iconFilled: true },
  { to: '/payroll', icon: 'payments', label: 'Payroll', iconFilled: true },
  { to: '/attendance', icon: 'fingerprint', label: 'Attendance' },
  { to: '/profile', icon: 'manage_accounts', label: 'My Profile', iconFilled: true },
];

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  // Fix #11: Use shared context — no duplicate API call
  const { employee } = useEmployee();

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    navigate('/login');
  };

  // Fix #12: isActive is a pure function, no navigate dep needed
  const isActive = (path: string) => location.pathname === path;

  const defaultAvatar = "https://lh3.googleusercontent.com/aida-public/AB6AXuACjeyAEt00S-N0nI9-9AciSxQL3BQ7Ly1kOfQ4gtrVIDAZLliNX-_imQXtWmThrDuztQN7TtRoHQsj7Kfnhk5HK-Yd2PZykEU723cAOGfn63A2wFQeLrfehJWfBQyCnHkAhTFWEpnIAZp7-zQswDaHbli1cz2KCr4fN7eHAW8Ks3tJw-vJPXOeLaQjJlw2cVIbqqPWEuwQ7L4wlsiXtTOBhFi11vtV9snHkE7FvDAy_9HvAmfNiYMxZ3hkLwV7uTXF58oH5mrVsBY";

  // Fix #4: Derive role from API response, not localStorage
  const role = employee?.user?.role || 'EMPLOYEE';
  const isAdmin = role === 'ADMIN' || role === 'HR';

  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      {/* ─── SIDEBAR ─────────────────────────────────────────── */}
      <aside
        className="flex-shrink-0 w-[260px] h-screen flex flex-col z-50 overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #0f172a 0%, #131c30 60%, #0f172a 100%)',
          borderRight: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {/* ── Logo ── */}
        <div
          className="flex items-center gap-3 px-5 py-5 cursor-pointer flex-shrink-0"
          onClick={() => navigate('/')}
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg"
            style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' }}
          >
            <span
              className="material-symbols-outlined text-white text-[20px]"
              style={{ fontVariationSettings: "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20" }}
            >
              rocket_launch
            </span>
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-white tracking-tight leading-tight">HRPilot</h2>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest leading-tight mt-0.5">Enterprise Suite</p>
          </div>
        </div>

        {/* ── Nav ── */}
        <nav className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5 scrollbar-hide">
          <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-600 px-3 mb-2 mt-2">
            Main Menu
          </p>
          {navItems.map(({ to, icon, label, iconFilled }) => {
            const active = isActive(to);
            return (
              <Link
                key={to}
                to={to}
                className={`
                  group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium
                  transition-all duration-200 select-none
                  ${active ? 'text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}
                `}
                style={active ? {
                  background: 'linear-gradient(90deg, rgba(79,70,229,0.25) 0%, rgba(79,70,229,0.08) 100%)',
                  boxShadow: 'inset 3px 0 0 #6366f1',
                } : {}}
              >
                <span
                  className={`material-symbols-outlined text-[20px] flex-shrink-0 transition-all duration-200 ${active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'}`}
                  style={{
                    fontVariationSettings: iconFilled && active
                      ? "'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20"
                      : "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 20"
                  }}
                >
                  {icon}
                </span>
                <span className="flex-1 leading-none">{label}</span>
                {active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* ── Bottom Section ── */}
        <div
          className="flex-shrink-0 border-t px-3 py-4 space-y-1"
          style={{ borderColor: 'rgba(255,255,255,0.06)' }}
        >
          {/* Fix #4: Role badge derived from API, not localStorage */}
          <div
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl mb-2"
            style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}
          >
            <span
              className="material-symbols-outlined text-[16px] text-indigo-400"
              style={{ fontVariationSettings: "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}
            >
              verified_user
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500 leading-tight">Access Mode</p>
              <p className="text-[12px] font-semibold text-indigo-300 leading-tight mt-0.5 truncate">
                {isAdmin ? 'Admin View' : 'Employee View'}
              </p>
            </div>
            {isAdmin && (
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: '#22c55e', boxShadow: '0 0 6px rgba(34,197,94,0.5)' }}
              />
            )}
          </div>

          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-slate-500 hover:text-slate-200 hover:bg-white/5 transition-all duration-200 group">
            <span
              className="material-symbols-outlined text-[18px] text-slate-600 group-hover:text-slate-300 transition-colors"
              style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}
            >
              help_outline
            </span>
            <span className="font-medium">Help & Support</span>
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] text-rose-400/80 hover:text-rose-300 hover:bg-rose-500/10 transition-all duration-200 group"
          >
            <span
              className="material-symbols-outlined text-[18px] transition-colors"
              style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}
            >
              logout
            </span>
            <span className="font-medium">Sign Out</span>
          </button>

          <div
            className="flex items-center gap-3 px-3 py-3 rounded-xl mt-1 cursor-pointer group"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
            onClick={() => navigate('/profile')}
          >
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/10 flex-shrink-0">
              <img alt="avatar" className="w-full h-full object-cover" src={employee?.avatarUrl || defaultAvatar} />
            </div>
            <div className="flex-1 min-w-0">
              {/* Fix #17: Show dash instead of '0000' or 'Loading...' when null */}
              <p className="text-[12px] font-semibold text-slate-200 truncate leading-tight">
                {employee ? `${employee.firstName} ${employee.lastName}` : '—'}
              </p>
              <p className="text-[10px] text-slate-500 truncate leading-tight mt-0.5">
                {employee?.position || '—'}
              </p>
            </div>
            <span
              className="material-symbols-outlined text-[16px] text-slate-600 group-hover:text-slate-400 transition-colors flex-shrink-0"
              style={{ fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 20" }}
            >
              chevron_right
            </span>
          </div>
        </div>
      </aside>

      {/* ─── RIGHT COLUMN ─────────────────────────────────────── */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* ── Top Header ── */}
        <header
          className="flex-shrink-0 flex items-center px-6 h-14 z-40"
          style={{
            background: 'rgba(247,249,251,0.92)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid #e2e5e9',
          }}
        >
          <div className="flex items-center justify-between w-full gap-4">
            <div
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl border flex-1 max-w-xs"
              style={{ background: '#fff', borderColor: '#e2e5e9' }}
            >
              <span
                className="material-symbols-outlined text-[18px] text-slate-400"
                style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}
              >
                search
              </span>
              <input
                className="bg-transparent border-none outline-none text-[13px] text-slate-700 placeholder-slate-400 w-full"
                placeholder="Search anything…"
                type="text"
              />
              <kbd className="text-[10px] text-slate-400 font-mono bg-slate-100 px-1.5 py-0.5 rounded hidden sm:block">
                ⌘K
              </kbd>
            </div>

            <div className="flex items-center gap-2">
              <button className="relative p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-all duration-200" title="Notifications">
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}>
                  notifications
                </span>
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500 border-2 border-white" />
              </button>

              <button className="p-2 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-all duration-200" title="Settings">
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 20" }}>
                  settings
                </span>
              </button>

              <div className="w-px h-6 bg-slate-200 mx-1" />

              <div
                className="flex items-center gap-2.5 cursor-pointer hover:bg-slate-100 px-2.5 py-1.5 rounded-xl transition-all duration-200 group"
                onClick={() => navigate('/profile')}
              >
                <div className="w-7 h-7 rounded-lg overflow-hidden border border-slate-200 flex-shrink-0">
                  <img alt="avatar" className="w-full h-full object-cover" src={employee?.avatarUrl || defaultAvatar} />
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-[12px] font-semibold text-slate-800 leading-tight">
                    {employee ? `${employee.firstName} ${employee.lastName}` : '—'}
                  </p>
                  <p className="text-[10px] text-slate-500 leading-tight">{employee?.position || '—'}</p>
                </div>
                <span className="material-symbols-outlined text-[16px] text-slate-400 group-hover:text-slate-600 transition-colors hidden sm:block" style={{ fontVariationSettings: "'FILL' 0, 'wght' 300, 'GRAD' 0, 'opsz' 20" }}>
                  expand_more
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* ── Page Content ── */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-surface">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
