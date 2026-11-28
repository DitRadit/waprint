// Print queue: decides which paid job goes to which printer, and derives printer status from it.
// shortcut: printing is simulated with a timer (PRINT_MS_PER_COPY per copy); connect a real print
// service here and call finish() when it reports the job is done.
const perCopyMs = () => Number(process.env.PRINT_MS_PER_COPY ?? 3000);

export const isPaid = (store, job) =>
  store.list('payments').some((p) => p.job_id === job.job_id && p.payment_status === 'paid');

/** A printer is busy only while one of its jobs is being printed. Nobody sets this by hand. */
export const isBusy = (store, printer) =>
  store.list('print-jobs').some((job) => job.printer_id === printer.printer_id && job.status === 'printing');

export const withStatus = (store, printer) => ({ ...printer, status: isBusy(store, printer) ? 'busy' : 'available' });

/** Paid jobs waiting for a printer, oldest first. */
export const waitingJobs = (store) => store.list('print-jobs').filter((job) => job.status === 'pending' && isPaid(store, job));

export function createDispatcher(store) {
  function finish(jobId) {
    if (store.get('print-jobs', jobId)?.status === 'printing') store.update('print-jobs', jobId, { status: 'done' });
    dispatch();
  }

  /** Gives every waiting paid job a free, compatible printer. Safe to call at any time. */
  function dispatch() {
    for (const job of waitingJobs(store)) {
      const free = store.list('printers').filter((p) => !isBusy(store, p) && (job.color_mode === 'black_white' || p.type === 'color'));
      // keep color printers free for color jobs when a black and white printer is idle
      const printer = free.find((p) => p.type === job.color_mode) ?? free[0];
      if (!printer) continue;
      store.update('print-jobs', job.job_id, { status: 'printing', printer_id: printer.printer_id });
      setTimeout(() => finish(job.job_id), job.copies * perCopyMs()).unref();
    }
  }
  return dispatch;
}