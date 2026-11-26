import {waitForEvenAppBridge, TextContainerProperty, CreateStartUpPageContainer, TextContainerUpgrade, OsEventTypeList as E} from '@evenrealities/even_hub_sdk';
import {estimate} from './quote.js';
import {pairs,names,parseQuote} from './market.js';
import {voiceInput} from './voice.js';
const el = id => document.getElementById(id);
const money = n => n.toLocaleString('en-US',{style:'currency',currency:'USD'});
let watch = {pair:'ETH-USD',qty:5,floor:10000,fee:0.6};
el('pair').replaceChildren(...pairs.map(pair=>new Option(pair+' · '+names[pair.slice(0,-4)],pair)));
function valid(w) {
  return w && pairs.includes(w.pair) && ['qty','floor','fee'].every(k=>Number.isFinite(w[k])) && w.qty>0 && w.floor>0 && w.fee>=0 && w.fee<=10;
}
try {const saved=JSON.parse(localStorage.bidline); if(valid(saved)) watch=saved;} catch {}
function sync(){ for(const [k,v] of Object.entries(watch)) el(k).value=v; }
sync();
let book, issue='Reading bids', revision=0, bridge, details=false, sent='', writing=false;
let pinned = null;
try {
  const saved = JSON.parse(localStorage.getItem('bidline.savedQuote'));
  if (valid(saved) && Number.isFinite(saved.net) && saved.net > 0 && Number.isFinite(saved.time)) pinned = saved;
} catch {}
function comparable() {
  return pinned && ['pair','qty','fee'].every(key => watch[key] === pinned[key]);
}
function difference(net) {
  const delta = net - pinned.net;
  return (delta < 0 ? '−' : '+') + money(Math.abs(delta));
}
function saveQuote() {
  const quote = snapshot();
  if (!Number.isFinite(quote.net)) return;
  pinned = {...watch, net:quote.net, time:book.time};
  try { localStorage.setItem('bidline.savedQuote', JSON.stringify(pinned)); } catch {}
  details = false;
  render();
}
el('pin').onclick = saveQuote;
function persist(){ try {localStorage.bidline=JSON.stringify(watch);} catch {} }
function snapshot(){
  const age=book ? Math.max(0,Math.floor((Date.now()-book.time)/1000)) : null;
  if(!book || age>25) return {state:book?'Quote expired':issue,age};
  try {
    const q=estimate(book.bids,watch.qty,watch.fee);
    return {...q,age,state:q.net>=watch.floor?'TARGET MET':'Watching'};
  } catch(e){return {state:e.message,age};}
}
function render(){
  const q=snapshot(), live=q.net!==undefined;
  el('amount').textContent=live?money(q.net):'—';
  el('signal').textContent=live?q.state+' · '+money(Math.abs(q.net-watch.floor))+(q.net>=watch.floor?' above minimum':' below minimum'):q.state;
  el('impact').textContent=live?q.impact.toFixed(3)+'%':'—';
  el('levels').textContent=live?q.levels:'—';
  el('age').textContent=q.age===null?'—':q.age+' s';
  el('pin').disabled = !live;
  el('saved').textContent = pinned
    ? money(pinned.net)+' for '+pinned.qty+' '+pinned.pair.split('-')[0]+' · '+pinned.fee+'% fee · '+new Date(pinned.time).toLocaleString()+
      (live && comparable() ? ' · Change '+difference(q.net) : '')
    : 'Save an estimate to compare it with the next live quote.';
  updateLens();
}
let voiceMessage='', voiceUntil=0;
function voiceStatus(text,seconds=12){
  voiceMessage=text; voiceUntil=Date.now()+seconds*1000;
  el('heard').textContent=text; updateLens();
}
function spoken(text){
  try {
    const next=parseQuote(text);
    if(next.pair!==watch.pair){book=null;issue='Reading bids';}
    Object.assign(watch,next); details=false;
    sync();persist();voiceStatus('Heard “'+text+'” · '+next.qty+' '+next.pair,0);
    render();refresh();
  }catch(error){voiceStatus('Heard “'+text+'”. '+error.message);}
}
const voice=voiceInput({getBridge:()=>bridge,status:text=>voiceStatus(text,text.startsWith('Loading')?90:12),submit:spoken});
el('ask').onclick=voice.ask;
el('utterance').onsubmit=e=>{e.preventDefault();spoken(el('phrase').value);};
document.addEventListener('visibilitychange',()=>{if(document.hidden){voice.stop();voiceUntil=0;}});
function lens(){
  if(Date.now()<voiceUntil) return 'BIDLINE   /   VOICE QUOTE\n\n'+voiceMessage;
  const q=snapshot(), asset=watch.pair.split('-')[0];
  if(q.net===undefined) return 'BIDLINE   /   '+asset+'\n\n'+q.state+'\nWatch paused';
  if(details) return 'BIDLINE   /   QUOTE DETAILS\n\nImpact   '+q.impact.toFixed(3)+'%\n'+q.levels+' bid levels   /   '+q.age+'s old\nFee setting   '+watch.fee+'%\nUp: ask   /   Down: save   /   Tap: back';
  const change = comparable() ? 'Vs saved   '+difference(q.net) : '';
  return 'BIDLINE   /   '+q.state.toUpperCase()+'\n\n'+money(q.net)+'   net\n'+watch.qty+' '+asset+'   /   floor '+money(watch.floor)+'\n'+change+'\nHold: ask   /   Tap: details';
}
async function updateLens(){
  if(!bridge || writing) return;
  writing=true;
  try {
    const content=lens();
    if(content!==sent && await bridge.textContainerUpgrade(new TextContainerUpgrade({containerID:1,containerName:'watch',content}))) sent=content;
  } catch(e){console.warn('Display update',String(e));} finally {writing=false;}
}
async function refresh(){
  const id=++revision;
  try {
    const url = import.meta.env.MODE === 'glasses'
      ? 'https://api.exchange.coinbase.com/products/'+watch.pair+'/book?level=2&t='+Date.now()
      : '/api/book/'+watch.pair;
    const response=await fetch(url,{signal:AbortSignal.timeout(7000)});
    if(!response.ok) throw Error('Feed unavailable');
    const data=await response.json(), time=Date.parse(data.time);
    if(!Number.isFinite(time)||time>Date.now()+5000||!Array.isArray(data.bids)) throw Error('Invalid exchange timestamp or book');
    if(id===revision) book={time,bids:data.bids};
  } catch {if(id===revision){book=null;issue='Feed unavailable';}}
  render();
}
el('settings').onsubmit=e=>{
  e.preventDefault();
  const next={pair:el('pair').value,qty:+el('qty').value,floor:+el('floor').value,fee:+el('fee').value};
  if(!valid(next)) return;
  if(next.pair!==watch.pair){book=null;issue='Reading bids';}
  watch=next;persist();render();refresh();
};
refresh();setInterval(refresh,8000);setInterval(render,1000);
waitForEvenAppBridge().then(async b=>{
  const container=new TextContainerProperty({containerID:1,containerName:'watch',xPosition:10,yPosition:8,width:556,height:272,paddingLength:5,content:lens(),isEventCapture:1});
  const result=await b.createStartUpPageContainer(new CreateStartUpPageContainer({containerTotalNum:1,textObject:[container]}));
  if(result!==0) throw Error('Display initialization '+result);
  bridge=b;el('device').textContent='G2 connected · Swipe up or down adjusts the minimum by 10%.';
  b.onEvenHubEvent(e=>{
    if(e.audioEvent){voice.pcm(e.audioEvent.audioPcm);return;}
    const envelope=e.textEvent||e.sysEvent;
    if(!envelope) return;
    const type=envelope.eventType??E.CLICK_EVENT;
    if(type===E.LONG_PRESS_EVENT){voice.ask();return;}
    if(type===E.FOREGROUND_EXIT_EVENT||type===E.SYSTEM_EXIT_EVENT||type===E.ABNORMAL_EXIT_EVENT){voice.stop();return;}
    if(type===E.DOUBLE_CLICK_EVENT){voice.stop();b.shutDownPageContainer(1);return;}
    if(type===E.CLICK_EVENT) details=!details;
    if(type===E.SCROLL_TOP_EVENT||type===E.SCROLL_BOTTOM_EVENT){
      if(details) {
        if(type===E.SCROLL_BOTTOM_EVENT) saveQuote(); else voice.ask();
        return;
      }
      watch.floor=Math.max(0.01,Math.round(watch.floor*(type===E.SCROLL_TOP_EVENT?1.1:0.9)*100)/100);
      sync();persist();details=false;
    }
    render();
  });render();
}).catch(e=>{el('device').textContent='Phone companion · Tap Ask by voice';console.warn(String(e));});


