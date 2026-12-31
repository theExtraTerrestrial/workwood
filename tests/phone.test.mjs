// Workwood on the phone, end to end against the real service in a throwaway HOME (see sandbox.mjs): the setup page,
// the certificate, pairing, what a phone may do, previews from the app's own address, revoking, and notifications
// (decrypted here with the phone's keys, as a phone's browser would). The Windows window is played by the test: it
// tells the service the PC's address, as the real one does from Windows.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';
import crypto from 'node:crypto';
import { makeSandbox, startService, claimPorts, removeSandbox } from './sandbox.mjs';

let sb, svc, pushSrv;
const IP = '192.168.77.5', PORT = await claimPorts() + 90, INNER = PORT + 1, KEYDIR = () => path.join(sb.root, 'phone');
const NAMED = `testpc.local:${PORT}`;   // the PC by its name on the home network, as Windows answers for it
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, what, ms = 20000) {
  const end = performance.now() + ms; let last;
  while (performance.now() < end) { try { last = await fn(); if (last) return last; } catch (e) { last = e; } await sleep(60); }
  throw new Error('timed out waiting for ' + what + (last instanceof Error ? ': ' + last.message : ''));
}
// A request to the phone port, as a phone on the Wi-Fi makes it: to the PC's address, trusting only Workwood's authority.
function req(p, { secure = true, method = 'GET', headers = {}, body, host = `${IP}:${PORT}` } = {}) {
  return new Promise((resolve, reject) => {
    const opts = { host: '127.0.0.1', port: INNER, path: p, method, headers: { host, ...headers } };
    if (secure) Object.assign(opts, { ca: fs.readFileSync(path.join(KEYDIR(), 'ca.crt')), servername: '', checkServerIdentity: (h, cert) => tls.checkServerIdentity(host.startsWith(NAMED) ? 'testpc.local' : IP, cert), agent: false });
    const r = (secure ? https : http).request(opts, res => { const c = []; res.on('data', d => c.push(d)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(c) })); });
    r.on('error', reject); if (body) r.write(typeof body === 'string' ? body : JSON.stringify(body)); r.end();
  });
}
const api = (key, p, body, host) => req('/api/' + p, { method: body ? 'POST' : 'GET', headers: { 'x-workwood-token': key, 'content-type': 'application/json' }, body, host }).then(r => ({ status: r.status, body: JSON.parse(r.body.toString() || '{}') }));
const relay = (ip = IP) => svc.call('phone/relay', { ips: [ip, '172.20.0.9', '8.8.8.8'], name: 'TESTPC', listening: true });
const fingerprint = f => new crypto.X509Certificate(fs.readFileSync(path.join(KEYDIR(), f))).fingerprint256;
async function pair() {
  const st = (await svc.call('phone')).body, code = new URL(st.url).searchParams.get('pair');
  const r = await req('/?pair=' + code, { headers: { 'user-agent': 'Mozilla/5.0 (Linux; Android 15; Pixel 9 Build/AP3A) Chrome/131 Mobile' } });
  assert.equal(r.status, 303);
  return { code, key: /ww=([^;]+)/.exec(r.headers['set-cookie'][0])[1] };
}

// The push service a phone's browser would use: it keeps what it is sent.
const got = [];
before(async () => {
  sb = makeSandbox();
  pushSrv = http.createServer((q, s) => { const c = []; q.on('data', d => c.push(d)); q.on('end', () => { got.push({ path: q.url, headers: q.headers, body: Buffer.concat(c) }); s.writeHead(q.url.includes('gone') ? 410 : 201); s.end(); }); });
  await new Promise(r => pushSrv.listen(0, '127.0.0.1', r));
  svc = await startService(sb, { WORKWOOD_PHONE_DIR: path.join(sb.root, 'phone'), WORKWOOD_PHONE_PORT: String(PORT), WORKWOOD_PHONE_INNER: String(INNER), WORKWOOD_PHONE_HOST: '127.0.0.1',
    WORKWOOD_PHONE_WSL: '1', WORKWOOD_PUSH_HTTP: '1', WORKWOOD_PREVIEW_KEY: 'pvkey', WORKWOOD_PC_HOLD: '4000', WORKWOOD_PC_QUIET: '5000' });
});
after(() => { svc?.stop(); pushSrv?.close(); if (sb && !process.env.KEEP_SANDBOX) removeSandbox(sb); });

test('the phone is off until turned on, and nothing listens', async () => {
  const st = (await svc.call('phone')).body;
  assert.equal(st.on, false); assert.equal(st.url, null); assert.deepEqual(st.phones, []);
  await assert.rejects(req('/', { secure: false }));
  assert.deepEqual((await svc.call('phone/relay', { ips: [IP] })).body, { on: false, port: PORT, inner: INNER, lanes: [] });
});

test('turned on: a pairing code for the address the Windows window reports, and a certificate only for home addresses', async () => {
  assert.equal((await svc.call('phone/on', { on: true })).status, 200);
  await relay();
  const st = await until(async () => { const s = (await svc.call('phone')).body; return s.listening && s.ips.length && s; }, 'the phone port');
  assert.deepEqual(st.ips, [IP, '172.20.0.9']);   // public addresses are left out; home Wi-Fi first
  assert.equal(st.name, 'TESTPC'); assert.equal(st.wsl, true);
  assert.match(st.url, new RegExp(`^http://${IP.replace(/\./g, '\\.')}:${PORT}/\\?pair=[\\w-]{20,}$`));
  assert.ok(st.until > Date.now() + 9 * 60_000);
  const ca = new crypto.X509Certificate(fs.readFileSync(path.join(KEYDIR(), 'ca.crt'))), srv = await until(async () => {
    const c = new crypto.X509Certificate(fs.readFileSync(path.join(KEYDIR(), 'server.crt'))); return c.subjectAltName.includes('testpc') && c; }, 'a certificate with the address and name');
  assert.ok(srv.verify(ca.publicKey)); assert.ok(ca.ca);
  assert.match(srv.subjectAltName, /DNS:testpc\.local/); assert.doesNotMatch(srv.subjectAltName, /8\.8\.8\.8/);
  assert.equal((fs.statSync(path.join(KEYDIR(), 'ca.key')).mode & 0o077), 0, 'the authority key is private');
  // both start an hour back, so a clock a little behind (a phone's, or this PC's set back by WSL) finds them valid
  for (const c of [ca, srv]) assert.ok(Date.parse(c.validFrom) < Date.now() - 50 * 60_000, c.validFrom);
});

test('plain HTTP gives only the setup page and the certificate; other hosts are refused', async () => {
  const code = new URL((await svc.call('phone')).body.url).searchParams.get('pair');
  const r = await req('/?pair=' + code, { secure: false });
  assert.equal(r.status, 200);
  const html = r.body.toString();
  assert.ok(html.includes(`https://${IP}:${PORT}/?pair=${code}`)); assert.ok(html.includes('TESTPC'));
  assert.ok(html.includes(`'https://${NAMED}'`), 'the setup page tries the PC by its name');
  const crt = await req('/workwood.crt', { secure: false });
  assert.equal(crt.headers['content-type'], 'application/x-x509-ca-cert');
  assert.ok(new crypto.X509Certificate(crt.body).ca);
  assert.equal((await req('/api/sessions', { secure: false })).status, 302);
  assert.equal((await req('/', { secure: false, host: 'evil.example:' + PORT })).status, 403);
  assert.equal((await req('/', { host: 'evil.example:' + PORT })).status, 403);
  assert.ok((await svc.call('phone')).body.setupSeen > Date.now() - 5000);
  assert.equal((await req('/phone/ping')).headers['access-control-allow-origin'], '*');
});

test('a pairing code pairs one phone; its key opens the app, and a used or wrong code does not', async () => {
  assert.equal((await req('/')).status, 401);
  assert.equal((await req('/?pair=not-a-real-code-at-all')).status, 410);
  const { code, key } = await pair();
  assert.equal((await req('/?pair=' + code)).status, 410, 'one phone per code');
  const st = (await svc.call('phone')).body;
  assert.equal(st.phones.length, 1); assert.equal(st.phones[0].name, 'Pixel 9');
  assert.notEqual(new URL(st.url).searchParams.get('pair'), code, 'a new code shows once one is used');
  const r = await req('/', { headers: { cookie: 'ww=' + key } });
  assert.equal(r.status, 200);
  const html = r.body.toString();
  assert.ok(html.includes(`data-token="${key}" data-phone="1"`)); assert.ok(html.includes('rel="manifest"'));
  assert.equal(r.headers['x-frame-options'], 'DENY');
  assert.ok(!html.includes('test-token'), 'the desktop token never reaches the phone');
  assert.match(fs.readFileSync(path.join(KEYDIR(), 'phones.json'), 'utf8'), /"keys"/);
  assert.ok(!fs.readFileSync(path.join(KEYDIR(), 'phones.json'), 'utf8').includes(key), 'only a hash of the key is kept');
});

test('a phone may look and answer, not change Workwood or open a terminal; its key is no good on the PC side', async () => {
  const { key } = await pair();
  assert.equal((await api(key, 'sessions/' + sb.sessions.alphaLive)).status, 200);
  const me = await api(key, 'phone/me');
  assert.equal(me.status, 200); assert.equal(me.body.pc, 'TESTPC'); assert.match(me.body.vapid, /^[\w-]{80,}$/);
  assert.deepEqual(me.body.kinds, { needs: true, turn: true, stopped: true, cleared: true, near: false, cool: false, context: false });
  for (const [p, b] of [['phone', null], ['phone/on', { on: false }], ['settings', { bypass: true }], ['report', {}], ['sessions/' + sb.sessions.alphaLive + '/term', {}], ['open-editor', { sessionId: sb.sessions.alphaLive }], ['profiles/live/login', {}]])
    assert.equal((await api(key, p, b)).status, 403, p);
  // of the settings, only a session's pin, and nothing along with it
  assert.equal((await api(key, 'settings', { pin: sb.sessions.alphaLive, on: true, bypass: true })).status, 403);
  assert.deepEqual((await api(key, 'settings', { pin: sb.sessions.alphaLive, on: true })).body.pinned, [sb.sessions.alphaLive]);
  assert.deepEqual((await api(key, 'settings', { pin: sb.sessions.alphaLive, on: false })).body.pinned, []);
  assert.equal((await api(key, `sessions/${sb.sessions.alphaLive}/color`, { color: 'teal' })).status, 200);   // and its colour, as its name
  assert.equal((await api('test-token', 'sessions/' + sb.sessions.alphaLive)).status, 401, 'the desktop token is not a phone key');
  const local = await fetch(new URL('/api/sessions/' + sb.sessions.alphaLive, svc.address), { headers: { 'x-workwood-token': key } });
  assert.equal(local.status, 403);
});

test('previews come from the app\'s address with a sandbox header', async () => {
  const { key } = await pair();
  fs.writeFileSync(path.join(sb.projects.alpha, 'page.html'), '<h1>Hi</h1>');
  const p = '/preview/pvkey/' + sb.sessions.alphaLive + sb.projects.alpha.split('/').map(encodeURIComponent).join('/') + '/page.html';
  const r = await req(p);
  assert.equal(r.status, 200); assert.equal(r.body.toString(), '<h1>Hi</h1>');
  assert.match(r.headers['content-security-policy'], /^sandbox allow-scripts/); assert.doesNotMatch(r.headers['content-security-policy'], /allow-same-origin/);
  assert.equal((await req(p.replace('pvkey', 'wrong'))).status, 403);
  void key;
});

test('the Home Screen app pairs itself from an install code, as the same phone', async () => {
  const { key } = await pair(), me = (await api(key, 'phone/me')).body, n = (await svc.call('phone')).body.phones.length;
  const r = await req('/?pair=' + me.install);
  assert.equal(r.status, 303);
  const key2 = /ww=([^;]+)/.exec(r.headers['set-cookie'][0])[1];
  assert.notEqual(key2, key);
  assert.equal((await api(key2, 'phone/me')).body.id, me.id);
  assert.equal((await svc.call('phone')).body.phones.length, n);
  const man = JSON.parse((await req('/manifest.webmanifest?i=' + me.install)).body);
  assert.equal(man.start_url, '/?pair=' + me.install); assert.equal(man.display, 'standalone');
});

test('a phone paired again is the same phone, with its settings; by the PC\'s name it outlasts an address change', async () => {
  const { key } = await pair(), me = (await api(key, 'phone/me', { kinds: { near: true } })).body, n = (await svc.call('phone')).body.phones.length;
  assert.equal((await svc.call('phone')).body.phones.find(x => x.id === me.id).via, IP);
  assert.equal((await svc.call('phone/repair', { id: 'nope' })).status, 404);
  const rep = (await svc.call('phone/repair', { id: me.id })).body, code = new URL(rep.url).searchParams.get('pair');
  assert.match(rep.url, new RegExp(`^http://${IP.replace(/\./g, '\\.')}:${PORT}/\\?pair=`)); assert.ok(rep.until > Date.now() + 9 * 60_000);
  assert.equal((await svc.call('phone/repair', { id: me.id })).body.url, rep.url, 'the same code while it shows');
  // the phone opens it at the PC's name: the certificate is good for it, and the phone is itself again
  const r = await req('/?pair=' + code, { host: NAMED });
  assert.equal(r.status, 303);
  const key2 = /ww=([^;]+)/.exec(r.headers['set-cookie'][0])[1], again = (await api(key2, 'phone/me', null, NAMED)).body;
  assert.equal(again.id, me.id); assert.equal(again.name, me.name); assert.equal(again.kinds.near, true);
  assert.equal((await req('/?pair=' + code, { host: NAMED })).status, 410, 'once only');
  let st = (await svc.call('phone')).body;
  assert.equal(st.phones.length, n); assert.equal(st.local, 'testpc.local');
  assert.equal(st.phones.find(x => x.id === me.id).via, 'testpc.local');
  // the router gives the PC another address: the phone that knows the PC by its old address is shown as lost
  const other = await pair(), otherId = (await api(other.key, 'phone/me')).body.id;
  await relay('192.168.77.40');
  st = await until(async () => { const s = (await svc.call('phone')).body; return s.ips[0] === '192.168.77.40' && s; }, 'the new address');
  assert.equal(st.phones.find(x => x.id === otherId).lost, true);
  assert.equal(st.phones.find(x => x.id === me.id).lost, false);
  const certHas = ip => new crypto.X509Certificate(fs.readFileSync(path.join(KEYDIR(), 'server.crt'))).subjectAltName.includes(ip);
  await until(() => certHas('192.168.77.40'), 'a certificate for the new address');
  assert.equal((await api(key2, 'phone/me', null, NAMED)).status, 200, 'the phone by name, after the change');
  await assert.rejects(req('/', { headers: { cookie: 'ww=' + other.key } }), /altnames/, 'the old address is no longer this PC');
  await relay();
  await until(() => certHas(IP + ',') || certHas(IP), 'the first address back');
});

// The phone's side of Web Push: its keys, and decrypting what arrives (RFC 8291).
function phoneKeys() { const e = crypto.createECDH('prime256v1'); e.generateKeys(); return { e, auth: crypto.randomBytes(16) }; }
function decrypt({ e, auth }, body) {
  const salt = body.subarray(0, 16), idlen = body[20], as = body.subarray(21, 21 + idlen), data = body.subarray(21 + idlen);
  const h = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
  const ikm = h(h(auth, e.computeSecret(as)), Buffer.concat([Buffer.from('WebPush: info\0'), e.getPublicKey(), as, Buffer.from([1])])), prk = h(salt, ikm);
  const d = crypto.createDecipheriv('aes-128-gcm', h(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), h(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12));
  d.setAuthTag(data.subarray(-16));
  const out = Buffer.concat([d.update(data.subarray(0, -16)), d.final()]);
  assert.equal(out.at(-1), 2);
  return JSON.parse(out.subarray(0, -1).toString());
}

test('a turn that ends is told to the phone, encrypted and signed; not while the phone looks at that session', async () => {
  const { key } = await pair(), k = phoneKeys(), me = (await api(key, 'phone/me')).body;
  const sub = { endpoint: `http://127.0.0.1:${pushSrv.address().port}/push/${me.id}`, keys: { p256dh: k.e.getPublicKey().toString('base64url'), auth: k.auth.toString('base64url') } };
  assert.equal((await api(key, 'phone/me', { push: sub })).body.push, true);
  const mine = () => got.filter(g => g.path === '/push/' + me.id);
  const r = await svc.call('sessions', { cwd: sb.projects.alpha, profile: 'live', text: 'Say hello' });
  assert.equal(r.status, 200);
  const id = r.body.sessionId;
  const g = await until(() => mine()[0], 'a push', 30000);
  const m = decrypt(k, g.body);
  assert.equal(m.kind, 'turn'); assert.equal(m.session, id); assert.ok(m.title);
  assert.equal(g.headers['content-encoding'], 'aes128gcm');
  const [, jwt, vk] = /^vapid t=([^,]+), k=(\S+)$/.exec(g.headers.authorization);
  assert.equal(vk, me.vapid);
  const [h64, c64, s64] = jwt.split('.'), claims = JSON.parse(Buffer.from(c64, 'base64url'));
  assert.equal(claims.aud, `http://127.0.0.1:${pushSrv.address().port}`);
  const pub = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: Buffer.from(vk, 'base64url').subarray(1, 33).toString('base64url'), y: Buffer.from(vk, 'base64url').subarray(33).toString('base64url') }, format: 'jwk' });
  assert.ok(crypto.verify('sha256', Buffer.from(h64 + '.' + c64), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(s64, 'base64url')));
  // looking at it: not told
  await until(async () => (await svc.call('sessions/' + id)).body.run?.status === 'idle', 'the turn to end');
  await api(key, 'phone/viewing', { sessionId: id });
  const before = mine().length;
  assert.equal((await svc.call('sessions/' + id + '/send', { text: 'Again' })).status, 200);
  await until(async () => { const s = (await svc.call('sessions/' + id)).body; return s.run?.status === 'idle' && s.items.filter(i => i.kind === 'user').length >= 2; }, 'the second turn');
  await sleep(600);
  assert.equal(mine().length, before);
  // switched off: not told either
  await api(key, 'phone/viewing', {});
  await api(key, 'phone/me', { kinds: { turn: false } });
  assert.equal((await api(key, 'phone/me')).body.kinds.turn, false);
});

test('at this PC a notification is not sent while you use it, waits a minute while it is quiet, and one seen here is not sent; away, it goes at once', async () => {
  const { key } = await pair(), k = phoneKeys(), me = (await api(key, 'phone/me')).body;
  await api(key, 'phone/me', { push: { endpoint: `http://127.0.0.1:${pushSrv.address().port}/push/pc-${me.id}`, keys: { p256dh: k.e.getPublicKey().toString('base64url'), auth: k.auth.toString('base64url') } } });
  const mine = () => got.filter(g => g.path === '/push/pc-' + me.id).map(g => decrypt(k, g.body));
  const here = (b = {}) => svc.call('presence', { page: 'pc', idle: 0, ...b });
  const turn = async (id, text) => { const n = (await svc.call('sessions/' + id)).body.items.filter(i => i.kind === 'user').length;
    assert.equal((await svc.call('sessions/' + id + '/send', { text })).status, 200);
    await until(async () => { const s = (await svc.call('sessions/' + id)).body; return s.run?.status === 'idle' && s.items.filter(i => i.kind === 'user').length > n; }, 'the turn to end'); };
  try {
    assert.equal((await api(key, 'presence', { away: true })).status, 403);   // the phone cannot say where you are
    let st = (await here()).body;
    assert.equal(st.away, false); assert.equal(st.why, 'here'); assert.equal(st.push, true); assert.equal(st.hold, 'wait');
    // at the PC but quiet: the turn's end waits a minute, then goes
    const quiet = (b = {}) => here({ idle: 20, ...b });   // no input for 20 seconds: at the PC, not using it
    await quiet();
    const t0 = performance.now(), id = (await svc.call('sessions', { cwd: sb.projects.alpha, profile: 'live', text: 'Say hello' })).body.sessionId;
    await until(async () => (await quiet()).body.held.some(h => h.session === id && h.kind === 'turn'), 'the push to wait');
    assert.equal(mine().length, 0);
    await until(() => mine()[0], 'the push after the wait', 30000);
    assert.ok(performance.now() - t0 > 3500, 'it waited');
    assert.equal(mine()[0].session, id); assert.equal((await quiet()).body.held.length, 0);
    // using the PC during its minute drops it, and its mark goes at once
    await quiet(); await turn(id, 'Steady');
    await until(async () => (await quiet()).body.held.length === 1, 'the push to wait');
    await sleep(1500); assert.equal((await here()).body.held.length, 0, 'input drops it');
    // one that comes while you use the PC is not sent at all, and nothing counts down
    await here(); await turn(id, 'Busy here');
    await sleep(300);   // the push is decided just after the turn ends
    assert.equal((await here()).body.held.length, 0, 'no countdown while in use');
    assert.equal(mine().length, 1, 'not sent while in use');
    // seen here while it waits: never sent, and its mark goes at once
    await quiet(); await turn(id, 'Again'); assert.equal((await quiet({ viewing: id })).body.held.length, 0);
    // already in front of you when it comes: not sent
    await quiet({ viewing: id }); await turn(id, 'Watching'); assert.equal((await quiet({ viewing: id })).body.held.length, 0);
    // on the Wall several are in front of you: a turn in any of them is seen
    await quiet({ viewing: ['someone-else', id] }); await turn(id, 'On the Wall'); assert.equal((await quiet({ viewing: ['someone-else', id] })).body.held.length, 0);
    // Don't send: nothing while here
    await svc.call('settings', { pcHold: 'never' }); await here();
    await turn(id, 'Once more'); assert.equal((await here()).body.held.length, 0);
    await sleep(5000); assert.equal(mine().length, 1, 'none of these was sent');   // longer than one is held: nothing waited in any of them
    await svc.call('settings', { pcHold: 'wait' });
    // Away now, by hand: at once
    st = (await svc.call('presence', { away: true })).body; assert.equal(st.away, true); assert.equal(st.why, 'manual');
    const t1 = performance.now(); await turn(id, 'And again');
    await until(() => mine().length === 2, 'the push at once', 30000); assert.ok(performance.now() - t1 < 3500, 'not held');
    // I'm here: back at once
    assert.equal((await svc.call('presence', { away: false })).body.away, false);
    // no input for longer than Away after, or the screen locked: away
    assert.equal((await here({ idle: 301 })).body.why, 'idle');
    assert.equal((await here({ locked: true })).body.why, 'locked');
    assert.equal((await svc.call('settings', { awayMin: 15 })).body.awayMin, 15);
    assert.equal((await here({ idle: 301 })).body.away, false);
  } finally {
    await svc.call('settings', { pcHold: 'wait', awayMin: 5 });
    await svc.call('presence', { page: 'pc', idle: 99999 });   // away again, for the tests after: they expect pushes at once
  }
});

test('a push service that says the subscription is gone makes Workwood forget it', async () => {
  const { key } = await pair(), k = phoneKeys();
  await api(key, 'phone/me', { push: { endpoint: `http://127.0.0.1:${pushSrv.address().port}/gone`, keys: { p256dh: k.e.getPublicKey().toString('base64url'), auth: k.auth.toString('base64url') } } });
  assert.equal((await svc.call('sessions', { cwd: sb.projects.alpha, profile: 'live', text: 'Hello once more' })).status, 200);
  await until(async () => (await api(key, 'phone/me')).body.push === false, 'the subscription to be dropped', 30000);
});

test('revoking a phone ends its key at once; unpairing from the phone does the same', async () => {
  const { key } = await pair(), id = (await api(key, 'phone/me')).body.id;
  const es = await new Promise((ok, no) => {
    const r = https.request({ host: '127.0.0.1', port: INNER, path: '/api/events?token=' + key, headers: { host: `${IP}:${PORT}` }, ca: fs.readFileSync(path.join(KEYDIR(), 'ca.crt')), checkServerIdentity: (h, c) => tls.checkServerIdentity(IP, c) }, ok);
    r.on('error', no); r.end();
  });
  const ended = new Promise(r => es.on('end', r).on('close', r)); es.resume();
  assert.equal((await svc.call('phone/revoke', { id })).status, 200);
  await ended;
  assert.equal((await api(key, 'sessions/' + sb.sessions.alphaLive)).status, 401);
  const other = await pair();
  assert.equal((await api(other.key, 'phone/unpair', {})).status, 200);
  assert.equal((await api(other.key, 'phone/me')).status, 401);
  assert.equal((await svc.call('phone/revoke', { id: 'nope' })).status, 404);
});

test('a server on the PC opens from the phone through a lane of its own: only for a paired phone, as if from localhost, websockets too', async () => {
  const seen = [];
  const dev = http.createServer((q, s) => { seen.push({ url: q.url, host: q.headers.host, cookie: q.headers.cookie || '' });
    if (q.url === '/go') { s.writeHead(302, { location: `http://localhost:${dev.address().port}/there` }); return s.end(); }
    s.end('dev page ' + q.url); });
  dev.on('upgrade', (q, sock) => { sock.write('HTTP/1.1 101 Switching Protocols\r\nupgrade: websocket\r\nconnection: Upgrade\r\n\r\n'); sock.on('data', d => sock.write('echo ' + d)); });
  await new Promise(r => dev.listen(0, '127.0.0.1', r));
  const devPort = dev.address().port, LANE = PORT + 10, LANE_IN = PORT + 40;
  try {
    const { key } = await pair(), cookie = `ww=${key}; theirs=1`;
    assert.equal((await req(`/port/${devPort}/`)).status, 401);   // no key, no lane
    assert.equal((await req(`/port/${INNER}/`, { headers: { cookie } })).status, 403);   // nor Workwood's own ports
    // Inside WSL the Windows window opens the lane on Windows; the link waits for it.
    const opened = req(`/port/${devPort}/app?x=1`, { headers: { cookie } });
    await until(async () => (await svc.call('phone/relay', { ips: [IP, '172.20.0.9', '8.8.8.8'], name: 'TESTPC', listening: true })).body.lanes?.length, 'the lane to be asked for');
    assert.deepEqual((await svc.call('phone/relay', { ips: [IP, '172.20.0.9', '8.8.8.8'], name: 'TESTPC', listening: true, lanes: [LANE] })).body.lanes, [[LANE, LANE_IN]]);
    const r = await opened;
    assert.equal(r.status, 302); assert.equal(r.headers.location, `https://${IP}:${LANE}/app?x=1`);
    const lane = (p, headers = {}) => new Promise((ok, no) => {
      const q = https.request({ host: '127.0.0.1', port: LANE_IN, path: p, headers: { host: `${IP}:${LANE}`, ...headers }, ca: fs.readFileSync(path.join(KEYDIR(), 'ca.crt')), checkServerIdentity: (h, c) => tls.checkServerIdentity(IP, c), agent: false },
        res => { const c = []; res.on('data', d => c.push(d)); res.on('end', () => ok({ status: res.statusCode, headers: res.headers, body: Buffer.concat(c).toString() })); });
      q.on('error', no); q.end();
    });
    assert.equal((await lane('/app?x=1')).status, 401);
    const page = await lane('/app?x=1', { cookie });
    assert.equal(page.body, 'dev page /app?x=1');
    assert.deepEqual(seen.at(-1), { url: '/app?x=1', host: `localhost:${devPort}`, cookie: 'theirs=1' });   // the phone's key stays with Workwood
    assert.equal((await lane('/go', { cookie })).headers.location, `https://${IP}:${LANE}/there`);
    const ws = await new Promise((ok, no) => {
      const sock = tls.connect({ host: '127.0.0.1', port: LANE_IN, ca: fs.readFileSync(path.join(KEYDIR(), 'ca.crt')), checkServerIdentity: (h, c) => tls.checkServerIdentity(IP, c) }, () => {
        sock.write(`GET /hmr HTTP/1.1\r\nhost: ${IP}:${LANE}\r\nupgrade: websocket\r\nconnection: Upgrade\r\ncookie: ${cookie}\r\n\r\n`);
        let buf = ''; sock.on('data', d => { buf += d; if (/\r\n\r\n/.test(buf) && !buf.includes('echo')) sock.write('hi'); if (buf.includes('echo hi')) { sock.destroy(); ok(buf); } });
      });
      sock.on('error', no);
    });
    assert.match(ws, /^HTTP\/1\.1 101/);
    const again = await req(`/port/${devPort}/`, { headers: { cookie } });   // the same server keeps its lane
    assert.equal(again.headers.location, `https://${IP}:${LANE}/`);
  } finally { dev.close(); }
});

test('turned off: the port closes and keys stop working', async () => {
  const { key } = await pair();
  await svc.call('phone/on', { on: false });
  await assert.rejects(req('/'));
  assert.equal((await svc.call('phone')).body.url, null);
  await svc.call('phone/on', { on: true });
  await until(async () => (await svc.call('phone')).body.listening, 'listening again');
  assert.equal((await api(key, 'phone/me')).status, 200, 'paired phones stay paired across off and on');
});

// The phone's layout, in a phone-sized browser on the phone port. Skipped without a Chromium (see harness.mjs).
function findChrome() {
  if (process.env.WORKWOOD_CHROME) return process.env.WORKWOOD_CHROME;
  const root = path.join(process.env.HOME, ...(process.platform === 'darwin' ? ['Library', 'Caches'] : ['.cache']), 'ms-playwright');
  const rels = ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/chrome', 'chrome-linux64/chrome', 'chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell'];
  try { for (const d of fs.readdirSync(root).sort().reverse()) for (const rel of rels) { const p = path.join(root, d, rel); if (fs.existsSync(p)) return p; } } catch {}
  return null;
}
const chrome = findChrome();
test('on the phone: tabs, a session full screen with the line under its box and its sheets, a new session, and this phone\'s settings', { skip: chrome ? false : 'no Chromium found' }, async () => {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
  try {
    const code = new URL((await svc.call('phone')).body.url).searchParams.get('pair');
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true });
    const page = await ctx.newPage(); page.setDefaultTimeout(20000);
    await page.addInitScript(more => localStorage.setItem('ww.more', more), JSON.stringify({ [sb.projects.alpha]: 1, [sb.projects.beta]: 1 }));   // every session, not a project's newest three
    // a finger: Playwright has taps but no swipes
    const cdp = await ctx.newCDPSession(page);
    const swipe = async (x, y1, y2, steps = 8, x2 = x) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y1 }] });
      for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (x2 - x) * i / steps, y: y1 + (y2 - y1) * i / steps }] }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await page.goto(`https://127.0.0.1:${INNER}/?pair=${code}`);
    await page.waitForSelector('html.page-phone[data-pt=home]');
    await page.click('#phAdd [data-padd-no]');   // Add to Home Screen: its own test below
    // Servers, on Home, opens the page over it; a tab leaves it
    await page.click('#dash [data-phg=servers]');
    await page.waitForSelector('#srvpg:visible h1:has-text("No servers running")');
    await page.waitForSelector('#srvpg .sv-no:visible');
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-servers.png' });
    await page.click('#ptabs [data-pt=home]'); await page.waitForSelector('#srvpg', { state: 'hidden' });
    // a planned session: under Sessions, with its name and message, no projects to pick; Start is the send button
    const plan = (await svc.call('plans', { cwd: sb.projects.alpha, title: 'Gift wrapping', msg: 'Add gift wrapping' })).body;
    await page.click('#ptabs [data-pt=sessions]'); await page.click('#list [data-sec=plan]'); await page.click(`#list [data-plan="${plan.id}"]`);
    await page.waitForSelector('.plhd'); assert.equal(await page.inputValue('#input'), 'Add gift wrapping'); assert.equal(await page.locator('#title').innerText(), 'Gift wrapping');
    // read first; the buttons are where the message box is otherwise, and the line under them opens the sheet
    assert.equal(await page.locator('.plrd').innerText(), 'Add gift wrapping'); assert.equal(await page.locator('#input').isVisible(), false);
    assert.ok(await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r('#plAct'), l = r('#phLine'); return a.right <= innerWidth && r('[data-plstart]').height >= 44 && l.bottom > a.bottom && l.bottom <= innerHeight; }));
    await page.click('#phLine'); await page.waitForSelector('#phDr:has-text("Profile and model")'); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-plan-sheet.png' }); await page.click('#phDr [data-dany]'); await page.waitForSelector('#phDr [data-dany][aria-pressed="true"]'); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-any.png' });
    assert.match(await page.locator('#phLine').textContent(), /^Any profile/); await page.click('#phDr [data-dprof="live"]'); await page.waitForFunction(() => /^live/.test(document.querySelector('#phLine').textContent));
    await page.evaluate(() => { if (!$('phDr').hidden) phClose(); }); await page.waitForSelector('#phDr', { state: 'hidden' });
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-plan.png' });
    await page.click('[data-pledit]'); await page.fill('#input', 'Add gift wrapping\nand a card'); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-plan-edit.png' }); await page.click('[data-pledit]'); await page.waitForSelector('.plrd:has-text("and a card")');
    assert.equal(await page.locator('#phPick').isHidden(), true); await page.click('.plhd [data-plrm]'); await page.waitForSelector('.plhd', { state: 'hidden' });
    // planned from a new session, by the arrow beside the send button: everything stays on the screen
    await page.click('.phback'); await page.click('#ptabs [data-pt=new]'); await page.fill('#input', 'Planned on the phone'); await page.click('#bMoreS'); await page.click('#mSend [data-sw=plan]'); await page.click('#sWhen [data-when=later]'); assert.ok(await page.evaluate(() => [$('sWhen'), $('send'), $('bMoreS')].every(b => b.getBoundingClientRect().right <= innerWidth))); await page.click('#send');
    await page.click('#plpg [data-plopen]:has-text("Planned on the phone")'); await page.waitForSelector('.plhd'); assert.ok(await page.evaluate(() => [...document.querySelectorAll('.plhd button')].every(b => b.getBoundingClientRect().right <= innerWidth)));
    await page.click('.plhd [data-plrm]'); await page.waitForSelector('.plhd', { state: 'hidden' });
    await page.click('.phback'); await page.waitForSelector('#ptabs:visible'); await page.click('#ptabs [data-pt=home]');
    // a visit again: at the bare address, since one that names a session reopens it when Workwood's state comes in,
    // which can be after a tap on a tab (and hide the tabs under it)
    const fresh = async () => { await page.goto(page.url().split('#')[0]); await page.waitForSelector('html.page-phone[data-pt=home]'); };
    assert.deepEqual(await page.locator('#ptabs button span').allTextContents(), ['Home', 'New', 'Sessions']);
    assert.equal(await page.locator('.composer').isVisible(), false, 'Home has no message box');
    await page.waitForSelector('#dash .s-lim');
    // a session, full screen: back, where it works and the cache under the title, and the line under the box
    await page.click('#ptabs [data-pt=sessions]');
    await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`);
    await page.waitForSelector('html[data-pt=session]');
    assert.equal(await page.locator('#ptabs').isVisible(), false);
    assert.ok(await page.locator('#phBack').isVisible());
    assert.match(await page.locator('#phCache').textContent(), /Warm|Cools in|Cache cold/);
    await page.waitForFunction(() => /5h/.test(document.querySelector('#phLine').textContent));
    assert.match(await page.locator('#phLine').textContent(), /live.*5h 34%.*7d 41%/, 'the profile and both its limits, always');
    // the composer: a one-line hint; the context's ring in the line, and what fills it from the sheet the line opens
    assert.equal(await page.locator('#input').getAttribute('placeholder'), 'Message the agent…');
    await page.waitForSelector('#phLine .ring');
    await page.click('#phLine'); await page.click('[data-dctx]');
    await page.waitForSelector('.phdr .pdh:has-text("What fills the context")');
    await page.mouse.click(195, 30);
    await page.waitForSelector('#phDim[hidden]', { state: 'attached' });
    // dictating: + steps aside, the line stays; the round buttons keep their size
    await page.evaluate(() => { document.querySelector('#box').classList.add('rec'); document.querySelector('#voice').hidden = false; document.querySelector('#mic').classList.add('live'); });
    if (process.env.SHOT) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT + '-rec.png' }); }
    assert.equal(await page.locator('#bAttach').isVisible(), false); assert.equal(await page.locator('#phLine').isVisible(), true);
    for (const id of ['#send', '#mic', '#vCancel']) { const b = await page.locator(id).boundingBox(); assert.ok(b.width === b.height && b.width >= 36, id + ' stays round: ' + JSON.stringify(b)); }
    await page.evaluate(() => { document.querySelector('#box').classList.remove('rec'); document.querySelector('#voice').hidden = true; document.querySelector('#mic').classList.remove('live'); });
    if (process.env.SHOT) { await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT + '-idle.png' }); }
    // a queued message: one short line over it, no keyboard hint, and buttons a finger can hit
    const line = await page.evaluate(() => { V.run = { ...(V.run || {}), status: 'working', queued: [{ id: 'q1', text: 'while testing this i also noticed a bug with the preview panel' }] }; renderQueue();
      const q = document.querySelector('#queue .qh');   // read in the same step: a state pushed in between would put the real queue back
      return { says: q.querySelector('span').textContent, hint: !!document.querySelector('#queue .hint')?.getClientRects().length, h: q.getBoundingClientRect().height }; });
    assert.equal(line.says, 'Queued for the end of this step'); assert.equal(line.hint, false);
    assert.ok(line.h > 0 && line.h < 24, 'the line over the queue is one line');
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-queue.png' });
    await page.evaluate(() => { V.run.queued = []; V.run.status = 'idle'; renderQueue(); renderComposer(); });
    // a preview: Fit lays the page out at a desktop width and scales it to the screen, inside the app
    const wide = path.join(sb.projects.alpha, 'wide.html');
    fs.writeFileSync(wide, '<body style="margin:0"><div id="w" style="width:900px;height:40px;background:#c33"></div></body>');
    await page.evaluate(p => { addWork([{ path: p, name: 'wide.html', kind: 'page', v: 1 }]); showWork(p); }, wide);
    await page.waitForSelector('#pvw:not([hidden]) iframe.pvf');
    const fitIt = async () => { await page.click('#phPv'); await page.click('[data-act2=fit]'); };
    await fitIt();
    const fit = await page.evaluate(() => { const f = document.querySelector('#stage .pvf').getBoundingClientRect(), st = document.querySelector('#stage').getBoundingClientRect(); return { fw: f.width, sw: st.width, fb: f.bottom, sb: st.bottom }; });
    assert.ok(Math.abs(fit.fw - fit.sw) < 1 && Math.abs(fit.fb - fit.sb) < 2, 'the scaled page fills the stage: ' + JSON.stringify(fit));
    assert.equal(await page.frameLocator('#stage iframe').locator('body').evaluate(b => innerWidth), 980);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-fit.png' });
    // zoomed out, a swipe in from an edge goes to the next or previous preview; a short one does not
    const other = path.join(sb.projects.alpha, 'other.html'); fs.writeFileSync(other, '<h1>Other</h1>');
    await page.evaluate(p => { addWork([{ path: p, name: 'other.html', kind: 'page', v: 1 }]); renderPanel(); }, other);
    const st = await page.locator('#stage').boundingBox(), mid = st.y + st.height / 2, first = await page.locator('#pName').textContent();
    await swipe(st.x + st.width - 6, mid, mid, 6, st.x + st.width - 30);
    assert.equal(await page.locator('#pName').textContent(), first, 'a short pull stays');
    await swipe(st.x + st.width - 6, mid, mid, 8, st.x + st.width - 120);
    await page.waitForFunction(f => document.querySelector('#pName').textContent !== f, first);
    const second = await page.locator('#pName').textContent();
    await swipe(st.x + 6, mid, mid, 8, st.x + 120);
    await page.waitForFunction(f => document.querySelector('#pName').textContent !== f, second);
    assert.equal(await page.locator('#pName').textContent(), first, 'and back from the left edge');
    // Fit is remembered: the next visit opens the preview fitted
    await fresh(); await page.click('#ptabs [data-pt=sessions]'); await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`); await page.waitForSelector('html[data-pt=session]'); await page.waitForFunction(() => !V.loading && V.items.length);
    await page.evaluate(p => { addWork([{ path: p, name: 'wide.html', kind: 'page', v: 1 }]); showWork(p); }, wide);
    await page.waitForSelector('#pvw.fit iframe.pvf');
    assert.equal(await page.frameLocator('#stage iframe').locator('body').evaluate(b => innerWidth), 980);
    await fitIt();
    assert.equal(await page.frameLocator('#stage iframe').locator('body').evaluate(b => innerWidth) < 500, true, 'and back to the phone\'s width');
    await fresh(); await page.click('#ptabs [data-pt=sessions]'); await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`); await page.waitForSelector('html[data-pt=session]'); await page.waitForFunction(() => !V.loading && V.items.length);
    await page.evaluate(p => { addWork([{ path: p, name: 'wide.html', kind: 'page', v: 1 }]); showWork(p); }, wide);
    await page.waitForSelector('#pvw:not(.fit) iframe.pvf');
    // the phone's Back closes the preview and stays in the session; closed by its ×, Back is not spent on it
    await page.goBack();
    await page.waitForSelector('#panel[hidden]', { state: 'attached' });
    assert.equal(await page.evaluate(() => document.documentElement.dataset.pt), 'session', 'Back closed the preview, not the session');
    await page.evaluate(p => showWork(p), wide);
    await page.waitForSelector('#pvw:not([hidden]) iframe.pvf');
    await page.click('#bClose');
    await page.waitForFunction(() => !history.state?.pane);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.pt), 'session');
    // the sheet: a model picked shows in the line; the context page
    await page.click('#phLine');
    await page.click('[data-dm="claude-opus-5-5"]');
    assert.match(await page.locator('#phLine').textContent(), /Opus/);
    await page.click('[data-dctx]');
    await page.waitForSelector('.phdr .pdh:has-text("What fills the context")');
    await page.click('[data-dback]');
    await page.mouse.click(195, 30);
    // swipe up on the box opens the drawer; pulled down by its handle it closes; a short pull springs back
    const box = await page.locator('#box').boundingBox();
    await swipe(195, box.y + 20, box.y - 80);
    await page.waitForSelector('#phDim:not([hidden])');
    let top = (await page.locator('#phDr').boundingBox()).y;
    await swipe(195, top + 8, top + 40, 4);
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#phDim').isHidden(), false, 'a short pull springs back');
    await swipe(195, top + 8, top + 500, 10);
    await page.waitForSelector('#phDim[hidden]', { state: 'attached' });
    await page.click('#phBack');
    await page.waitForSelector('html[data-pt=sessions]');
    // done: swiped left in Sessions, a row is marked done and leaves the list; a reload agrees
    const row = `.sess[data-id="${sb.sessions.betaOther}"]`, rb = await page.locator(row).boundingBox();
    await swipe(rb.x + rb.width - 20, rb.y + rb.height / 2, rb.y + rb.height / 2, 10, rb.x + 20);
    await page.waitForSelector(row, { state: 'detached' });
    assert.ok(await page.locator('html[data-pt=sessions]').count(), 'the swipe is not a tap that opens it');
    await fresh(); await page.click('#ptabs [data-pt=sessions]');
    await page.waitForSelector(`.sess[data-id="${sb.sessions.alphaLive}"]`);
    assert.equal(await page.locator(row).count(), 0);
    // and from inside a session, in its ⋯, where the handoff is too; it goes back to the list
    await page.click(`.sess[data-id="${sb.sessions.betaFable}"]`);
    await page.waitForSelector('html[data-pt=session]');
    await page.click('#phMore');
    assert.ok(await page.locator('[data-dho]').isVisible());
    await page.click('[data-ddone]');
    await page.waitForSelector('html[data-pt=sessions]');
    assert.equal(await page.locator(`.sess[data-id="${sb.sessions.betaFable}"]`).count(), 0);
    // a new session: its projects over the box
    await page.click('#ptabs [data-pt=new]');
    await page.waitForSelector('html[data-pt=new]');
    assert.equal(await page.locator('#phPick h1').textContent(), 'What should the agent do?');
    assert.match(await page.locator('#pProject').textContent(), /alpha/); assert.match(await page.locator('#phLine').textContent(), /live/);
    // here too: swipe up on the box (its text in focus) opens the drawer, and it pulls down to close
    await page.focus('#input');
    const nbox = await page.locator('#box').boundingBox();
    await swipe(195, nbox.y + 20, nbox.y - 80);
    await page.waitForSelector('#phDim:not([hidden])');
    top = (await page.locator('#phDr').boundingBox()).y;
    await swipe(195, top + 8, top + 500, 10);
    await page.waitForSelector('#phDim[hidden]', { state: 'attached' });
    // this phone's settings: a notification kind switched on reaches the PC
    await page.goBack(); await page.waitForSelector('html[data-pt=sessions]');
    await page.click('#ptabs [data-pt=home]'); await page.click('#dash [data-phg=settings]');
    await page.click('[data-pkind=near]');
    await until(async () => (await svc.call('phone')).body.phones.some(p => p.kinds.near), 'the kind to be saved');
    // the desktop is untouched
    const desk = await browser.newPage(); await desk.goto(svc.address);
    await desk.waitForSelector('#list .sess');
    assert.equal(await desk.evaluate(() => document.documentElement.classList.contains('page-phone')), false);
    assert.equal(await desk.locator('#ptabs').count(), 0);
  } finally { await browser.close(); }
});

test('on the phone: Home answers, a row swiped shows Pin and Done, Back goes one step, a point goes with a message, and a PC that is gone is said', { skip: chrome ? false : 'no Chromium found' }, async () => {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
  try {
    const asked = (await svc.call('sessions', { cwd: sb.projects.beta, profile: 'live', text: 'PERMISSION to go on' })).body.sessionId;
    const code = new URL((await svc.call('phone')).body.url).searchParams.get('pair');
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true });
    const page = await ctx.newPage(); page.setDefaultTimeout(20000);
    await page.addInitScript(more => { if (self !== top) return; sessionStorage.setItem('ww.addAsked', '1'); localStorage.setItem('ww.more', more); }, JSON.stringify({ [sb.projects.alpha]: 1, [sb.projects.beta]: 1 }));
    const cdp = await ctx.newCDPSession(page), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const sweep = async (x, y, x2) => { await touch('touchStart', [{ x, y }]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [{ x: x + (x2 - x) * i / 8, y }]); await page.waitForTimeout(16); } await touch('touchEnd', []); };
    const at = k => page.waitForSelector(`html[data-pt=${k}]`), state = () => new Promise((resolve, reject) => {
      fetch(new URL('/api/events?token=test-token', svc.address)).then(async r => {
        const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
        for (;;) { const { value, done } = await reader.read(); if (done) throw new Error('no state'); buf += dec.decode(value, { stream: true }); const m = buf.match(/event: state\ndata: (.*)\n\n/); if (m) { reader.cancel(); return resolve(JSON.parse(m[1])); } }
      }).catch(reject);
    });
    await page.goto(`https://127.0.0.1:${INNER}/?pair=${code}`); await at('home');
    // a command is allowed on Home, which stays Home
    await page.waitForSelector(`.phneed[data-sid="${asked}"] [data-nact=allow]`); await page.waitForTimeout(600);   // a card that just moved takes no tap
    await page.click(`.phneed[data-sid="${asked}"] [data-nact=allow]`);
    await until(async () => (await state()).sessions.find(s => s.id === asked).status !== 'wait', 'the command to be allowed');
    await page.waitForSelector(`.phneed[data-sid="${asked}"]`, { state: 'detached' }); await at('home');
    // the next one comes up under the finger: the second tap of a double tap does not allow it, a tap of its own does
    const two = []; for (const n of ['one', 'two']) two.push((await svc.call('sessions', { cwd: sb.projects.beta, profile: 'live', text: 'PERMISSION for ' + n })).body.sessionId);
    const cards = () => page.locator('.phneed').evaluateAll(l => l.map(x => x.dataset.sid)), st1 = async id => (await state()).sessions.find(s => s.id === id).status;
    await until(async () => (await cards()).filter(x => two.includes(x)).length === 2, 'both cards'); await page.waitForTimeout(700);
    const [first, next] = (await cards()).filter(x => two.includes(x)), spot = await page.locator(`.phneed[data-sid="${first}"] [data-nact=allow]`).boundingBox(), px = spot.x + spot.width / 2, py = spot.y + spot.height / 2;
    await page.mouse.click(px, py);
    await page.waitForFunction(([x, y, id]) => document.elementFromPoint(x, y)?.closest('.phneed')?.dataset.sid === id && document.elementFromPoint(x, y).closest('[data-nact=allow]'), [px, py, next], { polling: 10 });
    await page.mouse.click(px, py); await page.waitForTimeout(800);
    assert.equal(await st1(next), 'wait', 'nobody has read that one');
    await page.mouse.click(px, py); await until(async () => await st1(next) !== 'wait', 'a tap of its own');
    // in a session too, by Enter: the next request there is not allowed by the same press twice
    const sent = await page.evaluate(async () => {
      const kept = [V.isNew, V.sel, V.run, window.fetch, V.items], out = [], perm = id => ({ status: 'waiting', pending: { id, kind: 'permission', toolName: 'Bash', input: { command: 'touch ' + id }, choices: [] } }), wait = ms => new Promise(r => setTimeout(r, ms));
      const press = () => document.querySelector('#qcard [data-act=allow]').click();
      window.fetch = async (u, o) => { if (!/\/answer/.test(u)) return new Promise(() => {}); out.push(JSON.parse(o.body).requestId); return new Response('{"ok":true}', { headers: { 'content-type': 'application/json' } }); };
      V.isNew = false; V.sel = A.sessions.find(s => s.status === 'idle').id; V.items = []; V.run = perm('a'); renderCard(); await wait(700); press(); await wait(200);
      V.ans = null; V.run = perm('b'); renderCard(); press(); await wait(300); const early = [...out]; await wait(700); press(); await wait(300);
      [V.isNew, V.sel, V.run, window.fetch, V.items] = kept; V.ans = null; render(); return [early, out];
    });
    assert.deepEqual(sent, [['a'], ['a', 'b']]); await at('home');
    // a question whose options are all pages shows them on Home; one that names a file outside the project does not
    const ask = async text => (await svc.call('sessions', { cwd: sb.projects.beta, profile: 'live', text })).body.sessionId;
    const pics = await ask('MOCKUP then ASK'), other = await ask('POINTED pick one');
    await page.waitForSelector(`.phneed[data-sid="${other}"] [data-nopt]`); assert.equal(await page.locator(`.phneed[data-sid="${other}"] .phpic`).count(), 0);
    assert.deepEqual(await page.locator(`.phneed[data-sid="${pics}"] .phpic b`).allInnerTexts(), ['Light', 'Dark']);
    // a tap opens the question with that one chosen, and answers nothing yet
    await page.click(`.phneed[data-sid="${pics}"] [data-phpick="1"]`); await at('session'); await page.waitForSelector('#qcard .qopt.pic.on:has-text("Dark")');
    assert.equal((await state()).sessions.find(s => s.id === pics).status, 'wait');
    await page.click('#phBack'); await at('home');
    // a new session with little room (the keyboard is up): the projects scroll, the question above them stays
    { const size = page.viewportSize(); await page.click('#ptabs [data-pt=new]'); await at('new'); await page.setViewportSize({ width: size.width, height: 400 }); await page.waitForSelector('#phPick .ntl button');
      const r = await page.evaluate(() => { const l = document.querySelector('#phPick .ntl'), h = document.querySelector('#phPick h1'), was = h.getBoundingClientRect().top; l.append(...[...Array(12)].map(() => l.firstElementChild.cloneNode(true)));
        const top = h.getBoundingClientRect().top; l.scrollTop = 1e6; document.getElementById('phPick').scrollTop = 1e6; return { list: l.scrollTop, pick: document.getElementById('phPick').scrollTop, moved: h.getBoundingClientRect().top - top, seen: top >= 0 && was >= 0, tall: l.clientHeight }; });
      if (process.env.SHOT2) await page.screenshot({ path: process.env.SHOT2 });
      assert.ok(r.list > 0 && r.tall > 80, JSON.stringify(r)); assert.deepEqual([r.pick, r.moved, r.seen], [0, 0, true]);
      await page.evaluate(() => { document.getElementById('phPick')._h = null; }); await page.setViewportSize(size); await page.click('#phBack'); }
    // a short swipe shows Pin and Done, which stay through a redraw; at the PC the pin is there too
    await page.click('#ptabs [data-pt=sessions]');
    const row = page.locator(`.sess[data-id="${sb.sessions.alphaLive}"]`), half = async () => {
      let b, was; await until(async () => { was = b; b = await row.evaluate(el => { el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width }; }, null, { timeout: 1000 }); await sleep(100); return was && was.y === b.y; }, 'the row to stand still');
      await sweep(b.x + b.width - 20, b.y + 20, b.x + b.width - 140); };
    await half(); await page.waitForSelector('.phund [data-phdone]'); await page.evaluate(() => render());
    await page.click('.phund [data-phpin]');
    await until(async () => (await state()).prefs.pinned.includes(sb.sessions.alphaLive), 'the pin');
    await page.waitForFunction(id => A.prefs.pinned.includes(id), sb.sessions.alphaLive);   // drawn here too: the row goes to the top, and another comes where it was
    await half(); await page.click('.phund [data-phdone]'); await row.waitFor({ state: 'detached' });
    // an update waits in the same place on the list, and Done covers it
    await page.evaluate(() => { window.updWas = A.update; A.update = { state: 'ready', behind: 2, head: 'x' }; renderUpd(); });
    await page.waitForSelector('#ntc.over:visible');
    const spots = await page.evaluate(() => ['#ntc', '#slot .ncard'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); })); assert.equal(spots[0], spots[1]);
    if (process.env.SHOT_PHN) await page.screenshot({ path: process.env.SHOT_PHN });
    await page.evaluate(() => { A.update = window.updWas; renderUpd(); });
    await page.click('#ntc [data-nb=undo]'); await row.waitFor();
    // the search looks through every session
    await page.fill('#phQ', 'no such thing'); await page.waitForSelector('#list .none'); await page.fill('#phQ', '');
    // Back: the sheet, then the session, then the screen it was opened from
    await row.click(); await at('session'); await page.waitForFunction(() => !V.loading && V.items.length);
    // the name and the colour, in one sheet: a colour shows at once, what was typed stays
    await page.click('#phMore'); await page.click('#phDr [data-act2=rename]'); await page.fill('#phNew', 'half typed'); await page.click('#phDr [data-setcol="orchid"]');
    await page.waitForSelector('#main[data-col="orchid"]'); assert.equal(await page.inputValue('#phNew'), 'half typed'); assert.equal(await page.locator('#phDr .cols .on').getAttribute('data-setcol'), 'orchid');
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await page.goBack(); await page.waitForSelector('#phDim[hidden]', { state: 'attached' }); await at('session');
    await page.click('#phLine'); await page.waitForSelector('#phDim:not([hidden])');
    await page.goBack(); await page.waitForSelector('#phDim[hidden]', { state: 'attached' }); await at('session');
    // a page pointed at: the box comes under it, and sending goes back to the conversation, not past it
    const made = ['one', 'two'].map(n => { const p = path.join(sb.projects.alpha, n + '.html'); fs.writeFileSync(p, `<!doctype html><meta name="viewport" content="width=device-width"><h1>Page ${n}</h1>`); return { path: p, name: n + '.html', kind: 'page', v: 1 }; });
    await page.evaluate(l => { addWork(l); showWork(l[0].path); }, made);
    await page.frameLocator('#stage iframe').locator('h1').waitFor(); await page.waitForTimeout(300);
    const st = await page.locator('#stage').boundingBox(), name = () => page.locator('#pName').textContent(), was = await name();
    // the page tells of the swipe, when it is a quick one (under 0.7 s): sent in one go, as a busy computer can stretch steps past that
    const y = st.y + 200; await Promise.all([touch('touchStart', [{ x: 320, y }]), touch('touchMove', [{ x: 200, y }]), touch('touchMove', [{ x: 80, y }]), touch('touchEnd', [])]);
    await page.waitForFunction(n => document.querySelector('#pName').textContent !== n, was);
    await page.frameLocator('#stage iframe').locator('h1').waitFor(); await page.waitForTimeout(300);
    await page.click('#bPoint'); const h = await page.frameLocator('#stage iframe').locator('h1').boundingBox(); await page.touchscreen.tap(h.x + 40, h.y + h.height / 2);
    await page.waitForSelector('#atts .ptr:has-text("Page")');
    assert.ok(await page.locator('#panel').isVisible() && await page.locator('#input').isVisible());
    await page.fill('#input', 'Make it green'); await page.click('#send');
    await page.waitForSelector('#panel[hidden]', { state: 'attached' }); await page.waitForTimeout(300); await at('session');
    await page.click('#phBack'); await at('sessions');
    // settings, over Home; the look is this phone's own
    await page.click('#ptabs [data-pt=home]'); await page.click('#dash [data-phg=settings]'); await at('settings');
    await page.click('[data-pth=light]'); assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    await page.click('#phBack'); await at('home');
    // the PC does not answer: Home says so, and what it knew is there for the page the service worker keeps
    await page.route('**/phone/ping', r => r.abort()); await page.evaluate(() => { WW.live.close(); phLost(WW.live); });
    await page.waitForSelector('.phsay h1:has-text("Can’t reach your PC")'); await page.waitForSelector('.s-was .phr');
    await page.unroute('**/phone/ping'); await page.waitForSelector('.phsay h1:has-text("reach")', { state: 'detached', timeout: 30000 });
    await page.route('**/phone/ping', r => r.abort()); await page.goto(`https://127.0.0.1:${INNER}/phone-asleep.html`);
    await page.waitForSelector('.r b'); assert.match(await page.locator('h1').textContent(), /reach your PC/);
  } finally { await browser.close(); }
});

// In a browser tab the phone is asked to add Workwood to its Home Screen where it lands, each visit, until it is added.
test('on the phone in a browser: add to Home Screen where it lands, a strip on Home, and where it went once added', { skip: chrome ? false : 'no Chromium found' }, async () => {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] });
  try {
    const open = async (opts = {}, init) => {
      const code = new URL((await svc.call('phone')).body.url).searchParams.get('pair');
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true, ...opts });
      if (init) await ctx.addInitScript(init);
      const page = await ctx.newPage(); page.setDefaultTimeout(20000);
      await page.goto(`https://127.0.0.1:${INNER}/?pair=${code}`); await page.waitForSelector('html.page-phone[data-pt=home]');
      return page;
    };
    // Android before Chrome offers to install: the sheet says where Chrome's menu has it
    const page = await open();
    await page.waitForSelector('#phAdd.phdim:not([hidden]) .pahow');
    assert.match(await page.locator('#phAdd .pahow').textContent(), /⋮.*Add to Home screen/);
    assert.equal(await page.locator('#phAdd [data-padd-go]').count(), 0);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-add-menu.png' });
    // Chrome offers: Add appears, and opens Chrome's own box
    await page.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.prompted = true; }; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); dispatchEvent(e); });
    await page.click('#phAdd [data-padd-go]');
    await page.waitForFunction(() => window.prompted);
    // turned down: no sheet, a strip on Home instead, which stays across a reload in this tab
    await page.waitForSelector('#phAdd[hidden]', { state: 'attached' });
    await page.waitForSelector('#phStrip:not([hidden])');
    await page.reload(); await page.waitForSelector('html.page-phone[data-pt=home]'); await page.waitForSelector('#phStrip:not([hidden])');
    assert.equal(await page.locator('#phAdd').isHidden(), true, 'asked once per visit, not on every reload');
    await page.click('#ptabs [data-pt=sessions]'); assert.equal(await page.locator('#phStrip').isVisible(), false, 'the strip is on Home only');
    await page.click('#ptabs [data-pt=home]');
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-add-strip.png' });
    // its Add, with no offer from Chrome, brings back how
    await page.click('#phStrip [data-padd-strip]');
    await page.waitForSelector('#phAdd.phdim:not([hidden]) .pahow');
    await page.click('#phAdd [data-padd-no]');
    // × puts it off for a week
    await page.click('#phStrip [data-padd-later]');
    await page.waitForSelector('#phStrip[hidden]', { state: 'attached' });
    await page.reload(); await page.waitForSelector('html.page-phone[data-pt=home]'); await page.waitForTimeout(200);
    assert.equal(await page.locator('#phStrip').isHidden(), true);
    assert.ok(Number(await page.evaluate(() => localStorage.getItem('ww.addLater'))) > Date.now() + 6 * 864e5);
    // added: the tab says where Workwood went, and can be kept
    await page.evaluate(() => dispatchEvent(new Event('appinstalled')));
    await page.waitForSelector('#phAdd.phok:not([hidden])');
    assert.match(await page.locator('#phAdd h2').textContent(), /on your Home Screen/);
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-added.png' });
    await page.click('#phAdd [data-padd-keep]');
    await page.waitForSelector('#phAdd[hidden]', { state: 'attached' });
    await page.click('#dash [data-phg=settings]');
    assert.match(await page.locator('#phSet').textContent(), /Added\. Open it from your Home Screen/);
    // iPhone: Share › Add to Home Screen
    const ios = await open({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
    await ios.waitForSelector('#phAdd.phdim:not([hidden]) .pahow');
    assert.match(await ios.locator('#phAdd .pahow').textContent(), /Share.*Add to Home Screen/);
    if (process.env.SHOT) await ios.screenshot({ path: process.env.SHOT + '-add.png' });
    // opened from the Home Screen: neither
    const app = await open({}, () => { Object.defineProperty(navigator, 'standalone', { value: true }); });
    await app.waitForSelector('#dash .s-lim'); await app.waitForTimeout(200);
    assert.equal(await app.locator('#phAdd').isHidden(), true); assert.equal(await app.locator('#phStrip').isHidden(), true);
  } finally { await browser.close(); }
});

// Set up once: the PC restarts and Workwood opens again; the phone carries on with no new setup, and is told things.
test('after a restart the phone reconnects with its key, the same certificates, and its notifications', async () => {
  const { key } = await pair(), k = phoneKeys(), me = (await api(key, 'phone/me')).body;
  const sub = { endpoint: `http://127.0.0.1:${pushSrv.address().port}/push/r-${me.id}`, keys: { p256dh: k.e.getPublicKey().toString('base64url'), auth: k.auth.toString('base64url') } };
  await api(key, 'phone/me', { push: sub, kinds: { cool: true } });
  const ca = fingerprint('ca.crt'), srv = fingerprint('server.crt');
  svc.stop();
  await until(async () => { try { await req('/phone/ping'); return false; } catch { return true; } }, 'the old service to go');
  svc = await startService(sb, { WORKWOOD_PHONE_DIR: path.join(sb.root, 'phone'), WORKWOOD_PHONE_PORT: String(PORT), WORKWOOD_PHONE_INNER: String(INNER), WORKWOOD_PHONE_HOST: '127.0.0.1',
    WORKWOOD_PHONE_WSL: '1', WORKWOOD_PUSH_HTTP: '1', WORKWOOD_PREVIEW_KEY: 'pvkey', WORKWOOD_PC_HOLD: '4000', WORKWOOD_PC_QUIET: '5000' });
  assert.equal((await svc.call('phone')).body.on, true, 'Phone stays on');
  await relay();   // the Windows window, opened again
  await until(async () => (await svc.call('phone')).body.listening, 'the phone port');
  assert.equal(fingerprint('ca.crt'), ca, 'the phone still trusts the same authority');
  assert.equal(fingerprint('server.crt'), srv, 'no new certificate when nothing changed');
  const again = await api(key, 'phone/me');
  assert.equal(again.status, 200); assert.equal(again.body.id, me.id); assert.equal(again.body.push, true); assert.equal(again.body.kinds.cool, true);
  assert.equal(again.body.vapid, me.vapid, 'the same push key, so the phone\'s subscription still holds');
  const mine = () => got.filter(g => g.path === '/push/r-' + me.id);
  assert.equal((await svc.call('sessions', { cwd: sb.projects.alpha, profile: 'live', text: 'After the restart' })).status, 200);
  const g = await until(() => mine()[0], 'a push after the restart', 30000);
  assert.equal(decrypt(k, g.body).kind, 'turn');
});
