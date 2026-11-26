import {voiceGrammar} from './market.js';
import {createModel} from 'vosk-browser';
const hostedModel='https://failediea.github.io/bidline/speech/en-us-015.bin';
let modelPromise;
function loadModel() {
  if(!modelPromise) modelPromise=createModel(import.meta.env.DEV ? location.origin+'/docs/speech/en-us-015.bin' : hostedModel, -1)
    .catch(error=>{modelPromise=null; throw error;});
  return modelPromise;
}
export function voiceInput({status,submit,getBridge}) {
  let active, generation=0;
  async function stop(){
    generation++;
    const s=active;
    if(!s) return;
    active=null; clearTimeout(s.timer);
    s.source?.disconnect(); s.node?.disconnect();
    s.stream?.getTracks().forEach(t=>t.stop());
    if(s.context) s.context.close().catch(()=>{});
    s.rec?.remove();
    if(s.bridge && s.opened) await s.bridge.audioControl(false).catch(()=>{});
  }
  async function finish(text){
    await stop();
    if(text) submit(text); else status('No speech heard. Try again.');
  }
  function flush(s){
    if(active!==s || s.flushing) return;
    s.flushing=true; clearTimeout(s.timer);
    s.rec.retrieveFinalResult();
    s.timer=setTimeout(()=>{if(active===s) finish('');},3000);
  }
  async function ask(){
    if(active){if(active.rec) flush(active); return;}
    const id=++generation, s={bridge:getBridge()};
    active=s;
    try{
      if(!s.bridge){s.context=new AudioContext();await s.context.resume();}
      if(id!==generation) return;
      status('Loading English voice model…');
      s.timer=setTimeout(()=>{if(active===s){stop();status('Voice model timed out. Tap to retry.');}},90000);
      const model=await loadModel();
      if(id!==generation) return;
      clearTimeout(s.timer);
      let rate=16000;
      if(!s.bridge){
        const stream=await navigator.mediaDevices.getUserMedia({audio:true});
        if(id!==generation){stream.getTracks().forEach(t=>t.stop());return;}
        s.stream=stream;
        rate=s.context.sampleRate;
      }
      if(id!==generation) return;
      s.rec=new model.KaldiRecognizer(rate,voiceGrammar);
      s.rec.on('result',({result})=>{if(active===s&&(result.text||s.flushing)) finish(result.text);});
      s.rec.on('error',()=>{if(active===s){stop();status('Speech recognition failed. Try again.');}});
      if(s.bridge){
        s.opened=await s.bridge.audioControl(true);
        if(id!==generation){if(s.opened) await s.bridge.audioControl(false);return;}
        if(!s.opened) throw Error('Allow the G2 microphone and try again.');
      }else{
        s.source=s.context.createMediaStreamSource(s.stream);
        s.node=s.context.createScriptProcessor(4096,1,1);
        s.node.onaudioprocess=e=>{if(active===s&&!s.flushing) s.rec.acceptWaveform(e.inputBuffer);};
        s.source.connect(s.node); s.node.connect(s.context.destination);
      }
      status('Listening… Say an amount and coin.');
      s.timer=setTimeout(()=>flush(s),9000);
    }catch(e){if(id===generation){await stop();status(e?.name==='NotAllowedError'?'Microphone permission is required.':e?.message||'Voice unavailable. Try again.');}}
  }
  function pcm(bytes){
    const s=active;
    if(!s?.rec || !s.bridge || s.flushing) return;
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const samples=new Float32Array(Math.floor(bytes.length/2));
    for(let i=0;i<samples.length;i++) samples[i]=view.getInt16(2*i,true)/32768;
    s.rec.acceptWaveformFloat(samples,16000);
  }
  return {ask,pcm,stop};
}



