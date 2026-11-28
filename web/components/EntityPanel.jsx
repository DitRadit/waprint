'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, auth } from '../lib/api';
import { humanize, rupiah } from '../lib/format';
import { refTarget } from '../lib/schema';
import EntityForm from './EntityForm';

const REFRESH_MS = 5000;

const cell = (column, value) => (value == null ? '-' : column === 'amount' ? rupiah(value) : String(value));

/** List + create/edit/delete for one entity. `schema` is the full API schema, `rowActions(row)` adds extra buttons. */
export default function EntityPanel({ name, title, schema, rowActions }) {
  const router = useRouter();
  const spec = schema[name];
  const [rows, setRows] = useState(null);
  const [refs, setRefs] = useState({});
  const [editing, setEditing] = useState(null); // null = closed, {} = new record, row = edit
  const [error, setError] = useState('');

  const fail = useCallback((err) => {
    if (err.status === 401) {
      auth.clear();
      return router.replace('/admin/login');
    }
    setError(err.message === 'Failed to fetch' ? 'Server tidak dapat dihubungi.' : err.message);
  }, [router]);

  const load = useCallback(async () => {
    try {
      const refNames = Object.values(spec.fields).map(refTarget).filter(Boolean);
      const [list, ...lists] = await Promise.all([api.list(name), ...refNames.map((n) => api.list(n))]);
      setRows(list);
      setRefs(Object.fromEntries(refNames.map((n, i) => [n, { key: schema[n].key, rows: lists[i] }])));
      setError('');
    } catch (err) {
      fail(err);
    }
  }, [name, schema, spec, fail]);

  useEffect(() => { load(); }, [load]);

  // computed columns (e.g. printer status) change by themselves, so refresh while the form is closed
  useEffect(() => {
    if (editing) return undefined;
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load, editing]);

  async function save(values) {
    if (editing[spec.key]) await api.update(name, editing[spec.key], values);
    else await api.create(name, values);
    setEditing(null);
    await load();
  }

  async function remove(row) {
    if (!window.confirm(`Hapus data #${row[spec.key]}?`)) return;
    try {
      await api.remove(name, row[spec.key]);
      await load();
    } catch (err) {
      fail(err);
    }
  }

  const computed = spec.computed ?? [];
  const columns = [spec.key, ...Object.keys(spec.fields), ...computed];

  return (
    <section aria-labelledby="panel-title" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 id="panel-title" className="text-lg font-semibold">{title}</h2>
        {!editing && <button className="btn-primary" onClick={() => setEditing({})}>Tambah</button>}
      </div>

      {computed.length > 0 && <p className="text-sm text-muted">Kolom {computed.join(', ')} diatur otomatis oleh antrean cetak dan tidak bisa diubah manual.</p>}
      {error && <p role="alert" className="rounded-md border border-danger bg-red-50 p-3 text-sm text-danger">{error}</p>}
      {editing && <EntityForm spec={spec} initial={editing} refs={refs} onSubmit={save} onCancel={() => setEditing(null)} />}

      {rows === null && !error && <p className="text-sm text-muted">Memuat…</p>}
      {rows?.length === 0 && <p className="rounded-lg border border-dashed border-line p-8 text-center text-sm text-muted">Belum ada data.</p>}
      {rows?.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-xs uppercase tracking-wide text-muted">
              <tr>
                {columns.map((c) => <th key={c} scope="col" className="px-4 py-3 font-semibold">{humanize(c)}</th>)}
                <th scope="col" className="px-4 py-3"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row[spec.key]}>
                  {columns.map((c) => <td key={c} className="whitespace-nowrap px-4 py-3">{cell(c, row[c])}</td>)}
                  <td className="flex gap-2 px-4 py-2">
                    {rowActions?.(row)}
                    <button className="btn-ghost" onClick={() => setEditing(row)}>Ubah</button>
                    <button className="btn-danger" onClick={() => remove(row)}>Hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}