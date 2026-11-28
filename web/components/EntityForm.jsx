'use client';
import { useState } from 'react';
import { humanize, recordLabel } from '../lib/format';
import { isOptional, refTarget } from '../lib/schema';

const refOptions = ({ key, rows }) => rows.map((row) => [row[key], recordLabel(row, key)]);

/** Builds inputs from the API schema rules, so a new entity needs no new UI code. */
export default function EntityForm({ spec, initial, refs, onSubmit, onCancel }) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setErrors(err.fields ?? { form: err.message });
    } finally {
      setBusy(false);
    }
  }

  function input(field, rule) {
    const id = `field-${field}`;
    const common = { id, className: 'field', 'aria-invalid': Boolean(errors[field]), 'aria-describedby': `${id}-error` };
    const set = (value) => setValues((prev) => ({ ...prev, [field]: value }));
    const target = refTarget(rule);

    if (Array.isArray(rule) || target) {
      const options = target ? refOptions(refs[target]) : rule.map((value) => [value, humanize(value)]);
      const optional = isOptional(rule);
      return (
        <select {...common} value={values[field] ?? ''} required={!optional}
          onChange={(e) => set(e.target.value === '' ? null : target ? Number(e.target.value) : e.target.value)}>
          <option value="" disabled={!optional}>{optional ? 'Tidak ada' : 'Pilih…'}</option>
          {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      );
    }
    return (
      <input {...common} type={rule === 'int' ? 'number' : rule} min={rule === 'int' ? 1 : undefined} value={values[field] ?? ''} required
        onChange={(e) => set(rule === 'int' && e.target.value !== '' ? Number(e.target.value) : e.target.value)} />
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-line bg-white p-5">
      {Object.entries(spec.fields).map(([field, rule]) => (
        <div key={field}>
          <label htmlFor={`field-${field}`} className="mb-1 block text-sm font-medium capitalize">{humanize(field)}</label>
          {input(field, rule)}
          <p id={`field-${field}-error`} role="alert" className="mt-1 text-sm text-danger">{errors[field]}</p>
        </div>
      ))}
      {errors.form && <p role="alert" className="text-sm text-danger">{errors.form}</p>}
      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Batal</button>
      </div>
    </form>
  );
}
