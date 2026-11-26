import test from 'node:test';
import assert from 'node:assert/strict';
import {parseQuote,pairs} from './market.js';
test('parses spoken coin names, tickers, decimal quantities and digit strings',()=>{
  for(const [phrase,symbol,qty] of [
    ['What would I get for twelve SOL?','SOL',12],['quote me zero point two five bitcoin','BTC',.25],
    ['what would I get if I sold a quarter ether','ETH',.25],['two thousand three hundred and forty five x r p','XRP',2345],
    ['15,000 dogecoin','DOGE',15000],['one hundred sierra oscar lima','SOL',100],['0.5 litecoin','LTC',.5]
  ]) assert.deepEqual(parseQuote(phrase),{pair:symbol+'-USD',qty});
});
test('accepts each catalogued ticker by exact symbol',()=>{
  for(const pair of pairs) assert.deepEqual(parseQuote('12 '+pair.slice(0,-4)),{pair,qty:12});
});
test('rejects unsupported, ambiguous and invalid amounts',()=>{
 for(const query of ['zero sol','-1 SOL','some bitcoin','12 unknownfoobar','2 bitcoin or ether','one [unk] bitcoin'])
  assert.throws(()=>parseQuote(query));
});
