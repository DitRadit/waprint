// shortcut: price is per copy of the whole document (page count is not read), upgrade to per-page pricing if needed.
export const PRICE = { black_white: 200, color: 1000 };
export const EDIT_FEE = 1500;

export const priceOf = (job) => job.copies * PRICE[job.color_mode] + (job.edit === 'yes' ? EDIT_FEE : 0);