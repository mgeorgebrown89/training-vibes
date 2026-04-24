import { createServer } from 'http';
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dir, 'training-data.json');
const PORT = 3001;

const read = () => {
  try { return JSON.parse(readFileSync(FILE, 'utf8')); }
  catch { return { checked: {}, baselineMile: '5:30' }; }
};

const write = (d) => writeFileSync(FILE, JSON.stringify(d, null, 2));

createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  if (req.url !== '/api/data') { res.writeHead(404); res.end(); return; }

  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(read()));
    return;
  }

  if (req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try { write(JSON.parse(body)); res.writeHead(200); res.end('{"ok":true}'); }
      catch { res.writeHead(400); res.end(); }
    });
    return;
  }

  res.writeHead(405); res.end();
}).listen(PORT, () => console.log(`[data] :${PORT}`));
