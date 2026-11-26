export function estimate(bids, quantity, fee) {
  if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(fee) || fee < 0 || fee > 10) throw Error('Invalid watch settings');
  let remaining = quantity, gross = 0, levels = 0, best = 0, last = Infinity;
  for (const [price, size] of bids) {
    const p = Number(price), s = Number(size);
    if (!(p > 0 && s > 0 && Number.isFinite(p) && Number.isFinite(s) && p <= last)) throw Error('Invalid order book');
    if (!levels) best = p;
    last = p;
    const fill = Math.min(remaining, s);
    gross += fill * p;
    remaining -= fill;
    levels++;
    if (remaining <= quantity * Number.EPSILON) return { net: gross * (1 - fee / 100), levels, impact: Math.max(0, 100 * (1 - gross / (quantity * best))) };
  }
  throw Error('Insufficient bid depth');
}
