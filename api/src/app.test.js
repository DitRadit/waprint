import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from './app.js';

process.env.UPLOAD_DIR = mkdtempSync(path.join(tmpdir(), 'waprint-'));
process.env.PRINT_MS_PER_COPY = '150';
let server, base, auth;
before(async () => {
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}/api`;
  const login = await fetch(`${base}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  });
  auth = { Authorization: `Bearer ${(await login.json()).token}` };
});
after(() => server.close());

function orderForm({ file = 'a.pdf', ...fields } = {}) {
  const form = new FormData();
  form.append('document', new Blob(['hello'], { type: 'application/pdf' }), file);
  for (const [key, value] of Object.entries({ customer_name: 'Sari', copies: 3, color_mode: 'color', ...fields })) form.append(key, value);
  return form;
}
const order = (options) => fetch(`${base}/orders`, { method: 'POST', body: orderForm(options) });
const track = async (code) => (await fetch(`${base}/orders/${code}`)).json();
const pay = (code) => fetch(`${base}/orders/${code}/pay`, { method: 'POST' });
const printers = async () => (await fetch(`${base}/printers`, { headers: auth })).json();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(code, status) {
  for (let i = 0; i < 60; i++) {
    const tracked = await track(code);
    if (tracked.status === status) return tracked;
    await sleep(25);
  }
  throw new Error(`${code} never reached ${status}`);
}

test('admin data needs a login; wrong password is refused', async () => {
  assert.equal((await fetch(`${base}/printers`)).status, 401);
  assert.equal((await fetch(`${base}/printers`, { headers: auth })).status, 200);
  const bad = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'admin', password: 'x' }) });
  assert.equal(bad.status, 401);
});

test('an order is priced, starts pending, unpaid and unassigned, and shows up in the admin log with its payment', async () => {
  const res = await order();
  assert.equal(res.status, 201);
  const { code } = await res.json();
  const tracked = await track(code);
  assert.deepEqual([tracked.status, tracked.amount, tracked.payment_status], ['pending', 15000, 'unpaid']);
  const jobs = await (await fetch(`${base}/print-jobs`, { headers: auth })).json();
  assert.ok(jobs.some((j) => j.code === code && j.printer_id === null));
});

test('black and white printing costs 200 rupiah per copy', async () => {
  const { code } = await (await order({ copies: 5, color_mode: 'black_white' })).json();
  assert.equal((await track(code)).amount, 1000);
});

test('choosing edit starts the order in editing and adds the edit fee', async () => {
  const { code } = await (await order({ copies: 1, color_mode: 'black_white', edit: 'yes' })).json();
  const tracked = await track(code);
  assert.deepEqual([tracked.status, tracked.amount], ['editing', 5200]);
});

test('bad input and unsupported files are rejected', async () => {
  const invalid = await order({ copies: 0, customer_name: ' ' });
  assert.deepEqual(Object.keys((await invalid.json()).errors).sort(), ['copies', 'customer_name']);
  assert.equal((await order({ file: 'virus.exe' })).status, 400);
});

test('an unpaid order is never printed', async () => {
  const { code } = await (await order()).json();
  await sleep(300);
  const tracked = await track(code);
  assert.deepEqual([tracked.status, tracked.payment_status, tracked.queue_position, tracked.printer_name], ['pending', 'unpaid', null, null]);
});

test('paying starts printing at once on a free printer, then the order is done', async () => {
  const { code } = await (await order({ copies: 1 })).json();
  assert.equal((await pay(code)).status, 200);
  const printing = await track(code);
  assert.deepEqual([printing.status, printing.payment_status, printing.printer_name], ['printing', 'paid', 'Printer A']);
  assert.equal((await printers())[0].status, 'busy');
  await until(code, 'done');
  assert.equal((await printers())[0].status, 'available');
  assert.equal((await pay(code)).status, 200, 'paying twice is harmless');
});

test('a second paid order waits in the queue until the printer is free', async () => {
  const first = (await (await order({ copies: 1 })).json()).code;
  const second = (await (await order({ copies: 1 })).json()).code;
  await pay(first);
  await pay(second);
  assert.equal((await track(first)).status, 'printing');
  const waiting = await track(second);
  assert.deepEqual([waiting.status, waiting.queue_position], ['pending', 1]);
  await until(second, 'printing');
  await until(second, 'done');
});

test('orders in editing or cancelled state cannot be paid', async () => {
  const { code } = await (await order({ edit: 'yes' })).json();
  assert.equal((await pay(code)).status, 409);
  assert.equal((await pay('WP-NOPE')).status, 404);
});

test('a printer used by a job cannot be deleted', async () => {
  assert.equal((await fetch(`${base}/printers/1`, { method: 'DELETE', headers: auth })).status, 409);
});

test('admins cannot set printer status, it only follows the queue', async () => {
  const json = { 'Content-Type': 'application/json', ...auth };
  const created = await fetch(`${base}/printers`, { method: 'POST', headers: json, body: JSON.stringify({ name: 'Printer B', type: 'black_white', status: 'offline' }) });
  const printer = await created.json();
  assert.equal(created.status, 201);
  assert.equal(printer.status, 'available');
  const updated = await (await fetch(`${base}/printers/${printer.printer_id}`, { method: 'PUT', headers: json, body: JSON.stringify({ status: 'busy' }) })).json();
  assert.equal(updated.status, 'available');
  const schema = await (await fetch(`${base}/schema`, { headers: auth })).json();
  assert.ok(!('status' in schema.printers.fields));

  // a black and white job goes to the black and white printer, leaving the color one free
  const { code } = await (await order({ color_mode: 'black_white', copies: 1 })).json();
  await pay(code);
  assert.equal((await track(code)).printer_name, 'Printer B');
  await until(code, 'done');
});