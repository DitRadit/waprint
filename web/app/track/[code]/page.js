'use client';
import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check } from 'lucide-react';
import { api } from '../../../lib/api';
import { rupiah, STATUS_LABEL } from '../../../lib/format';

const POLL_MS = 2000;

function Payment({ order, onPay, paying, payError }) {
  if (order.status === 'cancelled') return null;
  if (order.payment_status === 'paid') {
    return <p className="flex items-center gap-2 rounded-xl border border-green-700 bg-green-50 p-4 font-medium text-green-800"><Check aria-hidden className="h-5 w-5" /> Pembayaran diterima</p>;
  }
  if (order.status === 'editing') {
    return <p className="rounded-xl border border-line bg-white p-4 text-sm text-muted">QRIS akan muncul di sini setelah dokumen selesai diedit di PC Waprint.</p>;
  }
  return (
    <section aria-labelledby="qris-title" className="rounded-xl border border-line bg-white p-6 text-center">
      <h2 id="qris-title" className="font-semibold">Bayar dengan QRIS</h2>
      <div className="mx-auto mt-4 w-fit rounded-lg border border-line p-3">
        <QRCodeSVG value={`WAPRINT|${order.code}|${order.amount}`} size={176} role="img" aria-label={`Kode QRIS pesanan ${order.code}`} />
      </div>
      <p className="mt-3 text-2xl font-bold">{rupiah(order.amount)}</p>
      {/* shortcut: demo QR and a simulated payment button, not a real payment gateway; connect a QRIS provider and its webhook before real use. */}
      <p className="mt-1 text-xs text-muted">Kode QRIS simulasi. Proses cetak dimulai setelah pembayaran selesai.</p>
      <button type="button" className="btn-primary mt-4" onClick={onPay} disabled={paying}>{paying ? 'Memproses…' : 'Simulasikan pembayaran selesai'}</button>
      {payError && <p role="alert" className="mt-2 text-sm text-danger">{payError}</p>}
    </section>
  );
}

/** One line telling the customer where their printout is right now (only known after payment). */
function progressNote(order) {
  if (order.status === 'pending') {
    return order.queue_position > 1
      ? `Antrean ke-${order.queue_position}. Dokumen dicetak begitu printer kosong.`
      : 'Menunggu printer yang sesuai tersedia.';
  }
  if (order.status === 'printing') return order.printer_name ? `Sedang dicetak di ${order.printer_name}.` : 'Sedang dicetak.';
  return null;
}

export default function TrackPage({ params }) {
  const { code } = params;
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  useEffect(() => {
    const load = () => api.track(code).then((o) => { setOrder(o); setError(''); }).catch((e) => setError(e.status === 404 ? 'Pesanan tidak ditemukan.' : 'Server tidak dapat dihubungi.'));
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [code]);

  async function pay() {
    setPaying(true);
    setPayError('');
    try {
      setOrder(await api.pay(code));
    } catch (err) {
      setPayError(err.status ? err.message : 'Server tidak dapat dihubungi.');
    } finally {
      setPaying(false);
    }
  }

  if (error && !order) return <main className="mx-auto max-w-xl px-4 py-10"><p role="alert" className="text-danger">{error}</p></main>;
  if (!order) return <main className="mx-auto max-w-xl px-4 py-10 text-muted">Memuat…</main>;

  const paid = order.payment_status === 'paid';
  const awaitingPayment = order.status === 'pending' && !paid;
  const steps = order.edit === 'yes' ? ['editing', 'pending', 'printing', 'done'] : ['pending', 'printing', 'done'];
  const current = steps.indexOf(order.status);
  // the progress steps are shown after payment (or while the document is still being edited)
  const showSteps = current >= 0 && (paid || order.status === 'editing');
  const note = paid ? progressNote(order) : null;

  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <div>
        <p className="text-sm text-muted">Kode pesanan</p>
        <h1 className="text-2xl font-bold">{order.code}</h1>
        <p className="mt-1 text-sm text-muted">{order.customer_name} · {order.file_name} · {order.copies} rangkap · {order.color_mode === 'color' ? 'berwarna' : 'hitam putih'}</p>
      </div>

      <section aria-live="polite" aria-label="Status pesanan">
        <p className="mb-1 font-semibold">{awaitingPayment ? 'Menunggu pembayaran' : STATUS_LABEL[order.status]}</p>
        {note && <p className="mb-3 text-sm text-muted">{note}</p>}
        {showSteps && (
          <ol className="mt-3 grid gap-2 sm:grid-cols-4">
            {steps.map((step, i) => (
              <li key={step} aria-current={i === current ? 'step' : undefined} className={`rounded-md px-3 py-2 text-sm ${i <= current ? 'bg-ink text-white' : 'border border-line bg-white text-muted'}`}>
                {STATUS_LABEL[step].split(',')[0]}
              </li>
            ))}
          </ol>
        )}
      </section>

      <Payment order={order} onPay={pay} paying={paying} payError={payError} />
      <p className="text-sm text-muted">Simpan kode pesanan di atas untuk membuka halaman ini lagi.</p>
    </main>
  );
}