import { randomBytes } from 'node:crypto';
import { mkdirSync, rm } from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { validate } from './entities.js';
import { EDIT_FEE, PRICE, priceOf } from './pricing.js';
import { isPaid, waitingJobs } from './queue.js';

const ALLOWED = new Set(['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.jpg', '.jpeg', '.png']);

/** Public routes: customers place an order (with a document) and track it by code. */
export function createOrderRouter(store, dispatch) {
  const dir = process.env.UPLOAD_DIR ?? path.resolve('uploads');
  mkdirSync(dir, { recursive: true });
  // shortcut: extension-only file check and local disk storage; add content sniffing/virus scan and shared storage when scaling out.
  const upload = multer({
    storage: multer.diskStorage({
      destination: dir,
      filename: (_req, file, cb) => cb(null, randomBytes(8).toString('hex') + path.extname(file.originalname).toLowerCase()),
    }),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) =>
      ALLOWED.has(path.extname(file.originalname).toLowerCase()) ? cb(null, true) : cb(new Error('Format file tidak didukung')),
  });

  const router = express.Router();
  router.get('/pricing', (_req, res) => res.json({ price: PRICE, editFee: EDIT_FEE }));

  router.post('/', upload.single('document'), (req, res) => {
    const discard = () => req.file && rm(req.file.path, { force: true }, () => {});
    if (!req.file) return res.status(400).json({ errors: { document: 'wajib diunggah' } });
    const { customer_name, color_mode, edit = 'no' } = req.body;
    const { data, errors } = validate(
      'print-jobs',
      { customer_name, color_mode, edit, copies: Number(req.body.copies), file_name: req.file.originalname, status: edit === 'yes' ? 'editing' : 'pending' },
      store,
    );
    if (Object.keys(errors).length) return discard(), res.status(400).json({ errors });

    const code = `WP-${randomBytes(4).toString('hex').toUpperCase()}`;
    const job = store.create('print-jobs', { ...data, printer_id: null, code, file_path: req.file.path });
    store.create('payments', { job_id: job.job_id, amount: priceOf(job), payment_status: 'unpaid' });
    return res.status(201).json({ code });
  });

  const findJob = (code) => store.list('print-jobs').find((j) => j.code === code);
  const paymentOf = (job) => store.list('payments').find((p) => p.job_id === job.job_id);

  function describe(job) {
    const payment = paymentOf(job);
    const { code, customer_name, copies, color_mode, edit, status, file_name } = job;
    const queue = waitingJobs(store);
    return {
      code, customer_name, copies, color_mode, edit, status, file_name,
      amount: payment?.amount,
      payment_status: payment?.payment_status,
      printer_name: job.printer_id ? store.get('printers', job.printer_id)?.name ?? null : null,
      // 1 = next in line; only paid jobs that wait for a printer are in the queue
      queue_position: status === 'pending' && isPaid(store, job) ? queue.findIndex((j) => j.job_id === job.job_id) + 1 : null,
    };
  }

  router.get('/:code', (req, res) => {
    const job = findJob(req.params.code);
    return job ? res.json(describe(job)) : res.status(404).json({ error: 'Pesanan tidak ditemukan' });
  });

  // shortcut: stands in for the QRIS provider's webhook. Anyone with the order code can "pay";
  // replace with a verified payment callback before real use.
  router.post('/:code/pay', (req, res) => {
    const job = findJob(req.params.code);
    if (!job) return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
    const payment = paymentOf(job);
    if (job.status === 'editing' || job.status === 'cancelled' || payment?.payment_status === 'refunded') {
      return res.status(409).json({ error: 'Pesanan ini belum bisa dibayar' });
    }
    if (payment.payment_status !== 'paid') {
      store.update('payments', payment.payment_id, { payment_status: 'paid' });
      dispatch();
    }
    return res.json(describe(job));
  });

  // Multer/validation problems are the customer's input errors, not server faults.
  router.use((err, _req, res, _next) => res.status(400).json({ errors: { document: err.message } }));
  return router;
}