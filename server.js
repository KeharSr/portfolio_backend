import app from './src/app.js';
import prisma from './src/config/prisma.js';
import { port } from './src/config/env.js';

const server = app.listen(port, () => {
  console.log(`Portfolio API running on http://localhost:${port}/api`);
});

let shuttingDown = false;

const shutdown = (signal, exitCode = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received, shutting down...`);

  // Bound the drain time so a stuck request cannot prevent a deployment from stopping.
  const timeout = setTimeout(() => {
    console.error('Shutdown timed out');
    process.exit(1);
  }, 10_000);
  timeout.unref();

  server.close(async (error) => {
    try {
      if (error) {
        console.error('Server close failed', error);
        exitCode = 1;
      }
      await prisma.$disconnect();
      process.exitCode = exitCode;
    } catch (err) {
      console.error('Shutdown failed', err);
      process.exitCode = 1;
    } finally {
      clearTimeout(timeout);
    }
  });
  server.closeIdleConnections();
};

server.on('error', (error) => {
  console.error('Server failed', error);
  shutdown('Server error', 1);
});

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
