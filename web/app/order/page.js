'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileUp } from 'lucide-react';
import Choice from '../../components/Choice';
import { api } from '../../lib/api';
import { rupiah } from '../../lib/format';

const MAX_MB = 10;
const COLORS = [['black_white', 'Hitam putih'], ['color', 'Berwarna']];

export default function OrderPage() {
  const router = useRouter();
  const [pricing, setPricing] = useState(null);
  const [form, setForm] = useState({ customer_name: '', copies: 1, color_mode: 'black_white', edit: false });
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    api.pricing().then(setPricing).catch(() => setErrors({ form: 'Server tidak dapat dihubungi.' }));
  }, []);

  const total = pricing && Number(form.copies) * pricing.price[form.color_mode] + (form.edit ? pricing.editFee : 0);

  function pickFile(picked) {
    if (picked && picked.size > MAX_MB * 1024 * 1024) return setErrors({ document: `Ukuran maksimal ${MAX_MB} MB` });
    setErrors({});
    setFile(picked ?? null);
  }

  async function submit(event) {
    event.preventDefault();
    if (!file) return setErrors({ document: 'Unggah dokumen terlebih dahulu' });
    const data = new FormData();
    data.append('document', file);
    Object.entries({ ...form, edit: form.edit ? 'yes' : 'no' }).forEach(([key, value]) => data.append(key, value));
    setBusy(true);
    try {
      const { code } = await api.placeOrder(data);
      router.push(`/track/${code}`);
    } catch (err) {
      setErrors(err.fields ?? { form: err.message });
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold">Buat pesanan</h1>
      <form onSubmit={submit} noValidate className="mt-6 space-y-6 rounded-xl border border-line bg-white p-6">
        <div>
          <label htmlFor="document" className="mb-2 block text-sm font-medium">Dokumen</label>
          <label htmlFor="document" className="flex min-h-[96px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line px-4 py-5 text-center text-sm transition-colors duration-200 hover:border-accent focus-within:outline focus-within:outline-2 focus-within:outline-ink">
            <FileUp aria-hidden className="h-6 w-6 text-accent" />
            <span className="font-medium">{file ? file.name : 'Pilih file untuk diunggah'}</span>
            <span className="text-muted">PDF, Word, PowerPoint, JPG, PNG · maks {MAX_MB} MB</span>
          </label>
          <input id="document" type="file" className="sr-only" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" aria-describedby="document-error" onChange={(e) => pickFile(e.target.files[0])} />
          <p id="document-error" role="alert" className="mt-1 text-sm text-danger">{errors.document}</p>
        </div>

        <div>
          <label htmlFor="customer_name" className="mb-2 block text-sm font-medium">Nama</label>
          <input id="customer_name" className="field" autoComplete="name" value={form.customer_name} onChange={(e) => set('customer_name', e.target.value)} aria-describedby="name-error" />
          <p id="name-error" role="alert" className="mt-1 text-sm text-danger">{errors.customer_name}</p>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-4">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-sky-700" checked={form.edit} onChange={(e) => set('edit', e.target.checked)} />
          <span className="text-sm">
            <span className="font-medium">Saya ingin mengedit dokumen dulu{pricing && ` (+${rupiah(pricing.editFee)})`}</span>
            <span className="block text-muted">Dokumen langsung masuk ke PC Waprint, tinggal diedit di tempat. QRIS muncul setelah edit selesai.</span>
          </span>
        </label>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="copies" className="mb-2 block text-sm font-medium">Jumlah rangkap</label>
            <input id="copies" type="number" min="1" className="field" value={form.copies} onChange={(e) => set('copies', e.target.value)} aria-describedby="copies-error" />
            <p id="copies-error" role="alert" className="mt-1 text-sm text-danger">{errors.copies}</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Warna</legend>
            <div className="grid grid-cols-2 gap-3">
              {COLORS.map(([id, label]) => (
                <Choice key={id} name="color_mode" value={id} checked={form.color_mode === id} onChange={(v) => set('color_mode', v)}>{label}</Choice>
              ))}
            </div>
          </fieldset>
        </div>

        {errors.form && <p role="alert" className="text-sm text-danger">{errors.form}</p>}
        <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
          <p className="text-sm text-muted">Estimasi total <span className="block text-xl font-bold text-ink">{total == null ? '-' : rupiah(total)}</span></p>
          <button type="submit" className="btn-primary" disabled={busy || !pricing}>{busy ? 'Mengirim…' : 'Buat pesanan'}</button>
        </div>
      </form>
    </main>
  );
}