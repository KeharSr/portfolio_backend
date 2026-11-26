import { PrismaClient } from '@prisma/client';
import { nodeEnv } from './env.js';

const prisma = new PrismaClient({
  log: nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
});

export default prisma;
