const fs = require('fs');

const pages = [
  'Dashboard.tsx',
  'Directory.tsx',
  'ProfileHub.tsx',
  'AttendanceTracker.tsx',
  'LeaveManager.tsx',
  'PayrollManager.tsx'
];

pages.forEach(page => {
  let content = fs.readFileSync(`src/pages/${page}`, 'utf-8');
  
  // Remove <header>...</header> entirely
  content = content.replace(/<header[\s\S]*?<\/header>/g, '');
  
  // Remove <nav>...</nav> entirely
  content = content.replace(/<nav[\s\S]*?<\/nav>/g, '');
  
  // Remove the opening <main...> tag but keep its contents
  content = content.replace(/<main[^>]*>/g, '');
  
  // Remove the closing </main> tag
  content = content.replace(/<\/main>/g, '');
  
  fs.writeFileSync(`src/pages/${page}`, content);
});

console.log('Fixed pages successfully.');
