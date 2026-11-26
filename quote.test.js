import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate } from './quote.js';
test('walks bids, handles partial last level, deducts fees', () => {
  const q = estimate([[100,1],[90,3]], 2, 1);
  assert.equal(q.net,188.1); assert.equal(q.levels,2); assert.ok(Math.abs(q.impact-5)<1e-10);
});
test('suppresses incomplete or malformed quotes', () => {
  for (const book of [[], [[1,1]], [[10,1],[11,1]], [[10,-2]]]) assert.throws(()=>estimate(book,2,0));
});
