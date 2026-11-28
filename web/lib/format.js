export const humanize = (text) => text.replaceAll('_', ' ').replaceAll('-', ' ');

/** Readable label for a record shown in a dropdown. */
export const recordLabel = (row, key) => `#${row[key]} ${row.name ?? row.customer_name ?? row.file_name ?? ''}`.trim();

export const rupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);

export const STATUS_LABEL = {
  editing: 'Diedit di PC Waprint',
  pending: 'Menunggu giliran',
  printing: 'Sedang dicetak',
  done: 'Selesai, silakan diambil',
  cancelled: 'Dibatalkan',
};
