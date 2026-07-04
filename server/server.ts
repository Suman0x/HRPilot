import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

// ── Critical env-var guard ──────────────────────────────────────
if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not set. Server will not start.');
  process.exit(1);
}

import authRoutes from './routes/auth';
import employeeRoutes from './routes/employee';
import attendanceRoutes from './routes/attendance';
import leaveRoutes from './routes/leave';
import documentRoutes from './routes/document';

const app = express();
const PORT = process.env.PORT || 5000;

// ── Fix #2: Restrict CORS to known origins only ─────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',');
app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server calls (no origin) or listed origins
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: origin '${origin}' not allowed`));
    }
  },
  credentials: true,
}));

app.use(express.json());

// ── Routes ───────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/employees', documentRoutes); // Document actions are scoped under employees
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leaves', leaveRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
