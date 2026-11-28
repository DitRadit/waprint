'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import EntityPanel from '../../components/EntityPanel';
import { api, auth } from '../../lib/api';

const TABS = { 'print-jobs': 'Log cetak', payments: 'Pembayaran', printers: 'Printer', users: 'Pengguna' };

export default function AdminPage() {
  const router = useRouter();
  const [schema, setSchema] = useState(null);
  const [active, setActive] = useState('print-jobs');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!auth.get()) return router.replace('/admin/login');
    api.schema().then(setSchema).catch((err) => {
      if (err.status !== 401) return setError('Server tidak dapat dihubungi.');
      auth.clear();
      router.replace('/admin/login');
    });
  }, [router]);

  const logout = () => { auth.clear(); router.replace('/admin/login'); };
  const rowActions = active === 'print-jobs'
    ? (row) => <button className="btn-ghost" disabled={!row.file_path} onClick={() => api.downloadDocument(row.job_id, row.file_name).catch((e) => window.alert(e.message))}>Unduh</button>
    : undefined;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard admin</h1>
        <button className="btn-ghost" onClick={logout}>Keluar</button>
      </div>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {schema && (
        <>
          <nav aria-label="Data" className="flex flex-wrap gap-2">
            {Object.entries(TABS).map(([name, label]) => (
              <button key={name} onClick={() => setActive(name)} aria-current={name === active ? 'page' : undefined} className={name === active ? 'btn-primary' : 'btn-ghost'}>{label}</button>
            ))}
          </nav>
          <EntityPanel key={active} name={active} title={TABS[active]} schema={schema} rowActions={rowActions} />
        </>
      )}
    </main>
  );
}
