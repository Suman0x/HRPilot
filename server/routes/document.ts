import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { z } from 'zod';
import prisma from '../lib/prisma';

const router = Router();
router.use(authenticate);

const createDocSchema = z.object({
  name: z.string().min(1, { message: 'Document name is required.' }),
  fileSize: z.string().optional(),
});

// GET /api/employees/:id/documents
router.get('/:id/documents', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    let employeeId: number;

    if (id === 'me') {
      const emp = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
      if (!emp) return res.status(404).json({ message: 'Employee not found.' });
      employeeId = emp.id;
    } else {
      employeeId = parseInt(id);
    }

    if (isNaN(employeeId)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    // Auth check: Regular employee can only view their own documents
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) return res.status(404).json({ message: 'Employee not found.' });

    if (employee.userId !== req.user.userId && req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const docs = await prisma.document.findMany({
      where: { employeeId },
      orderBy: { uploadedAt: 'desc' },
    });

    res.json(docs);
  } catch (error) {
    console.error('[GET /employees/:id/documents]', error);
    res.status(500).json({ message: 'Error fetching documents.' });
  }
});

// POST /api/employees/:id/documents
router.post('/:id/documents', async (req: AuthRequest, res) => {
  const parsed = createDocSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input.' });
  }

  try {
    const { id } = req.params;
    let employeeId: number;

    if (id === 'me') {
      const emp = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
      if (!emp) return res.status(404).json({ message: 'Employee not found.' });
      employeeId = emp.id;
    } else {
      employeeId = parseInt(id);
    }

    if (isNaN(employeeId)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) return res.status(404).json({ message: 'Employee not found.' });

    if (employee.userId !== req.user.userId && req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const { name, fileSize } = parsed.data;

    // Create a dummy fileUrl (in a real app this is S3/Storage)
    const fileUrl = `/uploads/${encodeURIComponent(name)}`;

    const newDoc = await prisma.document.create({
      data: {
        employeeId,
        name,
        fileUrl,
        fileSize: fileSize || '120 KB',
      },
    });

    res.status(201).json(newDoc);
  } catch (error) {
    console.error('[POST /employees/:id/documents]', error);
    res.status(500).json({ message: 'Error uploading document.' });
  }
});

// DELETE /api/employees/:id/documents/:docId
router.delete('/:id/documents/:docId', async (req: AuthRequest, res) => {
  try {
    const { id, docId } = req.params;
    let employeeId: number;

    if (id === 'me') {
      const emp = await prisma.employee.findUnique({ where: { userId: req.user.userId } });
      if (!emp) return res.status(404).json({ message: 'Employee not found.' });
      employeeId = emp.id;
    } else {
      employeeId = parseInt(id);
    }

    if (isNaN(employeeId) || isNaN(parseInt(docId))) {
      return res.status(400).json({ message: 'Invalid ID parameters.' });
    }

    const doc = await prisma.document.findUnique({ where: { id: parseInt(docId) } });
    if (!doc || doc.employeeId !== employeeId) {
      return res.status(404).json({ message: 'Document not found.' });
    }

    const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) return res.status(404).json({ message: 'Employee not found.' });

    if (employee.userId !== req.user.userId && req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
      return res.status(403).json({ message: 'Access denied.' });
    }

    await prisma.document.delete({ where: { id: parseInt(docId) } });
    res.json({ message: 'Document deleted successfully.' });
  } catch (error) {
    console.error('[DELETE /employees/:id/documents/:docId]', error);
    res.status(500).json({ message: 'Error deleting document.' });
  }
});

export default router;
