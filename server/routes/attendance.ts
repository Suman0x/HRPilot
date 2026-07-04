import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import prisma from '../lib/prisma';

const router = Router();
router.use(authenticate);

/** Returns today's date range [start of day, start of tomorrow] */
function getTodayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  return { start, end };
}

// GET /api/attendance — Fetch attendance logs (filtered by role)
router.get('/', async (req: AuthRequest, res) => {
  try {
    const isEmployee = req.user.role === 'EMPLOYEE';

    let whereClause = {};
    if (isEmployee) {
      const employee = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
      if (!employee) return res.status(404).json({ message: 'Employee profile not found' });
      whereClause = { employeeId: employee.id };
    }

    const attendances = await prisma.attendance.findMany({
      where: whereClause,
      include: {
        employee: {
          include: { user: { select: { email: true, role: true } } },
        },
      },
      orderBy: { date: 'desc' },
    });
    res.json(attendances);
  } catch (error) {
    // Fix #3: Log errors
    console.error('[GET /attendance]', error);
    res.status(500).json({ message: 'Error fetching attendance records' });
  }
});

// GET /api/attendance/status — Current clock-in status (supports employeeId query param for Admin/HR)
router.get('/status', async (req: AuthRequest, res) => {
  try {
    const { employeeId } = req.query;
    let employee;

    if (employeeId && (req.user.role === 'ADMIN' || req.user.role === 'HR')) {
      employee = await prisma.employee.findUnique({ where: { id: parseInt(employeeId as string) } });
    } else {
      employee = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
    }

    if (!employee) return res.status(404).json({ message: 'Employee profile not found' });

    // Fix #7: Scope to today only — stale open sessions don't block tomorrow
    const { start, end } = getTodayRange();
    const activeAttendance = await prisma.attendance.findFirst({
      where: {
        employeeId: employee.id,
        clockOut: null,
        date: { gte: start, lt: end },
      },
    });

    res.json({ isClockedIn: !!activeAttendance, attendance: activeAttendance });
  } catch (error) {
    console.error('[GET /attendance/status]', error);
    res.status(500).json({ message: 'Error fetching attendance status' });
  }
});

// POST /api/attendance/clock-in
router.post('/clock-in', async (req: AuthRequest, res) => {
  try {
    const employee = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
    if (!employee) return res.status(404).json({ message: 'Employee profile not found' });

    // Fix #7: Only check today's open sessions
    const { start, end } = getTodayRange();
    const activeAttendance = await prisma.attendance.findFirst({
      where: {
        employeeId: employee.id,
        clockOut: null,
        date: { gte: start, lt: end },
      },
    });

    if (activeAttendance) {
      return res.status(400).json({ message: 'Already clocked in for today.' });
    }

    const now = new Date();
    const nineAM = new Date();
    nineAM.setHours(9, 0, 0, 0);
    const status = now > nineAM ? 'LATE' : 'PRESENT';

    const attendance = await prisma.attendance.create({
      data: {
        employeeId: employee.id,
        date: now,
        clockIn: now,
        status,
      },
    });
    res.json(attendance);
  } catch (error) {
    console.error('[POST /attendance/clock-in]', error);
    res.status(500).json({ message: 'Error clocking in' });
  }
});

// POST /api/attendance/clock-out
router.post('/clock-out', async (req: AuthRequest, res) => {
  try {
    const employee = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
    if (!employee) return res.status(404).json({ message: 'Employee profile not found' });

    // Fix #7: Only close today's open session
    const { start, end } = getTodayRange();
    const activeAttendance = await prisma.attendance.findFirst({
      where: {
        employeeId: employee.id,
        clockOut: null,
        date: { gte: start, lt: end },
      },
    });

    if (!activeAttendance) {
      return res.status(400).json({ message: 'Not clocked in.' });
    }

    const updated = await prisma.attendance.update({
      where: { id: activeAttendance.id },
      data: { clockOut: new Date() },
    });
    res.json(updated);
  } catch (error) {
    console.error('[POST /attendance/clock-out]', error);
    res.status(500).json({ message: 'Error clocking out' });
  }
});

export default router;
