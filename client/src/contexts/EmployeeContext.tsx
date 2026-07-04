import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import type { Employee } from '../types';

interface EmployeeContextValue {
  employee: Employee | null;
  loading: boolean;
  refetch: () => void;
}

const EmployeeContext = createContext<EmployeeContextValue>({
  employee: null,
  loading: true,
  refetch: () => {},
});

export function EmployeeProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  // Fix #5 / #11: Stable fetch function wrapped in useCallback
  const refetch = useCallback(() => {
    setLoading(true);
    api
      .get<Employee>('/employees/me')
      .then((res) => setEmployee(res.data))
      .catch((err) => {
        console.error('Failed to load employee profile', err);
        if (err.response?.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
        }
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return (
    <EmployeeContext.Provider value={{ employee, loading, refetch }}>
      {children}
    </EmployeeContext.Provider>
  );
}

/** Hook to access the current employee from any child component */
export function useEmployee() {
  return useContext(EmployeeContext);
}
