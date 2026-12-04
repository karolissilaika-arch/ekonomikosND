import {CHARS,PERS,CATS} from './data.js?v=7';
import * as G from './game.js?v=7';
import {createAdapter} from './network.js?v=7';
import {ico} from './icons.js?v=7';
// ARCHITEKTŪRA: šeimininkas (kambario kūrėjas) vykdo visą žaidimo logiką ir botus (hostAction, tick...).
// Kiti žaidėjai siunčia tik veiksmus (act) ir gauna būsenos kopiją (recv). Slapta informacija (kuprinės turinys, botų įverčiai) lieka tik pas šeimininką.
const $=s=>document.querySelector(s),app=$('#app'),e=x=>Math.round(x)+' €';
const CE={Knygos:'book-open',Sportas:'volleyball',Technologijos:'cpu',Maistas:'utensils',Menas:'palette',Muzika:'music'},CC={Knygos:'#d9644a',Sportas:'#2e9e5b',Technologijos:'#3c7fcf',Maistas:'#d9971a',Menas:'#a553bd',Muzika:'#d94f84'};
const MC=['#d4a017','#8f979e','#b8733a'];
const NAMES=['Jonas','Ona','Petras','Rūta','Tomas','Gabija','Lukas'];
const MY=sessionStorage.mid||(sessionStorage.mid=Math.random().toString(36).slice(2,8)); // išlieka perkrovus puslapį
let BIDS={},LAST=Date.now(),CDEND=0,TLEND=0,S,net,HOST=false,BAG,EST=[],timer,pt=0,K='',lockUntil=0,lastPrice=-1,oid=0,TS={};
const me=()=>S.players.find(p=>p.id===MY),byId=id=>S.players.find(p=>p.id===id);
const log=t=>{S.log.unshift(t);S.log.length=Math.min(S.log.length,40)};
const chI=id=>ico(CHARS.find(c=>c.id===id).ic);
const act=a=>HOST?hostAction({...a,id:MY}):net.send('action',{...a,id:MY});
// Paskolos: limitas 60% pradinio biudžeto; mokestis iškart pridedamas prie skolos; palūkanos kas raundą. Rizikuotojas – perpus pigiau, limitas +50%.
const LIM=p=>Math.round(S.bg*.6*(p.ch==='riz'?1.5:1)),FEE=p=>p.ch==='riz'?.05:.1,RATE=p=>p.ch==='riz'?.025:.05,LOANS=[100,250,500];
const hc=(p,lv)=>Math.round(G.HCOST[lv]*(p.ch==='eks'?.5:1)); // Ekspertas: užuominos pigesnės
const reserve=p=>S.phase==='auction'&&S.au?(!S.au.sealed&&S.au.leader===p.id?S.au.price:0)+(BIDS[p.id]||0):0; // pinigai, kurių negalima grąžinti, nes jau pasiūlyti
const iname=u=>{for(const p of S.players){const i=(p.items||[]).find(x=>x.u===u);if(i)return`${ico(i.i)} ${i.n}`}return'?'};

/* ================= PRISIJUNGIMAS ================= */
// QR kodas (sugeneruotas iš anksto, veikia be interneto) į žaidimo puslapį
const QR=`<svg viewBox="0 0 41 41" width="180" height="180" role="img" aria-label="QR kodas į žaidimą" style="background:#fff;border-radius:8px"><path fill="#000" shape-rendering="crispEdges" d="M4 4h7v1h-7zM13 4h3v1h-3zM20 4h1v1h-1zM22 4h3v1h-3zM27 4h1v1h-1zM30 4h7v1h-7zM4 5h1v1h-1zM10 5h1v1h-1zM13 5h1v1h-1zM15 5h1v1h-1zM19 5h2v1h-2zM22 5h1v1h-1zM24 5h2v1h-2zM28 5h1v1h-1zM30 5h1v1h-1zM36 5h1v1h-1zM4 6h1v1h-1zM6 6h3v1h-3zM10 6h1v1h-1zM12 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM23 6h1v1h-1zM25 6h2v1h-2zM30 6h1v1h-1zM32 6h3v1h-3zM36 6h1v1h-1zM4 7h1v1h-1zM6 7h3v1h-3zM10 7h1v1h-1zM12 7h1v1h-1zM14 7h1v1h-1zM19 7h1v1h-1zM22 7h2v1h-2zM26 7h3v1h-3zM30 7h1v1h-1zM32 7h3v1h-3zM36 7h1v1h-1zM4 8h1v1h-1zM6 8h3v1h-3zM10 8h1v1h-1zM12 8h3v1h-3zM17 8h4v1h-4zM24 8h1v1h-1zM27 8h1v1h-1zM30 8h1v1h-1zM32 8h3v1h-3zM36 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM12 9h2v1h-2zM16 9h1v1h-1zM22 9h2v1h-2zM25 9h1v1h-1zM30 9h1v1h-1zM36 9h1v1h-1zM4 10h7v1h-7zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h7v1h-7zM12 11h4v1h-4zM18 11h1v1h-1zM20 11h1v1h-1zM23 11h4v1h-4zM4 12h1v1h-1zM6 12h5v1h-5zM13 12h1v1h-1zM17 12h2v1h-2zM21 12h3v1h-3zM26 12h3v1h-3zM30 12h5v1h-5zM5 13h1v1h-1zM8 13h1v1h-1zM12 13h3v1h-3zM16 13h3v1h-3zM20 13h5v1h-5zM26 13h2v1h-2zM30 13h2v1h-2zM33 13h2v1h-2zM36 13h1v1h-1zM4 14h1v1h-1zM7 14h1v1h-1zM9 14h2v1h-2zM13 14h1v1h-1zM15 14h1v1h-1zM17 14h3v1h-3zM21 14h1v1h-1zM24 14h1v1h-1zM29 14h1v1h-1zM32 14h1v1h-1zM34 14h2v1h-2zM5 15h5v1h-5zM12 15h1v1h-1zM14 15h1v1h-1zM16 15h2v1h-2zM20 15h3v1h-3zM25 15h3v1h-3zM29 15h1v1h-1zM32 15h4v1h-4zM5 16h1v1h-1zM7 16h4v1h-4zM12 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM18 16h1v1h-1zM20 16h1v1h-1zM23 16h1v1h-1zM26 16h4v1h-4zM31 16h3v1h-3zM35 16h1v1h-1zM6 17h4v1h-4zM11 17h1v1h-1zM19 17h1v1h-1zM21 17h2v1h-2zM25 17h1v1h-1zM27 17h1v1h-1zM30 17h1v1h-1zM34 17h3v1h-3zM10 18h2v1h-2zM14 18h2v1h-2zM19 18h2v1h-2zM24 18h1v1h-1zM29 18h2v1h-2zM32 18h1v1h-1zM35 18h1v1h-1zM4 19h2v1h-2zM7 19h1v1h-1zM11 19h3v1h-3zM15 19h5v1h-5zM23 19h5v1h-5zM29 19h2v1h-2zM32 19h1v1h-1zM34 19h1v1h-1zM4 20h1v1h-1zM8 20h1v1h-1zM10 20h2v1h-2zM14 20h1v1h-1zM18 20h2v1h-2zM21 20h1v1h-1zM23 20h1v1h-1zM26 20h4v1h-4zM31 20h2v1h-2zM36 20h1v1h-1zM5 21h1v1h-1zM8 21h1v1h-1zM11 21h1v1h-1zM13 21h1v1h-1zM17 21h2v1h-2zM22 21h3v1h-3zM26 21h2v1h-2zM30 21h2v1h-2zM33 21h4v1h-4zM9 22h2v1h-2zM12 22h2v1h-2zM15 22h1v1h-1zM19 22h1v1h-1zM22 22h1v1h-1zM24 22h1v1h-1zM26 22h1v1h-1zM28 22h1v1h-1zM30 22h3v1h-3zM34 22h2v1h-2zM4 23h4v1h-4zM11 23h9v1h-9zM25 23h10v1h-10zM6 24h1v1h-1zM8 24h1v1h-1zM10 24h1v1h-1zM13 24h2v1h-2zM16 24h2v1h-2zM22 24h1v1h-1zM26 24h1v1h-1zM28 24h2v1h-2zM31 24h3v1h-3zM36 24h1v1h-1zM4 25h2v1h-2zM8 25h1v1h-1zM12 25h1v1h-1zM17 25h1v1h-1zM19 25h2v1h-2zM23 25h1v1h-1zM25 25h3v1h-3zM30 25h2v1h-2zM33 25h1v1h-1zM36 25h1v1h-1zM4 26h1v1h-1zM10 26h2v1h-2zM15 26h1v1h-1zM17 26h1v1h-1zM22 26h1v1h-1zM28 26h1v1h-1zM30 26h1v1h-1zM32 26h1v1h-1zM35 26h1v1h-1zM4 27h1v1h-1zM6 27h1v1h-1zM13 27h3v1h-3zM20 27h1v1h-1zM24 27h4v1h-4zM29 27h2v1h-2zM32 27h5v1h-5zM4 28h1v1h-1zM7 28h2v1h-2zM10 28h3v1h-3zM15 28h1v1h-1zM17 28h1v1h-1zM21 28h1v1h-1zM26 28h7v1h-7zM12 29h1v1h-1zM14 29h2v1h-2zM17 29h2v1h-2zM20 29h2v1h-2zM23 29h3v1h-3zM27 29h2v1h-2zM32 29h1v1h-1zM34 29h1v1h-1zM36 29h1v1h-1zM4 30h7v1h-7zM13 30h1v1h-1zM16 30h1v1h-1zM18 30h4v1h-4zM27 30h2v1h-2zM30 30h1v1h-1zM32 30h1v1h-1zM34 30h2v1h-2zM4 31h1v1h-1zM10 31h1v1h-1zM12 31h1v1h-1zM15 31h2v1h-2zM21 31h2v1h-2zM24 31h5v1h-5zM32 31h3v1h-3zM4 32h1v1h-1zM6 32h3v1h-3zM10 32h1v1h-1zM12 32h1v1h-1zM14 32h4v1h-4zM19 32h2v1h-2zM23 32h1v1h-1zM25 32h2v1h-2zM28 32h6v1h-6zM35 32h1v1h-1zM4 33h1v1h-1zM6 33h3v1h-3zM10 33h1v1h-1zM12 33h2v1h-2zM15 33h2v1h-2zM18 33h2v1h-2zM22 33h1v1h-1zM24 33h1v1h-1zM27 33h3v1h-3zM32 33h1v1h-1zM35 33h2v1h-2zM4 34h1v1h-1zM6 34h3v1h-3zM10 34h1v1h-1zM12 34h1v1h-1zM17 34h6v1h-6zM25 34h1v1h-1zM28 34h1v1h-1zM30 34h2v1h-2zM33 34h2v1h-2zM4 35h1v1h-1zM10 35h1v1h-1zM13 35h1v1h-1zM15 35h1v1h-1zM18 35h2v1h-2zM22 35h5v1h-5zM29 35h2v1h-2zM32 35h3v1h-3zM4 36h7v1h-7zM12 36h4v1h-4zM18 36h2v1h-2zM21 36h1v1h-1zM23 36h1v1h-1zM26 36h6v1h-6zM35 36h1v1h-1z"/></svg>`;
const qrCard=()=>`<div class=card style="text-align:center"><b>Pakviesk draugus</b><div style="margin:8px 0">${QR}</div><small><a href="https://karolissilaika-arch.github.io/ekonomikosND/">Kuprinių aukcionas</a><br>Nuskenuok ir žaisk telefonu</small></div>`;
function menu(){
 app.innerHTML=`<h1>${ico('backpack','lg')} Kuprinių aukcionas</h1><div class=card>
 <label>Vardas <input id=nm placeholder="Tavo vardas"></label>
 <div class=chars>${CHARS.map((c,i)=>`<label class=char><input type=radio name=ch value=${c.id} ${i?'':'checked'}><b>${ico(c.ic)} ${c.name}</b><small>${c.desc}</small></label>`).join('')}</div>
 <div class=row><div><button id=mk>Sukurti kambarį</button></div><div><label>Kambario kodas<input id=cd2 maxlength=4 size=6 style="text-transform:uppercase"></label><button id=jn class=alt>Prisijungti</button></div></div><div id=er class=bad></div></div>${rulesCard()}${qrCard()}`;
 const info=()=>({name:$('#nm').value.trim()||'Žaidėjas',ch:document.querySelector('[name=ch]:checked').value});
 $('#mk').onclick=()=>enter(info(),true);
 $('#jn').onclick=()=>{const c=$('#cd2').value.trim().toUpperCase();c.length===4?enter(info(),false,c):$('#er').textContent='Įvesk 4 raidžių kambario kodą.'}}

async function enter(inf,host,code){
 HOST=host;code=code||Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random()*24)]).join('');
 net=createAdapter();app.innerHTML='<div class=card>Jungiamasi…</div>';
 try{await net.join(code)}catch(x){app.innerHTML=`<div class="card bad">Nepavyko prisijungti prie Supabase (${x.message}). Patikrink js/config.js. <button onclick=location.reload()>Atgal</button></div>`;return}
 net.on('action',a=>HOST&&hostAction(a));net.on('state',st=>!HOST&&recv(st));
 setInterval(upd,250);
 const wl=()=>{try{navigator.wakeLock&&navigator.wakeLock.request('screen').catch(()=>{})}catch(x){}}; // ekranas neužgęsta žaidžiant
 wl();document.addEventListener('visibilitychange',()=>{if(document.hidden||!S)return;wl();
  if(HOST){if(S.phase==='auction'&&S.au)tick();commit()}else net.send('action',{t:'SYNC',id:MY})});
 const w=document.createElement('div');w.id='warn';w.style.cssText='position:fixed;top:0;left:0;right:0;background:#c93c3c;color:#fff;text-align:center;padding:6px;display:none;z-index:9';w.textContent='Nėra ryšio su šeimininku… laukiama';document.body.append(w);
 if(host){S={phase:'lobby',code,cfg:{bots:3,diff:2,rounds:15,bg:1000},log:[],players:[{id:MY,name:inf.name,ch:inf.ch,bot:false}]};commit()}
 else{net.send('action',{t:'JOIN',id:MY,name:inf.name,ch:inf.ch});
  setTimeout(()=>{if(!S)app.innerHTML='<div class="card bad">Kambarys nerastas arba šeimininkas neatsako. <button onclick=location.reload()>Atgal</button></div>'},6000)}}

/* ================= BŪSENOS SINCHRONIZACIJA ================= */
function pub(){return{...S,au:S.au&&{price:S.au.price,leader:S.au.leader,left:Math.max(0,S.au.end-Date.now()),sealed:S.au.sealed,subm:S.au.subm}}} // be slaptų laukų
function track(){if(S.au&&!S.au.sealed&&S.au.price!==lastPrice){lastPrice=S.au.price;lockUntil=Date.now()+700}} // atšaldymas po kiekvieno pasiūlymo
function commit(){track();if(!pt)pt=setTimeout(()=>{pt=0;net.send('state',pub())},120);refresh()} // šeimininkas: siunčia (sujungia dažnus pakeitimus)
function recv(st){LAST=Date.now();S=st;if(S.au)S.au.end=Date.now()+S.au.left;track();refresh()}
const key=()=>JSON.stringify([S.phase,S.round,S.lv&&S.lv[MY],S.htxt&&S.htxt.length,S.offers,S.ready,!!S.rev,S.players.map(p=>[p.id,p.money,p.items&&p.items.length,p.debt])]);
function refresh(){const k=key();if(k!==K){K=k;render()}else{logR();upd()}} // perpiešia tik pasikeitus fazei/inventoriui (kad neprarastum įvesties)

/* ================= ŠEIMININKO LOGIKA ================= */
function hostAction(a){
 const p=byId(a.id);
 if(a.t==='SYNC')return commit(); // žaidėjas grįžo į puslapį – išsiunčiam šviežią būseną
 if(a.t==='JOIN'){if(S.phase==='lobby'&&!p&&S.players.length<8)S.players.push({id:a.id,name:a.name,ch:a.ch,bot:false});return commit()}
 if(!p||p.bot)return;
 if(a.t==='BID'&&S.phase==='auction'&&S.au&&a.expect===S.au.price&&a.add>0)bid(p,S.au.price+a.add); // expect: pasiūlymas galioja tik jei kaina nepasikeitė
 if(a.t==='HINT'&&S.phase==='auction'){const lv=S.lv[p.id]||1,c=hc(p,lv+1);if(lv<3&&p.money-c>=(BIDS[p.id]||0)&&p.money>=c){p.money-=c;S.lv[p.id]=lv+1;syncHints();commit()}}
 if(a.t==='SBID'&&S.phase==='auction'&&S.au&&S.au.sealed&&!S.au.subm.includes(p.id)){const v=Math.floor(+a.amount);
  if(v>0&&v<=p.money){BIDS[p.id]=v;S.au.subm.push(p.id);S.au.subm.length>=S.players.filter(x=>!x.bot).length?resolveSealed():commit()}} // uždaras: pasiūlymas slaptas, kol atidaroma kuprinė
 if(a.t==='LOAN'&&['auction','reveal','trade'].includes(S.phase))loan(p,+a.amt);
 if(a.t==='REPAY'&&['auction','reveal','trade'].includes(S.phase))repay(p,a.all?1e9:+a.amt);
 if(a.t==='OFFER'&&S.phase==='trade')offer(p,a);
 if(a.t==='RESP'&&S.phase==='trade'){const o=S.offers.find(x=>x.id===a.oid);if(o&&o.to===p.id&&o.st==='wait'){if(a.ok)doTrade(o);else{o.st='no';log(`${p.name} atmetė ${byId(o.from).name} pasiūlymą`)}commit()}}
 if(a.t==='READY'&&S.phase==='trade'){if(!S.ready.includes(p.id))S.ready.push(p.id);S.ready.length>=S.players.filter(x=>!x.bot).length?finish():commit()}}

function startGame(){
 const hs=S.players.filter(p=>!p.bot),nb=Math.max(hs.length<2?1:0,Math.min(S.cfg.bots,8-hs.length));
 const rest=CHARS.slice().sort(()=>G.R()-.5);
 for(let i=0;i<nb;i++){const pr=G.pick(PERS);S.players.push({id:'b'+i,name:'Botas '+NAMES[i],ch:rest[i%rest.length].id,bot:true,pers:pr[0],pf:pr[1]})}
 S.players.forEach(p=>{p.money=S.cfg.bg;p.items=[];p.won=0;p.over=0;p.debt=0});
 S.mk={};S.sup={};S.chg={};S.evt=null;CATS.forEach(c=>S.mk[c]=1);
 Object.assign(S,{bg:S.cfg.bg,rounds:S.cfg.rounds,diff:S.cfg.diff,round:0});nextRound()}
function syncHints(){const m=Math.max(...Object.values(S.lv));S.htxt=Array.from({length:m},(_,i)=>G.hint(BAG,i+1))}
function nextRound(){
 S.round++;if(S.round>S.rounds)return startTrade();
 BAG=G.makeBags(1)[0];S.lv={};S.players.filter(p=>!p.bot).forEach(p=>S.lv[p.id]=p.ch==='det'?2:1);syncHints();startAuction()}
function startAuction(){
 const sealed=S.round%5===0;BIDS={}; // kas 5-as raundas – uždaras (antros kainos) aukcionas
 S.au={price:sealed?0:5,leader:null,end:Date.now()+(sealed?20000:12000),sealed,subm:[]};S.rev=null;lastPrice=-1;
 EST=S.players.map(p=>p.bot&&G.R()>.2?G.botEst(BAG,S.diff,S.mk):0); // ~20% botų kiekviename raunde nesidomi kuprine
 if(sealed)S.players.forEach((p,i)=>{if(p.bot){const v=Math.floor(Math.min(p.money,G.botCap(p,EST[i])));if(v>0)BIDS[p.id]=v}});
 S.phase='auction';
 clearInterval(timer);timer=setInterval(tick,1000);commit()}
function bid(p,amt){if(amt>p.money)return;S.au.price=amt;S.au.leader=p.id;S.au.end=Date.now()+8000;log(`${p.name} pakėlė kainą iki ${e(amt)}`);commit()}
function tick(){
 if(S.au.sealed){Date.now()>=S.au.end?resolveSealed():commit();return}
 if(Date.now()>=S.au.end)return resolve();
 S.players.forEach((p,i)=>{if(!p.bot||S.au.leader===p.id||G.R()>.18)return;
  const nx=S.au.price+G.pick([5,5,10,15]);if(nx<=Math.min(p.money,G.botCap(p,EST[i])))bid(p,nx)});
 commit()}
function resolveSealed(){ // laimi didžiausias pasiūlymas, moka antrą pagal dydį (jei vienas – minimalią 5 €)
 const en=Object.entries(BIDS).sort((x,y)=>y[1]-x[1]);
 if(en.length){S.au.leader=en[0][0];S.au.price=Math.min(en[0][1],en.length>1?en[1][1]:5)}resolve()}
function resolve(){clearInterval(timer);const a=S.au,t=G.total(BAG.items);
 BAG.items.forEach(i=>S.sup[i.c]=(S.sup[i.c]||0)+1); // pasiūla: kiek kategorijos daiktų pateko į rinką
 const bids=a.sealed?Object.entries(BIDS).map(([id,v])=>({n:byId(id).name,v})).sort((x,y)=>y.v-x.v):null;
 if(a.leader){const w=byId(a.leader);w.money-=a.price;w.items.push(...BAG.items);w.won++;w.over=Math.max(w.over,a.price-t);log(`${w.name} laimėjo kuprinę už ${e(a.price)}`)}
 S.rev={items:BAG.items,w:a.leader,price:a.price,bids};S.phase='reveal';S.cd=7;CDEND=Date.now()+7000;S.au=null;commit();
 timer=setInterval(()=>{S.cd=Math.max(0,Math.ceil((CDEND-Date.now())/1000));if(Date.now()>=CDEND){clearInterval(timer);roundEnd()}else commit()},1000)}
function roundEnd(){
 S.players.forEach(p=>{if(p.ch==='ban'){const i=Math.round(p.money*(p.bot?.025:.05));p.money+=i;if(!p.bot)log(`${ico('landmark')} ${p.name}: palūkanos +${i} €`)}});
S.players.forEach(p=>{if(p.debt>0){const i=Math.ceil(p.debt*RATE(p));p.debt+=i;if(!p.bot)log(`${ico('banknote')} ${p.name}: skolos palūkanos +${i} €`)}});
if(S.round%3===0)market();
 nextRound()}
function market(){ // daug pasiūlytos kategorijos pinga, reta – brangsta; plius atsitiktinis paklausos šokas vienai kategorijai
 const avg=CATS.reduce((t,c)=>t+(S.sup[c]||0),0)/CATS.length,old={...S.mk},x=G.pick(CATS),shock=G.pick([-.2,-.15,.15,.2,.25]);
 CATS.forEach(c=>{let d=Math.max(-.3,Math.min(.3,(avg-(S.sup[c]||0))*.06));if(c===x)d+=shock;
  S.mk[c]=Math.round(Math.max(.6,Math.min(1.6,S.mk[c]*(1+d)))*100)/100;S.chg[c]=S.mk[c]/old[c]-1});
 const why=c=>{const r=[],d=(S.sup[c]||0)-avg;if(d>=1)r.push('per daug pasiūlos');else if(d<=-1)r.push('pasiūlos trūksta');if(c===x)r.push(shock>0?'paklausa išaugo':'paklausa nukrito (mada pasikeitė)');return r.join(' + ')};
 const parts=CATS.filter(c=>Math.abs(S.chg[c])>=.03).sort((a,b)=>Math.abs(S.chg[b])-Math.abs(S.chg[a])).slice(0,4).map(c=>`${c}: ${why(c)||'nedideli svyravimai'}, kaina ${S.chg[c]>0?'+':'−'}${Math.round(Math.abs(S.chg[c])*100)}%`);
 S.evt={after:S.round,txt:`Rinkos pokytis po ${S.round} raundo. ${parts.length?parts.join('. ')+'.':'Kainos beveik nepasikeitė.'}`};
 log(`${ico('coins')} ${S.evt.txt}`);S.sup={}}
function loan(p,x){x=Math.floor(x);if(!LOANS.includes(x))return;const d=Math.ceil(x*(1+FEE(p)));if(p.debt+d>LIM(p))return;
 p.money+=x;p.debt+=d;log(`${ico('banknote')} ${p.name} pasiskolino ${e(x)} (skola +${e(d)})`);commit()}
function repay(p,x){x=Math.min(Math.floor(x),p.debt,Math.floor(p.money-reserve(p)));if(!(x>0))return;
 p.money-=x;p.debt-=x;log(`${ico('banknote')} ${p.name} grąžino ${e(x)} skolos`);commit()}
function startTrade(){
 S.phase='trade';S.offers=[];S.ready=[];S.tl=90;TLEND=Date.now()+90000;S.rev=null;log(`${ico('handshake')} Aukcionai baigti. Prekyba!`);
 clearInterval(timer);timer=setInterval(()=>{S.tl=Math.max(0,Math.ceil((TLEND-Date.now())/1000));Date.now()>=TLEND?finish():commit()},1000);commit()}
function offer(p,a){
 const to=byId(a.to),m=Math.round(+a.m||0),give=a.give?p.items.find(i=>i.u===a.give):null,get=a.get?(to&&to.items.find(i=>i.u===a.get)):null;
 if(!to||to===p||(!give&&!get)||(a.give&&!give)||(a.get&&!get)||m>p.money||-m>to.money){log(`${p.name}: neteisingas pasiūlymas`);return commit()}
 const o={id:++oid,from:p.id,to:to.id,give:a.give||null,get:a.get||null,m,st:'wait'};S.offers.push(o);
 if(to.bot){if(G.botAccepts(to,give,get,m,S.diff,S.mk))doTrade(o);else{o.st='no';log(`${to.name} atmetė ${p.name} pasiūlymą`)}}
 else log(`${p.name} pasiūlė sandorį ${to.name}`);
 commit()}
function doTrade(o){ // m>0: siūlytojas moka; m<0: gavėjas moka. Verslininkas gauna +10% pinigų
 const A=byId(o.from),B=byId(o.to),gi=A.items.find(i=>i.u===o.give),ti=B.items.find(i=>i.u===o.get);
 if((o.give&&!gi)||(o.get&&!ti)||(o.m>0&&A.money<o.m)||(o.m<0&&B.money<-o.m)){o.st='no';return log('Sandoris nebegalimas')}
 if(gi){A.items=A.items.filter(i=>i!==gi);B.items.push(gi)}if(ti){B.items=B.items.filter(i=>i!==ti);A.items.push(ti)}
 const amt=Math.abs(o.m),pay=o.m>0?A:B,rec=o.m>0?B:A;pay.money-=amt;rec.money+=amt*(rec.ch==='ver'?1.1:1);
 o.st='ok';log(`<span class=good>${ico('circle-check')} ${A.name} ir ${B.name} sudarė sandorį</span>`)}
function finish(){
 clearInterval(timer);S.phase='end';
 S.results=S.players.map(p=>{const v=G.worth(p.items,p.ch,S.mk);return{name:p.name,money:p.money,debt:p.debt||0,v,n:p.items.length,won:p.won,over:Math.max(0,p.over),s:p.money+v-(p.debt||0)}}).sort((a,b)=>b.s-a.s);commit()}

/* ================= VAIZDAI ================= */
function money(p){if(p.id===MY)return e(p.money);
 if(me().ch==='zva')return`~${Math.round(p.money*(.8+G.R()*.4)/10)*10} €`;
 return p.money<S.bg*.5?'Mažai':p.money<S.bg*1.5?'Vidutiniškai':'Daug'}
const bagSVG=(i,open)=>{const c=['#e8603c','#2f6fb5','#2e9e5b','#a553bd'][i%4];return`<svg viewBox="0 0 120 130"><path d="M40 28c0-22 40-22 40 0" fill="none" stroke="#2d2a32" stroke-width="6"/><rect x="12" y="26" width="96" height="98" rx="26" fill="${c}" stroke="#2d2a32" stroke-width="4"/><rect x="28" y="${open?40:62}" width="64" height="${open?10:34}" rx="8" fill="#0003" stroke="#2d2a32" stroke-width="3"/><rect x="50" y="70" width="20" height="14" rx="4" fill="#f2b134" stroke="#2d2a32" stroke-width="3"/><path d="M12 56q48 18 96 0" fill="none" stroke="#2d2a32" stroke-width="3"/></svg>`};
const evB=()=>S.evt&&S.evt.after>=S.round-1?`<div class=hint>${ico('coins')} ${S.evt.txt}</div>`:'';
const mkPanel=()=>`<div class=card><b>${ico('coins')} Rinkos kainos</b><small style="display:block;opacity:.8">Kas 3 raundus kainos persiskaičiuoja pagal aukcionuotų daiktų kategorijas: daug pasiūlos – pinga, mažai – brangsta. Kitas pokytis po ${Math.ceil(Math.max(1,S.round)/3)*3} raundo. Kainos keičia galutinę daiktų vertę.</small>
 ${CATS.map(c=>{const m=S.mk[c],g=S.chg[c]||0;return`<div class=cr><span>${ico(CE[c])}</span><div>${c}<small>Pasiūla šiame cikle: ${S.sup[c]||0} d.</small></div><b class=${m>=1?'good':'bad'}>×${m.toFixed(2)}${g>.005?' ▲':g<-.005?' ▼':''}</b></div>`}).join('')}</div>`;
function loanPanel(p){const free=LIM(p)-p.debt;
 return`<div class=card><b>${ico('banknote')} Paskolos</b><small style="display:block;opacity:.8">Mokestis ${Math.round(FEE(p)*100)}% pridedamas prie skolos iškart, palūkanos ${Math.round(RATE(p)*1000)/10}% skolos kiekvieno raundo pabaigoje. Limitas ${e(LIM(p))}. Skola atimama iš galutinio rezultato.</small>
 <div>Skola: <b class=${p.debt?'bad':''}>${e(p.debt)}</b> · likęs limitas ${e(Math.max(0,free))}</div>
 <div>${LOANS.map(x=>`<button class=alt data-loan=${x} ${Math.ceil(x*(1+FEE(p)))>free?'disabled':''}>+${x} €</button>`).join('')}</div>
 <div><button class=alt data-repay=100 ${p.debt<=0||p.money<1?'disabled':''}>Grąžinti 100 €</button><button class=alt data-repayall ${p.debt<=0||p.money<1?'disabled':''}>Grąžinti kiek galiu</button></div></div>`}
function colPanel(p){
 const rows=G.colInfo(p.items,p.ch,S.mk);
 return`<div class=card><b>${ico('package')} Mano kolekcijos</b><small style="display:block;opacity:.8">Tos pačios kategorijos daiktai kartu brangsta: 2 vnt. +15% · 3 vnt. +40% · 4+ vnt. +80%${p.ch==='kol'?' (tau dar ×1.25)':''}</small>
 ${rows.map(x=>`<div class=cr><span>${ico(CE[x.c])}</span><div>${x.c} · ${x.n} vnt. · rinka ×${x.m.toFixed(2)}<div class=bar><i style="width:${Math.min(100,x.n*25)}%;background:${CC[x.c]}"></i></div>
 <small>${x.pct?`Bonusas dabar: +${Math.round(x.pct*100)}% = <b class=good>+${x.bonus} €</b>`:'Bonuso dar nėra'}${x.next?` · dar 1 daiktas → +${Math.round(x.next*100)}%`:' · maksimumas!'}</small></div><b>${x.n?e(x.val):''}</b></div>`).join('')}
 <hr><b>Visa daiktų vertė: ${e(G.worth(p.items,p.ch,S.mk))}</b></div>`}
const opt=(l,cur)=>l.map(([v,t])=>`<option value=${v} ${v==cur?'selected':''}>${t}`).join('');

const rulesCard=()=>`<details class=card open><summary><b>${ico('lightbulb')} Žaidimo taisyklės</b></summary><ul>
 <li><b>Tikslas:</b> žaidimo pabaigoje turėti kuo daugiau <b>pinigų + daiktų vertės</b>.</li>
 <li><b>Kuprinės:</b> kiekviename raunde aukcionuojama viena kuprinė su 2–4 daiktais, kurių nematai. Pirma užuomina nemokama, kitas (40 € ir 80 €) gali nusipirkti aukciono metu.</li>
 <li><b>Angliškas aukcionas:</b> kainą keli mygtukais ar savo suma. Po kiekvieno pasiūlymo yra trumpas atšaldymas. Laimi paskutinis aukščiausias pasiūlymas, kai pasibaigia laikas. Permokėjus kuprinės turinio vertė gali būti mažesnė už kainą (nugalėtojo prakeiksmas).</li>
 <li><b>Uždaras aukcionas</b> (kas 5-as raundas): kiekvienas slaptai pateikia vieną pasiūlymą. Laimi didžiausias, bet moka <b>antrą pagal dydį</b> kainą.</li>
 <li><b>Kolekcijos:</b> tos pačios kategorijos daiktai kartu brangsta: 2 vnt. +15%, 3 vnt. +40%, 4 ir daugiau +80%.</li>
 <li><b>Rinka:</b> kas 3 raundus kainos persiskaičiuoja. Kategorijos, kurių aukcionuota daug, pinga, o retesnės brangsta, be to, vienai kategorijai atsitiktinai pasikeičia paklausa. Tai keičia galutinę daiktų vertę.</li>
 <li><b>Prekyba:</b> po paskutinio raundo 90 s gali keistis daiktais ir pinigais su kitais žaidėjais ir botais.</li>
 <li><b>Paskolos:</b> bet kada aukciono ar prekybos metu gali pasiskolinti 100 / 250 / 500 €. Iškart pridedamas 10% mokestis, o skola kas raundą auga 5%. Bendras limitas – 60% pradinio biudžeto. Skolą gali grąžinti bet kada, o likusi skola atimama iš galutinio rezultato. Botai paskolų neima.</li>
 <li><b>Veikėjai:</b> kiekvienas turi savo pranašumą (žr. kortelę). Kitų žaidėjų tikslių pinigų nematai, tik „mažai / vidutiniškai / daug".</li></ul></details>`;
function lobbyView(){const c=S.cfg;
 app.innerHTML=`<h1>${ico('backpack','lg')} Kuprinių aukcionas</h1><div class=card><div>Kambario kodas</div><div class=big>${S.code}</div><small>Kiti žaidėjai prisijungdami įveda šį kodą.</small>
 <table>${S.players.map(p=>`<tr><td>${chI(p.ch)} ${p.name}${p.id===MY?' (tu)':''}`).join('')}</table></div>
 ${HOST?`<div class=card><div class=row><label>Botai (iš viso iki 8 žaidėjų)<input id=nb type=number min=0 max=7 value=${c.bots}></label>
 <label>Botų sunkumas<select id=df>${opt([[1,'Lengvas'],[2,'Vidutinis'],[3,'Sunkus']],c.diff)}</select></label>
 <label>Raundai<select id=rd>${opt([5,8,12,15,20].map(x=>[x,x]),c.rounds)}</select></label>
 <label>Pradinis biudžetas<input id=bg type=number value=${c.bg} step=100 min=300></label></div><button id=go>Pradėti žaidimą</button></div>`:'<div class=card>Laukiama, kol šeimininkas pradės žaidimą…</div>'}${rulesCard()}`;
 if(HOST){const rd=()=>{S.cfg={bots:Math.max(0,Math.min(7,+$('#nb').value||0)),diff:+$('#df').value,rounds:+$('#rd').value,bg:+$('#bg').value||1000}};
  ['nb','df','rd','bg'].forEach(i=>$('#'+i).onchange=rd);$('#go').onclick=()=>{rd();startGame()}}}

function endView(){
 app.innerHTML=`<h1>${ico('trophy','lg')} Rezultatai</h1><div class=card><table><tr><th>#<th>Žaidėjas<th>Pinigai<th>Skola<th>Daiktai su bonusais<th>Laimėta kuprinių<th>Didžiausia permoka<th>Iš viso</tr>
 ${S.results.map((x,i)=>`<tr><td>${i<3?`<span style="color:${MC[i]}">${ico('medal')}</span>`:i+1}<td>${x.name}<td>${e(x.money)}<td>${x.debt?`<span class=bad>−${e(x.debt)}</span>`:'—'}<td>${e(x.v)} (${x.n} d.)<td>${x.won}<td>${e(x.over)}<td><b>${e(x.s)}</b></tr>`).join('')}</table></div>
 <button onclick=location.reload()>Naujas žaidimas</button>`}

function render(){
 const ph=S.phase;if(ph==='lobby')return lobbyView();if(ph==='end')return endView();
 const p=me();if(!p){app.innerHTML='<div class=card>Žaidimas jau prasidėjo. Palauk kito žaidimo.</div>';return}
 let main='';
 if(ph==='auction'){const lv=S.lv[MY]||1;
  main=`<div class=card><h2>${S.round} raundo kuprinė${S.au.sealed?' · uždaras aukcionas':''}</h2>${evB()}<div class="stage shake">${bagSVG(S.round)}<div>${S.au.sealed?`<div>Slaptas pasiūlymas. Laimi didžiausias, moka antrą pagal dydį kainą.</div><div>Pasiūlė <b id=sc>0</b> iš ${S.players.filter(x=>!x.bot).length} žmonių</div>`:'<div>Dabartinė kaina</div><div class=big id=pr></div><div>Lyderis: <b id=ld></b></div>'}</div></div>
  <div class=bar><i id=bar style="width:100%"></i></div><div>${ico('timer')} Liko <b id=tm></b> s</div>
  <div>${S.htxt.slice(0,lv).map(t=>`<div class=hint>${ico('lightbulb')} ${t}</div>`).join('')}
  ${lv<3?`<button class=alt data-buy ${p.money<hc(p,lv+1)?'disabled':''}>Pirkti užuominą (${hc(p,lv+1)} €)</button>`:''}</div>
  ${S.au.sealed?`<div class=custom><input id=sbi type=number min=1 step=1 inputmode=numeric aria-label="Tavo slaptas pasiūlymas"><button id=sbb>Pateikti pasiūlymą</button></div><p id=sm></p></div>`:`<div>${[5,10,25,50].map(v=>`<button data-bid=${v}>+${v} €</button>`).join('')}</div>
  <div class=custom><input id=cb type=number min=1 step=1 inputmode=numeric aria-label="Kiek pridėti prie kainos"><button id=cbb>Pridėti savo sumą</button></div></div>`}`}
 if(ph==='reveal'){const r=S.rev,t=G.total(r.items),d=t-r.price,w=r.w&&byId(r.w),mine=r.w===MY;
  main=`<div class=card><h2>${S.round} raundo kuprinė atidaryta!</h2><div class=stage>${bagSVG(S.round,1)}<div>${r.items.map((i,k)=>`<span class=chip style="background:${CC[i.c]};animation-delay:${k*.35}s">${ico(i.i)} ${i.n} · ${i.v} €</span>`).join('')}</div></div>
  <p>Daiktų vertė: <b>${t} €</b>. ${w?`${mine?'Tu sumokėjai':w.name+' sumokėjo'} <b>${r.price} €</b> → <span class=${d>=0?'good':'bad'}>${d>=0?'pelnas +':'nuostolis '}${d} €</span>`:'Niekas nesiūlė, kuprinė liko mokykloje.'}</p>
  ${w&&d<0?`<p class=bad>${ico('triangle-alert')} Nugalėtojo prakeiksmas: ${mine?'laimėjai, bet permokėjai':w.name+' laimėjo, bet permokėjo'}.</p>`:''}
  ${r.bids?`<p>Visi pasiūlymai: ${r.bids.map(b=>`${b.n} – ${b.v} €`).join(' · ')}. Laimėtojas moka antrą pagal dydį kainą.</p>`:''}
  <p><b id=cd>${S.cd}</b> s iki ${S.round<S.rounds?'kito raundo':'prekybos'}...</p></div>`}
 if(ph==='trade'){const others=S.players.filter(x=>x.id!==MY);if(!byId(TS.to)||TS.to===MY)TS.to=others[0].id;const to=byId(TS.to);
  const inc=S.offers.filter(o=>o.to===MY&&o.st==='wait'),rdy=S.ready.includes(MY);
  main=`<div class=card><h2>${ico('handshake')} Prekybos turgus</h2>${evB()}<p>Liko <b id=tl>${S.tl}</b> s. Žaidimas baigsis, kai visi žmonės paspaus „Baigti“ arba pasibaigs laikas (${S.ready.length}/${S.players.filter(x=>!x.bot).length} pasiruošę).</p>
  ${inc.map(o=>`<div class=hint>${byId(o.from).name} siūlo tau ${o.give?iname(o.give):'nieko'}, mainais nori ${o.get?iname(o.get):'nieko'}${o.m>0?`, be to moka tau ${o.m} €`:o.m<0?`, be to nori ${-o.m} €`:''}.
  <button data-ok=${o.id}>Priimti</button><button class=alt data-no=${o.id}>Atmesti</button></div>`).join('')}
  <label>Su kuo<select id=tb>${opt(others.map(x=>[x.id,x.name]),TS.to)}</select></label>
  <label>Mano daiktas<select id=gv><option value="">— nieko —${p.items.map(x=>`<option value=${x.u} ${x.u==TS.give?'selected':''}>${x.n} (${x.c})`).join('')}</select></label>
  <label>Jo daiktas<select id=gt><option value="">— nieko —${to.items.map(x=>`<option value=${x.u} ${x.u==TS.get?'selected':''}>${x.n} (${x.c})`).join('')}</select></label>
  <label>Pinigai (+ aš moku, − jis moka man)<input id=mn type=number value=${TS.m||0}></label>
  <div class=hint id=th>Pasirink bent vieną daiktą (savo arba jo) – vien pinigų pasiūlyti negalima.</div>
  <button id=of disabled>Siūlyti</button><button id=ed class=alt ${rdy?'disabled':''}>${rdy?'Laukiama kitų…':'Baigti prekybą'}</button></div>`}
 app.innerHTML=`<div class="card top"><span class=pill>${ph==='trade'?'Prekyba':`Raundas ${S.round}/${S.rounds}`}</span><span>${chI(p.ch)} ${p.name}</span><span>${ico('coins')} ${e(p.money)}</span>${p.debt?`<span class=bad>${ico('banknote')} skola ${e(p.debt)}</span>`:''}</div>
 <div class=row><div class=col>${main}<div class="card log" id=log></div></div><div class=side><div class=card><b>Žaidėjai</b><table>${S.players.map(x=>`<tr><td>${chI(x.ch)} ${x.name}${x.bot?`<br><small>${x.pers}</small>`:''}<td>${x.items.length} d.<td>${money(x)}${x.debt?`<br><small class=bad>skola ${e(x.debt)}</small>`:''}</tr>`).join('')}</table></div>${loanPanel(p)}${mkPanel()}${colPanel(p)}</div></div>`;
 logR();bind();upd()}
const logR=()=>{const l=$('#log');if(l)l.innerHTML=S.log.slice(0,25).map(t=>`<div>${t}</div>`).join('')};

function bind(){
 const on=(s,f)=>{const x=$(s);if(x)x.onclick=f},bidAct=add=>{if(Date.now()<lockUntil)return;lockUntil=Date.now()+700;act({t:'BID',add,expect:S.au.price});upd()};
 on('[data-buy]',()=>act({t:'HINT'}));
 document.querySelectorAll('[data-loan]').forEach(b=>b.onclick=()=>act({t:'LOAN',amt:+b.dataset.loan}));
 document.querySelectorAll('[data-repay]').forEach(b=>b.onclick=()=>act({t:'REPAY',amt:+b.dataset.repay}));
 on('[data-repayall]',()=>act({t:'REPAY',all:true}));
 document.querySelectorAll('[data-bid]').forEach(b=>b.onclick=()=>bidAct(+b.dataset.bid));
 const cb=$('#cb'),custom=()=>{const v=Math.floor(+cb.value);if(v>0){bidAct(v);cb.value=''}};
 on('#cbb',custom);if(cb)cb.onkeydown=ev=>{if(ev.key==='Enter')custom()};
 const sbi=$('#sbi'),sb=()=>{const v=Math.floor(+sbi.value);if(v>0&&v<=me().money)act({t:'SBID',amount:v})};on('#sbb',sb);if(sbi)sbi.onkeydown=ev=>{if(ev.key==='Enter')sb()};
 document.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>act({t:'RESP',oid:+b.dataset.ok,ok:true}));
 document.querySelectorAll('[data-no]').forEach(b=>b.onclick=()=>act({t:'RESP',oid:+b.dataset.no,ok:false}));
 const tb=$('#tb');if(tb)tb.onchange=()=>{TS={to:tb.value};render()};
 const gv=$('#gv'),gt=$('#gt'),mn=$('#mn');
 if(gv){const sync=()=>{TS.give=gv.value;TS.get=gt.value;TS.m=mn.value;const ok=!!(gv.value||gt.value);$('#of').disabled=!ok;$('#th').style.display=ok?'none':''};gv.onchange=gt.onchange=mn.onchange=sync;sync()}
 on('#of',()=>{act({t:'OFFER',to:TS.to,give:+TS.give||null,get:+TS.get||null,m:+TS.m||0});TS={to:TS.to}});
 on('#ed',()=>act({t:'READY'}))}

function upd(){ // lengvi atnaujinimai be perpiešimo: laikmatis, kaina, mygtukų užrakinimas
 if(!S)return;const g=id=>document.getElementById(id),wn=g('warn');
 if(wn)wn.style.display=!HOST&&['auction','reveal','trade'].includes(S.phase)&&Date.now()-LAST>5000?'block':'none';
 if(S.phase==='auction'&&S.au&&g('tm')){const p=me(),left=Math.max(0,S.au.end-Date.now());
  g('tm').textContent=Math.ceil(left/1000);g('bar').style.width=Math.min(100,left/(S.au.sealed?200:80))+'%';
  if(S.au.sealed){const done=S.au.subm.includes(MY);g('sc').textContent=S.au.subm.length;g('sbi').disabled=g('sbb').disabled=done;
   g('sbi').placeholder=`1–${Math.floor(p.money)} €`;g('sm').textContent=done?'✔ Tavo pasiūlymas pateiktas. Laukiama kitų…':''}
  else if(g('pr')){const lk=Date.now()<lockUntil;
   g('pr').textContent=e(S.au.price);g('ld').textContent=S.au.leader?byId(S.au.leader).name:'—';
   document.querySelectorAll('[data-bid]').forEach(b=>b.disabled=lk||S.au.price+ +b.dataset.bid>p.money);
   const cbb=g('cbb'),cb=g('cb');if(cbb){cbb.disabled=lk||S.au.price+1>p.money;cb.placeholder=`nuo 1 € iki ${Math.max(0,Math.floor(p.money-S.au.price))} €`}}}
 if(g('cd'))g('cd').textContent=S.cd;if(g('tl'))g('tl').textContent=S.tl}
menu();