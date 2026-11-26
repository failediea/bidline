import names from './markets.json' with {type:'json'};

export const pairs = Object.keys(names).map(symbol => symbol + '-USD');
const normalize = text => text.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9.]+/g,' ').trim();
const aliases = new Map();
function alias(name, symbol) {
  const key = normalize(name);
  if (!key) return;
  if (aliases.has(key) && aliases.get(key) !== symbol) aliases.set(key, null);
  else aliases.set(key, symbol);
}
for (const [symbol,name] of Object.entries(names)) {
  alias(symbol,symbol); alias(name,symbol); alias(symbol.split('').join(' '),symbol);
  const alphabet='alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu'.split(' ');
  const digits='zero one two three four five six seven eight nine'.split(' ');
  alias([...symbol.toLowerCase()].map(c=>alphabet[c.charCodeAt(0)-97]||digits[Number(c)]||c).join(' '),symbol);
}
for (const [name,symbol] of Object.entries({ether:'ETH',bitcoins:'BTC',soul:'SOL',sole:'SOL',sols:'SOL','so lana':'SOL','so lawn a':'SOL','so lah na':'SOL','bit coin':'BTC','a da':'ADA','card anno':'ADA','doge coin':'DOGE','dogecoin':'DOGE','light coin':'LTC','chain link':'LINK',ripple:'XRP'})) {
  if (names[symbol]) alias(name,symbol);
}
const units = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function whole(words) {
  if (/^\d+$/.test(words)) return Number(words);
  if (!words) return 0;
  const match = /^(.*?)\s*(billion|million|thousand)(?: (.*))?$/.exec(words);
  if(match){
    const factor={billion:1e9,million:1e6,thousand:1e3}[match[2]];
    const high=whole(match[1].trim()), low=whole((match[3]||'').replace(/^and /,''));
    return high>0 && high<1000 && low<factor ? high*factor+low : NaN;
  }
  const hundreds=/^(\w+) hundred(?: (?:and )?(.+))?$/.exec(words);
  if(hundreds){
    const n=units.indexOf(hundreds[1]), rest=whole(hundreds[2]||'');
    return n>0 && n<10 && rest<100 ? n*100+rest : NaN;
  }
  if(units.includes(words)) return units.indexOf(words);
  const [ten,unit,...extra]=words.split(' ');
  const t=tens.indexOf(ten), u=unit?units.indexOf(unit):0;
  return t>=0 && u>=0 && u<10 && !extra.length ? (t+2)*10+u : NaN;
}
function quantity(words) {
  if (/^(?:\d*\.)?\d+$/.test(words)) return Number(words);
  if (/^(a |one )?half$/.test(words)) return .5;
  if (/^(a |one )?quarter$/.test(words)) return .25;
  const parts=words.split(/\bpoint\b/).map(x=>x.trim());
  if(parts.length===1) return whole(words);
  if(parts.length!==2 || !parts[1]) return NaN;
  const digits=parts[1].split(' ').map(x=>/^\d+$/.test(x)?x:units.slice(0,10).indexOf(x));
  return digits.includes(-1)?NaN:Number(whole(parts[0])+'.'+digits.join(''));
}
export function parseQuote(text) {
  if (text.includes('[unk]')) throw Error('Please repeat or spell the coin ticker.');
  if (/-\s*\d/.test(text)) throw Error('Use a positive quantity.');
  let words=normalize(text.replace(/(\d),(?=\d{3}\b)/g,'$1')).replace(/\.$/,'')
    .replace(/^(?:(?:hey )?bidline )?/,'')
    .replace(/^(?:(?:what )?(?:would|will|could|can) i get (?:for|four|if i (?:sell|sold))|how much (?:is|are|would i get for)|quote(?: me)?|sell|price(?: of)?) /,'')
    .replace(/ (?:worth|please|in (?:usd|dollars))$/,'');
  const tokens=words.split(' ');
  for(let i=1;i<tokens.length;i++){
    const coin=tokens.slice(i).join(' ');
    const symbol=Object.hasOwn(names,coin.toUpperCase()) ? coin.toUpperCase() : aliases.get(coin);
    if(!symbol) continue;
    const qty=quantity(tokens.slice(0,i).join(' '));
    if(Number.isFinite(qty)&&qty>0&&qty<=Number.MAX_SAFE_INTEGER) return {pair:symbol+'-USD',qty};
  }
  throw Error('Try an amount and coin name, like “twelve Solana”.');
}
export {names};
export const voiceGrammar = JSON.stringify([
  'what would i get for', 'what would i get if i sold', 'how much is', 'how much are',
  'quote me', 'sell', 'worth', 'in dollars', 'please', 'a half', 'a quarter',
  ...units,...tens,'point','hundred','thousand','million','billion','and',
  ...Array.from(aliases.keys()).filter(x=>/^[a-z ]+$/.test(x)), '[unk]'
]);

