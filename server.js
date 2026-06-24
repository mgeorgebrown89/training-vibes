import { createServer } from 'http';
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import { wrapper as axiosCookieJar } from 'axios-cookiejar-support';
import { CookieJar } from 'tough-cookie';
import pkg from 'garmin-connect';
const { GarminConnect } = pkg;

const __dir = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dir, 'training-data.json');
const PORT = 3001;

const TICKET_RE = /ticket=([^"]+)"/;
const CSRF_RE = /name="_csrf"\s+value="([^"]+)"/;

const read = () => {
  try { return JSON.parse(readFileSync(FILE, 'utf8')); }
  catch { return { checked: {}, baselineMile: '5:30' }; }
};

const write = (d) => writeFileSync(FILE, JSON.stringify(d, null, 2));

let gc = null;
let gcDisplayName = null;
const pendingMfa = new Map();

const readBody = (req) => new Promise((resolve, reject) => {
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => { try { resolve(JSON.parse(body)); } catch { reject(new Error('bad json')); } });
});

const json = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
};

createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  // Training data
  if (req.url === '/api/data') {
    if (req.method === 'GET') { json(res, 200, read()); return; }
    if (req.method === 'POST') {
      try { write(await readBody(req)); json(res, 200, { ok: true }); }
      catch { res.writeHead(400); res.end(); }
      return;
    }
  }

  // Garmin Connect status
  if (req.url === '/api/garmin/status' && req.method === 'GET') {
    json(res, 200, { connected: !!gc, displayName: gcDisplayName });
    return;
  }

  // Garmin Connect login
  if (req.url === '/api/garmin/login' && req.method === 'POST') {
    try {
      const { username, password } = await readBody(req);
      const client = new GarminConnect({ username, password });
      const jar = new CookieJar();
      axiosCookieJar(client.client.client);
      client.client.client.defaults.jar = jar;

      let mfaHtml = null;
      client.client.handleMFA = (html) => { mfaHtml = html; throw new Error('__MFA_REQUIRED__'); };

      try {
        await client.login();
        const info = await client.getUserProfile();
        gc = client;
        gcDisplayName = info?.displayName || info?.userName || username;
        json(res, 200, { ok: true, displayName: gcDisplayName });
      } catch (e) {
        if (e.message === '__MFA_REQUIRED__' && mfaHtml) {
          const action = ACTION_RE.exec(mfaHtml)?.[1];
          const csrf = CSRF_RE.exec(mfaHtml)?.[1];
          const qsMatch = /id="queryString"\s+value="([^"]+)"/.exec(mfaHtml);
          const qs = (qsMatch?.[1] || '').replace(/&amp;/g, '&');
          const signinUrl = client.client.url.GARMIN_SSO + '/verifyMFA/loginEnterMfaCode?' + qs;
          const fromPage = /name="fromPage"\s+value="([^"]+)"/.exec(mfaHtml)?.[1] || '';
          const sessionId = randomUUID();
          pendingMfa.set(sessionId, { client, signinUrl, csrf, fromPage, username });
          json(res, 200, { mfaRequired: true, sessionId });
        } else {
          json(res, 401, { error: e.message || 'Login failed' });
        }
      }
    } catch (e) {
      json(res, 400, { error: e.message });
    }
    return;
  }

  // Garmin Connect MFA verification
  if (req.url === '/api/garmin/mfa' && req.method === 'POST') {
    try {
      const { sessionId, mfaCode } = await readBody(req);
      const pending = pendingMfa.get(sessionId);
      if (!pending) { json(res, 400, { error: 'MFA session expired — please log in again' }); return; }
      pendingMfa.delete(sessionId);

      const { client, signinUrl, csrf, fromPage, username } = pending;
      const jar = client.client.client.defaults.jar;
      const jarCookies = jar ? jar.getCookiesSync(signinUrl) : [];
      const formBody = [
        csrf ? `_csrf=${encodeURIComponent(csrf)}` : '',
        `mfa-code=${encodeURIComponent(mfaCode)}`,
        `embed=true`,
        fromPage ? `fromPage=${encodeURIComponent(fromPage)}` : '',
      ].filter(Boolean).join('&');
      const mfaAxios = await client.client.client.post(signinUrl, formBody, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Origin': 'https://sso.garmin.com',
          'Referer': signinUrl,
        },
        maxRedirects: 0,
        validateStatus: s => s < 500,
      });

      const location = mfaAxios.headers?.location || '';
      const bodyStr = typeof mfaAxios.data === 'string' ? mfaAxios.data : String(mfaAxios.data ?? '');

      if (!location) { json(res, 401, { error: 'Invalid MFA code' }); return; }

      // Walk redirect chain step by step — ticket appears in a Location header or intermediate body
      let currentUrl = location;
      let ticket = null;
      for (let hop = 0; hop < 6 && !ticket; hop++) {
        const resp = await client.client.client.get(currentUrl, {
          maxRedirects: 0,
          validateStatus: s => s < 500,
        });
        const bodyStr = typeof resp.data === 'string' ? resp.data : '';
        const nextLoc = resp.headers?.location || '';

        const bodyMatch = /[?&]ticket=([^&"' ]+)/.exec(bodyStr) || TICKET_RE.exec(bodyStr);
        if (bodyMatch) { ticket = bodyMatch[1]; break; }

        if (nextLoc) {
          const locMatch = /[?&]ticket=([^&"' ]+)/.exec(nextLoc);
          if (locMatch) { ticket = locMatch[1]; break; }
          currentUrl = nextLoc;
        } else {
          break;
        }
      }
      if (!ticket) { json(res, 401, { error: 'Could not find auth ticket — try logging in again' }); return; }
      const oauth1 = await client.client.getOauth1Token(ticket);
      await client.client.exchange(oauth1);

      let info = null;
      try { info = await client.getUserProfile(); } catch {}
      gc = client;
      gcDisplayName = info?.displayName || info?.userName || info?.screenName || username;
      json(res, 200, { ok: true, displayName: gcDisplayName });
    } catch (e) {
      json(res, 401, { error: e.message || 'MFA verification failed' });
    }
    return;
  }

  // Garmin Connect logout
  if (req.url === '/api/garmin/logout' && req.method === 'POST') {
    gc = null; gcDisplayName = null;
    json(res, 200, { ok: true });
    return;
  }

  // Push workout to Garmin Connect
  if (req.url === '/api/garmin/workout' && req.method === 'POST') {
    if (!gc) { json(res, 401, { error: 'Not connected to Garmin Connect' }); return; }
    try {
      const workout = await readBody(req);
      const result = await gc.addWorkout(workout);
      json(res, 200, { ok: true, workoutId: result?.workoutId });
    } catch (e) {
      json(res, 500, { error: e.message || 'Failed to create workout' });
    }
    return;
  }

  res.writeHead(404); res.end();
}).listen(PORT, () => console.log(`[data] :${PORT}`));
