import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Store, createRepos } from './store.js';
import { sameOriginGuard } from './auth.js';
import { createApi } from './routes.js';
import { publicProviderInfo } from './voice/provider.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

export function createApp({ dataFile = process.env.DATA_FILE || path.join(root, 'data', 'app.json') } = {}) {
  const store = new Store(dataFile);
  const repos = createRepos(store);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '256kb' }));
  app.use('/api', sameOriginGuard);
  app.use('/api', createApi(repos));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'not_found', message: 'Unknown API route.' });
  });

  const dist = path.join(root, 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist, { index: false, maxAge: '1h', setHeaders: (res, filePath) => {
      if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) res.setHeader('Cache-Control', 'no-cache');
    } }));
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      if (req.path.startsWith('/api')) return next();
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(path.join(dist, 'index.html'));
    });
  } else {
    app.use((_req, res) => {
      res.status(503).type('text/plain').send('Client bundle not built yet. Run "npm run build" first.');
    });
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error('[api] unhandled error:', err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'server_error', message: 'Something went wrong on our side. Please try again.' });
  });

  return { app, repos, store };
}

if (process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT || 3000);
  const { app } = createApp();
  app.listen(port, '0.0.0.0', () => {
    const voice = publicProviderInfo();
    console.log(`listening on http://0.0.0.0:${port}`);
    console.log(`voice mode: ${voice.mode}${voice.configured ? ` (${voice.provider})` : ' — demo engine, no provider configured'}`);
  });
}
