import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import turnHandler from './api/turn.js';
import studioHandler from './api/studio.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

function isAllowedOrigin(origin) {
  if (!origin) return true; // allow curl, health checks, server-to-server

  const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (extraOrigins.includes(origin)) {
    return true;
  }

  // In production, restrict strictly to explicitly configured ALLOWED_ORIGINS
  if (process.env.NODE_ENV === 'production') {
    return false;
  }

  // In local development, also allow localhost / 127.0.0.1
  try {
    const url = new URL(origin);
    if (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

app.use(
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);

app.use(express.json({ limit: '64kb' }));
app.use(express.static('public'));

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'thinkpath-ai-backend' });
});

app.all('/api/turn', turnHandler);
app.all('/api/studio', studioHandler);

app.listen(PORT, HOST, () => {
  console.log(`ThinkPath AI backend listening on http://${HOST}:${PORT}`);
});
