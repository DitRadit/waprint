export const refTarget = (rule) => (typeof rule === 'string' && rule.startsWith('ref:') ? rule.slice(4).replace('?', '') : null);
export const isOptional = (rule) => typeof rule === 'string' && rule.endsWith('?');
