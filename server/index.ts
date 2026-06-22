import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleInterpret } from './interpret.js';

const app = express();
const port = Number(process.env.PORT || 8788);
app.disable('x-powered-by');
app.use(cors({ origin: /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/ }));
app.use(express.json({ limit: '12kb' }));

app.post('/api/interpret', async (req, res) => {
  const result = await handleInterpret(req.body, req.ip || 'unknown');
  res.status(result.status).json(result.body);
});

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(root, 'dist')));
  app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));
}

app.listen(port, '0.0.0.0', () => console.log(`灵宠命书服务已启动：http://127.0.0.1:${port}`));
