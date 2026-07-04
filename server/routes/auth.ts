import { Router } from 'express';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../lib/prisma';

const router = Router();

// Fix #1: No hardcoded secret fallback
const JWT_SECRET = process.env.JWT_SECRET!;

// Fix #8: Input validation schema
const loginSchema = z.object({
  email: z.string().email({ message: 'A valid email is required.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
});

router.post('/login', async (req, res) => {
  // Validate input
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input.' });
  }

  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role, email: user.email },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({ token, role: user.role, userId: user.id });
  } catch (error) {
    // Fix #3: Log errors instead of swallowing them
    console.error('[POST /auth/login]', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

const registerSchema = z.object({
  email: z.string().email({ message: 'A valid email is required.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
  firstName: z.string().min(1, { message: 'First name is required.' }),
  lastName: z.string().min(1, { message: 'Last name is required.' }),
  role: z.enum(['EMPLOYEE', 'HR'], { message: 'Role must be EMPLOYEE or HR.' }),
  code: z.string().min(1, { message: 'Verification code is required.' }),
});

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid input.' });
  }

  const { email, password, firstName, lastName, role, code } = parsed.data;

  // Verify email verification code
  if (code !== '123456') {
    return res.status(400).json({ message: 'Invalid or expired verification code.' });
  }

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'A user with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        email,
        password: passwordHash,
        role: role,
        employee: {
          create: {
            firstName,
            lastName,
            department: role === 'HR' ? 'Human Resources' : 'Engineering',
            position: role === 'HR' ? 'HR Assistant' : 'Junior Engineer',
            salary: 45000,
            about: '',
            skills: '',
            interests: '',
            certifications: '',
            avatarUrl: '',
          },
        },
      },
    });

    const token = jwt.sign(
      { userId: newUser.id, role: newUser.role, email: newUser.email },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(201).json({ token, role: newUser.role, userId: newUser.id });
  } catch (error) {
    console.error('[POST /auth/register]', error);
    res.status(500).json({ message: 'Internal server error during registration.' });
  }
});

export default router;
