const fs = require('fs');

const filesToWire = [
  { name: 'Dashboard.tsx', route: '/employee', stateVar: 'data', defaultVal: '[]' },
  { name: 'AttendanceTracker.tsx', route: '/attendance', stateVar: 'attendances', defaultVal: '[]' },
  { name: 'LeaveManager.tsx', route: '/leave', stateVar: 'leaves', defaultVal: '[]' },
  { name: 'ProfileHub.tsx', route: '/employee/1', stateVar: 'profile', defaultVal: 'null' },
  { name: 'PayrollManager.tsx', route: '/employee/1', stateVar: 'payroll', defaultVal: 'null' }
];

filesToWire.forEach(f => {
  let content = fs.readFileSync(`client/src/pages/${f.name}`, 'utf8');
  const apiSetup = `  const [${f.stateVar}, set${f.stateVar.charAt(0).toUpperCase() + f.stateVar.slice(1)}] = useState<any>(${f.defaultVal});
  useEffect(() => {
    api.get('${f.route}').then(res => set${f.stateVar.charAt(0).toUpperCase() + f.stateVar.slice(1)}(res.data)).catch(console.error);
  }, []);`;
  content = content.replace('// TODO: Add state and API calls', apiSetup);
  fs.writeFileSync(`client/src/pages/${f.name}`, content);
});

console.log('All remaining components wired up');
