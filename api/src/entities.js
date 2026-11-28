// Single source of truth: the API validates with it and the web UI builds its forms from it.
// Rule types: array = allowed values, 'int', 'email', 'text', 'ref:<entity>' ('?' suffix = optional).
export const entities = {
  users: { key: 'user_id', fields: { name: 'text', email: 'email', role: ['student', 'admin'] } },
  printers: {
    key: 'printer_id',
    fields: { name: 'text', type: ['color', 'black_white'] },
    // read-only: derived from the print queue (see queue.js), so admins cannot set it
    computed: ['status'],
  },
  'print-jobs': {
    key: 'job_id',
    fields: {
      customer_name: 'text',
      printer_id: 'ref:printers?',
      file_name: 'text',
      copies: 'int',
      color_mode: ['color', 'black_white'],
      edit: ['no', 'yes'],
      status: ['editing', 'pending', 'printing', 'done', 'cancelled'],
    },
  },
  payments: {
    key: 'payment_id',
    fields: { job_id: 'ref:print-jobs', amount: 'int', payment_status: ['unpaid', 'paid', 'refunded'] },
  },
};

/** Entity name a 'ref:' rule points to, else null. */
export const refTarget = (rule) => (typeof rule === 'string' && rule.startsWith('ref:') ? rule.slice(4).replace('?', '') : null);

const checks = {
  int: (v) => !(Number.isInteger(v) && v > 0) && 'must be a positive integer',
  email: (v) => !(typeof v === 'string' && /^\S+@\S+\.\S+$/.test(v)) && 'must be a valid email',
  text: (v) => !(typeof v === 'string' && v.trim()) && 'must not be empty',
};

/** Returns { data, errors }. `partial` skips missing fields (used by PUT). */
export function validate(name, body, store, partial = false) {
  const data = {};
  const errors = {};
  for (const [field, rule] of Object.entries(entities[name].fields)) {
    const value = body?.[field];
    const optional = typeof rule === 'string' && rule.endsWith('?');
    if (value === undefined || (optional && value === null)) {
      if (value === null) data[field] = null;
      else if (!partial && !optional) errors[field] = 'is required';
      continue;
    }
    let problem = false;
    if (Array.isArray(rule)) problem = !rule.includes(value) && `must be one of: ${rule.join(', ')}`;
    else if (refTarget(rule)) problem = !store.get(refTarget(rule), value) && 'references a missing record';
    else problem = checks[rule](value);
    if (problem) errors[field] = problem;
    else data[field] = typeof value === 'string' ? value.trim() : value;
  }
  return { data, errors };
}