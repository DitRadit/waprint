import Link from 'next/link';
import { Printer } from 'lucide-react';
import './globals.css';

export const metadata = { title: 'Waprint | Print kampus', description: 'Unggah dokumen, bayar dengan QRIS, ambil hasil cetak.' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-surface font-sans text-ink antialiased">
        <header className="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
          <nav aria-label="Utama" className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold">
              <Printer aria-hidden className="h-6 w-6 text-accent" /> Waprint
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/admin" className="btn-ghost inline-flex items-center">Admin</Link>
              <Link href="/order" className="btn-primary inline-flex items-center">Pesan sekarang</Link>
            </div>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}