import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createApp } from './server/app.ts';
import { loadConfig } from './server/core/config.ts';
import { logger } from './server/core/logger.ts';

async function startServer() {
  const config = loadConfig();
  const { app } = createApp(config);

  if (config.appEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(config.port, '0.0.0.0', () => {
    logger.info('server', `AI Advertising and Marketing Studio running on http://0.0.0.0:${config.port}`, {
      demoMode: config.demoMode,
      env: config.appEnv,
    });
  });
}

startServer().catch((err) => {
  logger.error('server', 'Fatal startup error', { error: String(err) });
  process.exit(1);
});
