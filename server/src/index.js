require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { connectDb } = require('./db');
const topicsRouter = require('./routes/topics');
const { ensureDirs, VIDEO_DIR, ASSET_DIR } = require('./services/videoRenderer');

const app = express();
const port = Number(process.env.PORT) || 4000;

ensureDirs();

app.use(cors({ origin: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/media/videos', express.static(VIDEO_DIR));
app.use('/media/assets', express.static(ASSET_DIR));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'shortform-server' });
});

app.use('/api/topics', topicsRouter);

app.use((error, _req, res, _next) => {
  console.error(error);
  const status = error.status || 500;
  res.status(status).json({
    error: error.message || '서버 오류가 발생했습니다.',
  });
});

async function start() {
  await connectDb();
  app.listen(port, () => {
    console.log(`API running on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
