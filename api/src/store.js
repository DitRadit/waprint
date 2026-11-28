import { entities } from './entities.js';

const seed = {
  users: [{ user_id: 1, name: 'Adi', email: 'adi@example.com', role: 'student' }],
  printers: [{ printer_id: 1, name: 'Printer A', type: 'color' }],
  'print-jobs': [
    {
      job_id: 1, customer_name: 'Adi', printer_id: null, file_name: 'assignment.pdf',
      copies: 2, color_mode: 'black_white', edit: 'no', status: 'pending', code: 'WP-DEMO0001',
    },
  ],
  payments: [{ payment_id: 1, job_id: 1, amount: 400, payment_status: 'unpaid' }],
};

// shortcut: data lives in process memory (assignment forbids a database), so it resets on restart
// and is not shared between instances; every instance starts from the same seed.
export function createStore() {
  const tables = Object.fromEntries(
    Object.keys(entities).map((name) => [name, { rows: structuredClone(seed[name]), next: seed[name].length + 1 }]),
  );
  const store = {
    list: (name) => tables[name].rows,
    get: (name, id) => tables[name].rows.find((row) => row[entities[name].key] === id),
    create(name, data) {
      const row = { [entities[name].key]: tables[name].next++, ...data };
      tables[name].rows.push(row);
      return row;
    },
    update: (name, id, data) => Object.assign(store.get(name, id), data),
    remove(name, id) {
      tables[name].rows = tables[name].rows.filter((row) => row[entities[name].key] !== id);
    },
  };
  return store;
}