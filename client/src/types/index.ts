// Shared TypeScript interfaces for HRPilot

export interface User {
  email: string;
  role: 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE';
}

export interface Attendance {
  id: number;
  employeeId: number;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  status: 'PRESENT' | 'LATE' | 'ABSENT' | 'HALF_DAY';
  createdAt: string;
  updatedAt: string;
  employee?: Employee;
}

export interface LeaveRequest {
  id: number;
  employeeId: number;
  type: 'ANNUAL' | 'SICK' | 'CASUAL';
  startDate: string;
  endDate: string;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminComment: string | null;
  createdAt: string;
  updatedAt: string;
  employee?: Employee;
}

export interface Document {
  id: number;
  employeeId: number;
  name: string;
  fileUrl: string;
  fileSize: string;
  uploadedAt: string;
}

export interface Notification {
  id: number;
  employeeId: number;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface Employee {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  department: string | null;
  position: string | null;
  salary: number | null;
  joinDate: string;
  mobile: string | null;
  about: string | null;
  skills: string | null;
  interests: string | null;
  certifications: string | null;
  avatarUrl: string | null;
  emergencyContactName: string | null;
  emergencyContactRelation: string | null;
  emergencyContactPhone: string | null;
  createdAt: string;
  updatedAt: string;
  user?: User;
  attendances?: Attendance[];
  leaveRequests?: LeaveRequest[];
  documents?: Document[];
}

export interface LeaveBalance {
  type: 'ANNUAL' | 'SICK' | 'CASUAL';
  quota: number;
  used: number;
  remaining: number;
}

export interface ClockStatus {
  isClockedIn: boolean;
  attendance: Attendance | null;
}
