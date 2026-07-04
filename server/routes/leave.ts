import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { z } from 'zod';
import prisma from '../lib/prisma';

const router = Router();
router.use(authenticate);

// Fix #8: Validation schemas (zod v4 compatible)
const createLeaveSchema = z.object({
  type: z.enum(['ANNUAL', 'SICK', 'CASUAL'] as const),
  startDate: z.string().refine((d) => !isNaN(Date.parse(d)), { message: 'startDate must be a valid date.' }),
  endDate: z.string().refine((d) => !isNaN(Date.parse(d)), { message: 'endDate must be a valid date.' }),
  reason: z.string().min(5, { message: 'Please provide a reason (min 5 characters).' }),
}).refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
  message: 'endDate must be on or after startDate.',
  path: ['endDate'],
});

const updateStatusSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'PENDING'] as const),
  adminComment: z.string().optional().nullable(),
});

// Fix #6: Leave quota/balance config lives on the server
const LEAVE_QUOTAS: Record<string, number> = {
  ANNUAL: 21,
  SICK: 7,
  CASUAL: 5,
};

// GET /api/leaves/balance — Serve leave balance from the server (supports employeeId query param for Admin/HR)
router.get('/balance', async (req: AuthRequest, res) => {
  try {
    const { employeeId } = req.query;
    let employee;

    if (employeeId && (req.user.role === 'ADMIN' || req.user.role === 'HR')) {
      employee = await prisma.employee.findUnique({ where: { id: parseInt(employeeId as string) } });
    } else {
      employee = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
    }

    if (!employee) return res.status(404).json({ message: 'Employee not found' });

    const approvedLeaves = await prisma.leaveRequest.findMany({
      where: { employeeId: employee.id, status: 'APPROVED' },
    });

    const used: Record<string, number> = { ANNUAL: 0, SICK: 0, CASUAL: 0 };
    for (const leave of approvedLeaves) {
      const type = leave.type;
      if (type in used) {
        const days =
          Math.ceil(
            (new Date(leave.endDate).getTime() - new Date(leave.startDate).getTime()) /
              (1000 * 60 * 60 * 24)
          ) + 1;
        used[type] += days;
      }
    }

    const balance = Object.entries(LEAVE_QUOTAS).map(([type, quota]) => ({
      type,
      quota,
      used: used[type] || 0,
      remaining: quota - (used[type] || 0),
    }));

    res.json(balance);
  } catch (error) {
    console.error('[GET /leaves/balance]', error);
    res.status(500).json({ message: 'Error calculating leave balance' });
  }
});

// GET /api/leaves — Fetch leave requests (filtered by role)
router.get('/', async (req: AuthRequest, res) => {
  try {
    const isEmployee = req.user.role === 'EMPLOYEE';

    let whereClause = {};
    if (isEmployee) {
      const employee = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
      if (!employee) return res.status(404).json({ message: 'Employee profile not found' });
      whereClause = { employeeId: employee.id };
    }

    const leaves = await prisma.leaveRequest.findMany({
      where: whereClause,
      include: {
        employee: {
          include: { user: { select: { email: true, role: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(leaves);
  } catch (error) {
    console.error('[GET /leaves]', error);
    res.status(500).json({ message: 'Error fetching leave requests' });
  }
});

// POST /api/leaves — Create a leave request
router.post('/', async (req: AuthRequest, res) => {
  const parsed = createLeaveSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input.' });
  }

  try {
    const employee = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
    if (!employee) return res.status(404).json({ message: 'Employee profile not found' });

    const { type, startDate, endDate, reason } = parsed.data;

    const leave = await prisma.leaveRequest.create({
      data: {
        employeeId: employee.id,
        type,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason,
        status: 'PENDING',
      },
    });
    res.json(leave);
  } catch (error) {
    console.error('[POST /leaves]', error);
    res.status(500).json({ message: 'Error creating leave request' });
  }
});

// PATCH /api/leaves/:id/status — Approve or reject (ADMIN/HR only)
router.patch('/:id/status', async (req: AuthRequest, res) => {
  if (req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
    return res.status(403).json({ message: 'Access denied. ADMIN or HR role required.' });
  }

  const parsed = updateStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid status.' });
  }

  const { id } = req.params;
  const { status, adminComment } = parsed.data;

  try {
    const updated = await prisma.leaveRequest.update({
      where: { id: parseInt(id) },
      data: { 
        status,
        adminComment: adminComment || null
      },
    });
    res.json(updated);
  } catch (error) {
    console.error('[PATCH /leaves/:id/status]', error);
    res.status(500).json({ message: 'Error updating leave request status' });
  }
});

export default router;
