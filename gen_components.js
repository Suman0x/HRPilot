const fs = require('fs');
const path = require('path');

const mappings = [
  { file: 'Employee_Dashboard___HRPilot__Refined_.jsx', out: 'Dashboard.tsx', name: 'Dashboard' },
  { file: 'Employee_Directory__Grid_View____HRPilot__Refined_.jsx', out: 'Directory.tsx', name: 'Directory' },
  { file: 'Attendance_List___HRPilot__Refined_.jsx', out: 'AttendanceTracker.tsx', name: 'AttendanceTracker' },
  { file: 'Leave_Manager___HRPilot__Refined_.jsx', out: 'LeaveManager.tsx', name: 'LeaveManager' },
  { file: 'Employee_Profile___HRPilot__Refined_.jsx', out: 'ProfileHub.tsx', name: 'ProfileHub' },
  { file: 'Salary_Info___HRPilot__Refined_.jsx', out: 'PayrollManager.tsx', name: 'PayrollManager' }
];

mappings.forEach(m => {
  const content = fs.readFileSync(path.join('jsx_screens', m.file), 'utf8');
  const bodyMatch = content.match(/<body[^>]*>([\s\S]*?)<\/body>/);
  if (bodyMatch) {
    let bodyContent = bodyMatch[1];
    
    // Remove scripts
    bodyContent = bodyContent.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    
    // Remove HTML comments (which are not valid JSX)
    bodyContent = bodyContent.replace(/<!--[\s\S]*?-->/g, '');
    
    const componentCode = `import { useState, useEffect } from 'react';
import api from '../services/api';

export default function ${m.name}() {
  // TODO: Add state and API calls

  return (
    <>
      ${bodyContent}
    </>
  );
}
`;
    fs.writeFileSync(path.join('client', 'src', 'pages', m.out), componentCode);
    console.log(`Generated ${m.out}`);
  }
});
