// Adapterio sąsaja: join(code), send(event,payload), on(event,cb). Įvykiai: 'state' (šeimininkas → visi), 'action' (žaidėjas → šeimininkas).
import {SUPABASE_URL,SUPABASE_KEY} from './config.js?v=6';
class Base{constructor(){this.h={}}on(ev,cb){this.h[ev]=cb}emit(ev,p){this.h[ev]&&this.h[ev](p)}}
// Testavimui be Supabase: veikia tarp langų toje pačioje naršyklėje
export class BroadcastAdapter extends Base{
 async join(code){this.ch=new BroadcastChannel('kup-'+code);this.ch.onmessage=m=>this.emit(m.data.ev,m.data.p)}
 send(ev,p){this.ch.postMessage({ev,p})}}
// Tikras multiplayer: Supabase Realtime Broadcast (lentelių nereikia)
export class SupabaseAdapter extends Base{
 async join(code){
  const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  this.sb=createClient(SUPABASE_URL,SUPABASE_KEY);
  this.ch=this.sb.channel('kup-'+code,{config:{broadcast:{self:false}}});
  ['state','action'].forEach(ev=>this.ch.on('broadcast',{event:ev},m=>this.emit(ev,m.payload)));
  await new Promise((ok,no)=>this.ch.subscribe(s=>{if(s==='SUBSCRIBED')ok();else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED')no(new Error(s))}))}
 send(ev,p){this.ch.send({type:'broadcast',event:ev,payload:p})}}
export const createAdapter=()=>SUPABASE_URL?new SupabaseAdapter():new BroadcastAdapter();
