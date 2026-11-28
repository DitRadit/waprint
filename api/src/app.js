import { rm } from 'node:fs';
import cors from 'cors';
import express from 'express';
import { checkCredentials, issueToken, requireAdmin } from './auth.js';
import { entities, refTarget, validate } from './entities.js';
import { createOrderRouter } from './orders.js';
import { priceOf } from './pricing.js';
import { createDispatcher, withStatus } from './queue.js';
import { createStore } from './store.js';

/** Names of records that still point at `name`#`id`. */
function referencedBy(store, name, id) {
  return Object.entries(entities).flatMap(([other, { key, fields }]) =>
    Object.entries(fields)
      .filter(([, rule]) => refTarget(rule) === name)
      .flatMap(([field]) => store.list(other).filter((row) => row[field] === id).map((row) => `${other}#${row[key]}`)),
  );
}

export function createApp(store = createStore()) {
  const app = express();
  const dispatch = createDispatcher(store);
  app.use(cors({ origin: process.env.WEB_ORIGIN ?? true }), express.json());
  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.post('/api/auth/login', (req, res) =>
    checkCredentials(req.body?.username, req.body?.password)
      ? res.json({ token: issueToken() })
      : res.status(401).json({ error: 'Username atau password salah' }),
  );
  app.use('/api/orders', createOrderRouter(store, dispatch));
  app.get('/api/schema', requireAdmin, (_req, res) => res.json(entities));

  for (const [name, { key }] of Object.entries(entities)) {
    const base = `/api/${name}`;
    app.use(base, requireAdmin);
    // printer status is computed from the queue, never stored
    const view = (row) => (name === 'printers' ? withStatus(store, row) : row);
    const find = (req, res, next) => {
      req.row = store.get(name, Number(req.params.id));
      return req.row ? next() : res.status(404).json({ error: `${name} not found` });
    };

    if (name === 'print-jobs') {
      app.get(`${base}/:id/file`, find, (req, res) =>
        req.row.file_path ? res.download(req.row.file_path, req.row.file_name) : res.status(404).json({ error: 'Dokumen tidak tersedia' }),
      );
    }
    app.get(base, (_req, res) => res.json(store.list(name).map(view)));
    app.get(`${base}/:id`, find, (req, res) => res.json(view(req.row)));

    app.post(base, (req, res) => {
      const { data, errors } = validate(name, req.body, store);
      if (Object.keys(errors).length) return res.status(400).json({ errors });
      const row = store.create(name, data);
      // A print job always comes with its (single) payment, priced by copies and color mode.
      if (name === 'print-jobs') {
        store.create('payments', {
          job_id: row.job_id,
          amount: priceOf(row),
          payment_status: 'unpaid',
        });
      }
      dispatch();
      return res.status(201).json(view(row));
    });

    app.put(`${base}/:id`, find, (req, res) => {
      const { data, errors } = validate(name, req.body, store, true);
      if (Object.keys(errors).length) return res.status(400).json({ errors });
      const row = store.update(name, req.row[key], data);
      dispatch();
      return res.json(view(row));
    });

    app.delete(`${base}/:id`, find, (req, res) => {
      const id = req.row[key];
      if (name === 'print-jobs') store.list('payments').filter((p) => p.job_id === id).forEach((p) => store.remove('payments', p.payment_id));
      const blockers = referencedBy(store, name, id);
      if (blockers.length) return res.status(409).json({ error: `Still used by ${blockers.join(', ')}` });
      store.remove(name, id);
      dispatch();
      if (req.row.file_path) rm(req.row.file_path, { force: true }, () => {});
      return res.status(204).end();
    });
  }
  return app;
}