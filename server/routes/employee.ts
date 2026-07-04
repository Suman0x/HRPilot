import { Router } from 'express';
import * as bcrypt from 'bcryptjs';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import prisma from '../lib/prisma';

const router = Router();
router.use(authenticate);

// Fix #8: Validation schemas
const createEmployeeSchema = z.object({
  email: z.string().email({ message: 'A valid email is required.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }).optional(),
  firstName: z.string().min(1, { message: 'First name is required.' }),
  lastName: z.string().min(1, { message: 'Last name is required.' }),
  department: z.string().optional(),
  position: z.string().optional(),
  salary: z.number().nonnegative({ message: 'Salary cannot be negative.' }).optional(),
  role: z.enum(['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE']).optional(),
});

const updateEmployeeSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  department: z.string().optional(),
  position: z.string().optional(),
  salary: z.number().nonnegative().optional(),
  mobile: z.string().optional(),
  about: z.string().optional(),
  skills: z.string().optional(),
  interests: z.string().optional(),
  certifications: z.string().optional(),
  avatarUrl: z.string().url({ message: 'avatarUrl must be a valid URL.' }).optional().or(z.literal('')),
});

// GET /api/employees/me
router.get('/me', async (req: AuthRequest, res) => {
  try {
    const employee = await prisma.employee.findUnique({
      where: { userId: req.user.userId },
      include: {
        user: { select: { email: true, role: true } },
        attendances: true,
        leaveRequests: true,
      },
    });
    if (!employee) return res.status(404).json({ message: 'Employee profile not found' });
    res.json(employee);
  } catch (error) {
    // Fix #3: Log errors
    console.error('[GET /employees/me]', error);
    res.status(500).json({ message: 'Error fetching profile' });
  }
});

// GET /api/employees
router.get('/', async (req: AuthRequest, res) => {
  try {
    const employees = await prisma.employee.findMany({
      include: {
        user: { select: { email: true, role: true } },
        attendances: true,
        leaveRequests: true,
      },
    });
    res.json(employees);
  } catch (error) {
    console.error('[GET /employees]', error);
    res.status(500).json({ message: 'Error fetching employees' });
  }
});

// GET /api/employees/:id
router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ message: 'Invalid employee ID.' });

    const employee = await prisma.employee.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, role: true } },
        attendances: true,
        leaveRequests: true,
      },
    });
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    res.json(employee);
  } catch (error) {
    console.error('[GET /employees/:id]', error);
    res.status(500).json({ message: 'Error fetching employee' });
  }
});

// POST /api/employees — Onboard a new employee (ADMIN/HR only)
router.post('/', async (req: AuthRequest, res) => {
  if (req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
    return res.status(403).json({ message: 'Access denied. ADMIN or HR role required.' });
  }

  // Fix #8: Validate all fields
  const parsed = createEmployeeSchema.safeParse({
    ...req.body,
    salary: req.body.salary !== undefined ? parseFloat(req.body.salary) : undefined,
  });
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input.' });
  }

  const { email, password, firstName, lastName, department, position, salary, role } = parsed.data;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'A user with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password || 'password123', 10);

    const newUser = await prisma.user.create({
      data: {
        email,
        password: passwordHash,
        role: role || 'EMPLOYEE',
        employee: {
          create: {
            firstName,
            lastName,
            department,
            position,
            salary: salary ?? 0,
            about: '',
            skills: '',
            interests: '',
            certifications: '',
            avatarUrl: '',
          },
        },
      },
      include: { employee: true },
    });

    res.status(201).json(newUser.employee);
  } catch (error) {
    console.error('[POST /employees]', error);
    res.status(500).json({ message: 'Error onboarding employee' });
  }
});

// PUT /api/employees/:id
router.put('/:id', async (req: AuthRequest, res) => {
  // Fix #8: Validate update fields
  const parsed = updateEmployeeSchema.safeParse({
    ...req.body,
    salary: req.body.salary !== undefined ? parseFloat(req.body.salary) : undefined,
  });
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input.' });
  }

  try {
    const { id } = req.params;
    const isMe = id === 'me';

    let employeeId: number;
    let employeeRecord;

    if (isMe) {
      employeeRecord = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
      if (!employeeRecord) return res.status(404).json({ message: 'Employee not found' });
      employeeId = employeeRecord.id;
    } else {
      employeeId = parseInt(id);
      if (isNaN(employeeId)) return res.status(400).json({ message: 'Invalid employee ID.' });
      employeeRecord = await prisma.employee.findUnique({ where: { id: employeeId } });
      if (!employeeRecord) return res.status(404).json({ message: 'Employee not found' });
    }

    if (employeeRecord.userId !== req.user.userId && req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const updatedEmployee = await prisma.employee.update({
      where: { id: employeeId },
      data: parsed.data,
      include: { user: { select: { email: true, role: true } } },
    });

    res.json(updatedEmployee);
  } catch (error) {
    console.error('[PUT /employees/:id]', error);
    res.status(500).json({ message: 'Error updating employee profile' });
  }
});

export default router;
