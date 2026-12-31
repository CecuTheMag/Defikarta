// End-to-end check of fault reports against a real server process: npm test -w @defikarta/server
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PORT = 8797;
const base = `http://127.0.0.1:${PORT}`;
const AED = 'seed:gpche-romain-rolland';
let proc;

async function call(path, body, token) {
  const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, json: await r.json() };
}
const login = async (name) => (await call('/api/login', { email: `${name}@drill.defikarta.bg` })).json.token;
const report = (x, token) => call('/api/rpc/report_aed', { aedId: AED, kind: 'missing', deviceId: 'd1', ...x }, token);
const publicState = async () => (await call('/api/aeds')).json;

before(async () => {
  proc = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], { cwd: fileURLToPath(new URL('..', import.meta.url)), env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: 'inherit' });
  for (let i = 0; i < 100; i++) {
    if (proc.exitCode !== null) throw new Error('server exited');
    if (await fetch(base + '/healthz').then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not start');
});
after(() => proc?.kill());

test('a report is validated, deduplicated and public without its comment', async () => {
  assert.equal((await report({ kind: 'nope' })).status, 400);
  assert.equal((await report({ aedId: 'seed:nope' })).status, 404);
  assert.equal((await report({ aedId: 'osm:node/x' })).status, 404);
  const a = await report({ note: 'тайна бележка' });
  assert.equal(a.status, 200);
  assert.equal((await report({})).json.id, a.json.id);
  const pub = await publicState();
  assert.deepEqual(pub.reports.map((r) => [r.aedId, r.kind]), [[AED, 'missing']]);
  assert.ok(!JSON.stringify(pub).includes('тайна'));
});

test('only a verifier sees and resolves it', async () => {
  assert.equal((await call('/api/reports')).status, 401);
  assert.equal((await call('/api/reports', null, await login('public'))).status, 403);
  const v = await login('verifier');
  const { reports } = (await call('/api/reports', null, v)).json;
  assert.equal(reports[0].note, 'тайна бележка');
  assert.equal((await call('/api/rpc/resolve_report', { id: reports[0].id, outcome: 'ok' }, await login('owner'))).status, 403);
  assert.equal((await call('/api/rpc/resolve_report', { id: reports[0].id, outcome: 'x' }, v)).status, 400);
  assert.equal((await call('/api/rpc/resolve_report', { id: reports[0].id, outcome: 'ok' }, v)).status, 200);
  assert.equal((await call('/api/rpc/resolve_report', { id: reports[0].id, outcome: 'ok' }, v)).status, 409);
  assert.equal((await publicState()).reports.length, 0);
});

test('an owner is told and can clear their own device, but not take it off the map this way', async () => {
  const o = await login('owner');
  const listed = await call('/api/rpc/set_listing', { equipmentId: 'eq-3', listed: true, checklist: {} }, o);
  const aedId = listed.json.equipment.listedAedId;
  assert.equal((await report({ aedId, kind: 'alarm' })).status, 200);
  const org = (await call('/api/org', null, o)).json;
  const [r] = org.equipment.find((e) => e.id === 'eq-3').reports;
  assert.ok(org.outbox.some((m) => m.subject.startsWith('Сигнал за проблем')));
  assert.equal((await call('/api/rpc/resolve_report', { id: r.id, outcome: 'retired' }, o)).status, 403);
  assert.equal((await call('/api/rpc/resolve_report', { id: r.id, outcome: 'ok' }, o)).status, 200);
});

test('dispatch never sends a runner to a reported device', async () => {
  const d = await login('dispatcher');
  const near = { lat: 42.42806, lon: 25.62999, source: 'drill', called112: true };
  const offered = async () => {
    const { json } = await call('/api/rpc/create_incident', { ...near, key: Math.random().toString(36) }, d);
    await new Promise((r) => setTimeout(r, 300));
    const inc = (await call('/api/console/state', null, d)).json.incidents.find((i) => i.id === json.id);
    await call('/api/rpc/close_incident', { incidentId: json.id, reason: 'test' }, d);
    return inc.offers.filter((x) => x.aedId).map((x) => x.aedId);
  };
  assert.ok((await offered()).includes(AED), 'control: without a report it is offered');
  await report({ deviceId: 'd2' });
  assert.ok(!(await offered()).includes(AED));
});

test('a retired device leaves the map, and one device cannot flood the list', async () => {
  const v = await login('verifier');
  const open = (await call('/api/reports', null, v)).json.reports.find((r) => r.status === 'open');
  assert.equal((await call('/api/rpc/resolve_report', { id: open.id, outcome: 'retired' }, v)).status, 200);
  assert.ok(!(await publicState()).aeds.some((a) => a.id === AED));
  const codes = [];
  for (let i = 1; i <= 6; i++) codes.push((await report({ aedId: `osm:node/${i}`, deviceId: 'flood' })).status);
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 429]);
});
