const fs = require('fs');

let content = fs.readFileSync('client/src/pages/Directory.tsx', 'utf8');

const apiSetup = `  const [employees, setEmployees] = useState<any[]>([]);
  useEffect(() => {
    api.get('/employee').then(res => setEmployees(res.data)).catch(console.error);
  }, []);`;

content = content.replace('// TODO: Add state and API calls', apiSetup);

const gridStartIdx = content.indexOf('<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 mb-10">');
if (gridStartIdx !== -1) {
    const gridEndIdx = content.indexOf('<div className="p-6 border border-outline-variant', gridStartIdx);
    if (gridEndIdx !== -1) {
        // We will just replace everything between gridStartIdx and gridEndIdx
        const template = `
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 mb-10">
  {employees.map((emp, i) => (
    <div key={emp.id} className="bg-white border border-outline-variant rounded-xl p-6 shadow-sm hover:shadow-xl hover:border-primary-container/20 transition-all group relative cursor-pointer">
      <div className="flex justify-between items-start mb-5">
        <div className="relative">
          <div className="w-16 h-16 rounded-xl bg-slate-200 border border-outline-variant overflow-hidden flex items-center justify-center text-xl font-bold">
            {emp.user?.email?.[0]?.toUpperCase() || 'E'}
          </div>
          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full shadow-sm"></div>
        </div>
        <button className="p-1.5 text-outline hover:text-on-surface hover:bg-slate-surface rounded-lg transition-colors">
          <span className="material-symbols-outlined text-[20px]">more_horiz</span>
        </button>
      </div>
      <div className="mb-5">
        <h3 className="font-headline-md text-on-surface text-lg group-hover:text-primary-container transition-colors">{emp.user?.email || 'Unknown'}</h3>
        <p className="text-[11px] font-label-sm text-on-surface-variant/70 uppercase tracking-widest mt-0.5">EMP-{emp.id}</p>
      </div>
      <div className="space-y-3 mb-6">
        <div className="flex items-center gap-2.5 text-on-secondary-fixed-variant">
          <span className="material-symbols-outlined text-[18px] opacity-60">badge</span>
          <span className="text-body-md font-medium">{emp.user?.role || 'Employee'}</span>
        </div>
        <div className="flex items-center gap-2.5 text-on-secondary-fixed-variant">
          <span className="material-symbols-outlined text-[18px] opacity-60">corporate_fare</span>
          <span className="text-body-md">Company</span>
        </div>
      </div>
      <div className="flex items-center justify-between pt-4 border-t border-outline-variant/40">
        <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Present
        </span>
        <span className="text-primary-container font-label-md text-label-md hover:underline decoration-2 underline-offset-4 flex items-center gap-1">
          Profile <span className="material-symbols-outlined text-[16px]">chevron_right</span>
        </span>
      </div>
    </div>
  ))}
</div>
`;
        content = content.substring(0, gridStartIdx) + template + content.substring(gridEndIdx);
    }
}

fs.writeFileSync('client/src/pages/Directory.tsx', content);
console.log('Directory wired up');
