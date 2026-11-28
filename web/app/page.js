import Link from 'next/link';
import { ArrowRight, FileUp, PencilLine, Printer, QrCode } from 'lucide-react';

const SERVICES = [
  { id: 'print', title: 'Print dokumen', icon: Printer, text: 'Tugas, laporan, dan materi kuliah. Pilih jumlah rangkap, hitam putih atau berwarna.' },
];

const STEPS = [
  { icon: FileUp, title: 'Unggah dokumen', text: 'Unggah file dan isi nama Anda.' },
  { icon: QrCode, title: 'Bayar dengan QRIS', text: 'Atur rangkap dan warna, lalu pindai QRIS yang muncul.' },
  { icon: Printer, title: 'Ambil hasilnya', text: 'Pantau status pesanan sampai dokumen siap diambil.' },
];

export default function Home() {
  return (
    <main>
      <section className="bg-gradient-to-br from-ink via-slate-800 to-sky-900 text-white">
        <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-20 md:grid-cols-2">
          <div className="space-y-6">
            <h1 className="text-4xl font-bold leading-tight md:text-5xl">Print tanpa antre.</h1>
            <p className="text-lg text-slate-200">Unggah dokumen dari mana saja, bayar dengan QRIS, dan ambil hasilnya di Waprint.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/order" className="btn inline-flex items-center gap-2 bg-white text-ink hover:bg-slate-100">
                Mulai memesan <ArrowRight aria-hidden className="h-4 w-4" />
              </Link>
              <a href="#cara-kerja" className="btn inline-flex items-center border border-slate-400 text-white hover:bg-white/10">Cara kerja</a>
            </div>
          </div>
          <div aria-hidden className="rounded-2xl bg-white p-6 text-ink shadow-2xl ring-1 ring-white/20">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Pesanan WP-A1B2C3D4</p>
            <p className="mt-1 text-xl font-semibold">laporan-akhir.pdf</p>
            <div className="mt-5 h-2 rounded-full bg-line"><div className="h-2 w-2/3 rounded-full bg-accent" /></div>
            <p className="mt-3 text-sm text-muted">Sedang dicetak · 3 rangkap · hitam putih</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="text-2xl font-bold">Layanan</h2>
        <div className="mt-6 grid gap-4">
          {SERVICES.map(({ id, title, icon: Icon, text }) => (
            <Link key={id} href="/order" className="group rounded-xl border border-line bg-white p-6 transition-shadow duration-200 hover:shadow-lg">
              <Icon aria-hidden className="h-8 w-8 text-accent" />
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent">Pesan <ArrowRight aria-hidden className="h-4 w-4" /></span>
            </Link>
          ))}
        </div>

        <div className="mt-6 flex gap-4 rounded-xl border border-line bg-white p-6">
          <PencilLine aria-hidden className="h-8 w-8 shrink-0 text-accent" />
          <div>
            <h3 className="text-lg font-semibold">Perlu mengedit dokumen dulu?</h3>
            <p className="mt-1 text-sm text-muted">Aktifkan opsi edit saat memesan. Dokumen Anda langsung masuk ke PC di Waprint, jadi tinggal diedit di tempat lalu dicetak.</p>
          </div>
        </div>
      </section>

      <section id="cara-kerja" className="border-t border-line bg-white">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <h2 className="text-2xl font-bold">Cara kerja</h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="space-y-2">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white"><Icon aria-hidden className="h-5 w-5" /></span>
                <h3 className="font-semibold">{i + 1}. {title}</h3>
                <p className="text-sm text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="px-4 py-8 text-center text-sm text-muted">Waprint · Campus Printing Management System</footer>
    </main>
  );
}