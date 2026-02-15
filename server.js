const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8787;

const dataDir = path.join(__dirname, 'data');
const historyFile = path.join(dataDir, 'history.json');

function ensureStorage() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(historyFile)) fs.writeFileSync(historyFile, '[]', 'utf8');
}

function readHistory() {
  ensureStorage();
  try {
    const raw = fs.readFileSync(historyFile, 'utf8');
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeHistory(arr) {
  fs.writeFileSync(historyFile, JSON.stringify(arr, null, 2), 'utf8');
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

app.use(express.json());
app.use(express.static(__dirname));

app.get('/api/history', (_req, res) => {
  res.json(readHistory());
});

app.post('/api/history', (req, res) => {
  const { prize } = req.body || {};
  if (typeof prize !== 'number') {
    return res.status(400).json({ error: 'prize must be number' });
  }

  const history = readHistory();
  const item = {
    prize,
    ip: getClientIp(req),
    at: new Date().toISOString(),
  };
  history.push(item);

  // 只保留最近 300 条，避免文件无限增长
  const trimmed = history.slice(-300);
  writeHistory(trimmed);

  res.json({ ok: true, item });
});

app.listen(PORT, () => {
  console.log(`红包转盘服务已启动: http://localhost:${PORT}`);
});
