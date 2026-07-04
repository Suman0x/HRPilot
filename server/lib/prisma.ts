import { PrismaClient } from '@prisma/client';

// Single shared instance across the entire server
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
});

export default prisma;
