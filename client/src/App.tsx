import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import AuthGateway from './pages/AuthGateway';
import MainLayout from './layouts/MainLayout';
import Dashboard from './pages/Dashboard';
import Directory from './pages/Directory';
import ProfileHub from './pages/ProfileHub';
import AttendanceTracker from './pages/AttendanceTracker';
import LeaveManager from './pages/LeaveManager';
import PayrollManager from './pages/PayrollManager';
import { EmployeeProvider } from './contexts/EmployeeContext';

function App() {
  return (
    <Router>
      {/* Fix #16: Global toast notification system replaces alert() */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: '12px',
            fontSize: '13px',
            fontWeight: '500',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          },
          success: { iconTheme: { primary: '#059669', secondary: '#fff' } },
          error: { iconTheme: { primary: '#e11d48', secondary: '#fff' } },
        }}
      />
      <Routes>
        <Route path="/login" element={<AuthGateway />} />
        {/* Fix #11: EmployeeProvider wraps the authenticated layout so all children share one /employees/me call */}
        <Route
          path="/"
          element={
            <EmployeeProvider>
              <MainLayout />
            </EmployeeProvider>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="directory" element={<Directory />} />
          <Route path="profile" element={<ProfileHub />} />
          <Route path="attendance" element={<AttendanceTracker />} />
          <Route path="leave" element={<LeaveManager />} />
          <Route path="payroll" element={<PayrollManager />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
