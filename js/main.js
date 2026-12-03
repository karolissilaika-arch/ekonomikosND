import {CHARS,PERS,CATS} from './data.js';
import * as G from './game.js';
import {LocalAdapter} from './network.js';
import {ico} from './icons.js';
export const net=new LocalAdapter(); // vėliau: new SupabaseAdapter()
const $=s=>document.querySelector(s),app=$('#app'),e=x=>Math.round(x)+' €';
const CE={Knygos:'book-open',Sportas:'volleyball',Technologijos:'cpu',Maistas:'utensils',Menas:'palette',Muzika:'music'},CC={Knygos:'#d9644a',Sportas:'#2e9e5b',Technologijos:'#3c7fcf',Maistas:'#d9971a',Menas:'#a553bd',Muzika:'#d94f84'};
const MC=['#d4a017','#8f979e','#b8733a'];
const NAMES=['Jonas','Ona','Petras','Rūta','Tomas','Gabija','Lukas'];
let S,timer;
const me=()=>S.players[0],log=t=>{S.log.unshift(t)};
const chI=id=>ico(CHARS.find(c=>c.id===id).ic),who=(p,bot,you)=>p.bot?bot:you;

function lobby(){
 app.innerHTML=`<h1>${ico('backpack','lg')} Kuprinių aukcionas</h1><div class=card>
 <label>Vardas <input id=nm value="Aš"></label>
 <div class=chars>${CHARS.map((c,i)=>`<label class=char><input type=radio name=ch value=${c.id} ${i?'':'checked'}><b>${ico(c.ic)} ${c.name}</b><small>${c.desc}</small></label>`).join('')}</div>
 <div class=row><label>Botų skaičius (1–7)<input id=nb type=number min=1 max=7 value=3></label>
 <label>Botų sunkumas<select id=df><option value=1>Lengvas<option value=2 selected>Vidutinis<option value=3>Sunkus</select></label>
 <label>Raundai<select id=rd><option>5<option>8<option>12<option selected>15<option>20</select></label>
 <label>Pradinis biudžetas<input id=bg type=number value=1000 step=100 min=300></label></div>
 <button id=go>Pradėti žaidimą</button></div>`;
 $('#go').onclick=()=>{
  const nb=Math.min(7,Math.max(1,+$('#nb').value||1)),bg=+$('#bg').value||1000,ch=document.querySelector('[name=ch]:checked').value;
  const rest=CHARS.filter(c=>c.id!==ch).sort(()=>G.R()-.5);
  S={round:0,rounds:+$('#rd').value,diff:+$('#df').value,log:[],ai:0,bg,
   players:[{name:$('#nm').value||'Aš',ch,bot:false,money:bg,items:[]},
   ...Array.from({length:nb},(_,i)=>{const p=G.pick(PERS);return{name:'Botas '+NAMES[i],ch:rest[i%rest.length].id,bot:true,pers:p[0],pf:p[1],money:bg,items:[]}})]};
  nextRound()}}

function money(p){if(!p.bot)return e(p.money);
 if(me().ch==='zva')return`~${Math.round(p.money*(.8+G.R()*.4)/10)*10} €`;
 return p.money<S.bg*.5?'Mažai':p.money<S.bg*1.5?'Vidutiniškai':'Daug'}
const bagSVG=(i,open)=>{const c=['#e8603c','#2f6fb5','#2e9e5b','#a553bd'][i%4];return`<svg viewBox="0 0 120 130"><path d="M40 28c0-22 40-22 40 0" fill="none" stroke="#2d2a32" stroke-width="6"/><rect x="12" y="26" width="96" height="98" rx="26" fill="${c}" stroke="#2d2a32" stroke-width="4"/><rect x="28" y="${open?40:62}" width="64" height="${open?10:34}" rx="8" fill="#0003" stroke="#2d2a32" stroke-width="3"/><rect x="50" y="${open?70:70}" width="20" height="14" rx="4" fill="#f2b134" stroke="#2d2a32" stroke-width="3"/><path d="M12 56q48 18 96 0" fill="none" stroke="#2d2a32" stroke-width="3"/></svg>`};

function nextRound(){
 S.round++;if(S.round>S.rounds){S.phase='trade';S.tb=0;log(`${ico('handshake')} Aukcionai baigti. Dabar galima prekiauti.`);return render()}
 S.bags=G.makeBags(1);if(me().ch==='det')S.bags.forEach(b=>b.lvl=2);
 S.ai=0;startAuction()}

function colPanel(p){
 const rows=G.colInfo(p.items,p.ch);
 return`<div class=card><b>${ico('package')} Mano kolekcijos</b><small style="display:block;opacity:.8">Tos pačios kategorijos daiktai kartu brangsta: 2 vnt. +15% · 3 vnt. +40% · 4+ vnt. +80%${p.ch==='kol'?' (tau dar ×1.25)':''}</small>
 ${rows.map(x=>`<div class=cr><span>${ico(CE[x.c])}</span><div>${x.c} · ${x.n} vnt.<div class=bar><i style="width:${Math.min(100,x.n*25)}%;background:${CC[x.c]}"></i></div>
 <small>${x.pct?`Bonusas dabar: +${Math.round(x.pct*100)}% = <b class=good>+${x.bonus} €</b>`:'Bonuso dar nėra'}${x.next?` · dar 1 daiktas → +${Math.round(x.next*100)}%`:' · maksimumas!'}</small></div><b>${x.n?e(G.total(p.items.filter(i=>i.c===x.c))+x.bonus):''}</b></div>`).join('')}
 <hr><b>Visa daiktų vertė: ${e(G.worth(p.items,p.ch))}</b></div>`}

function render(){
 const p=me(),ph=S.phase;let main='';
 if(ph==='auction'){const b=S.bags[S.ai];
  main=`<div class=card><h2>Raundo kuprinė</h2><div class="stage shake">${bagSVG(S.ai)}<div><div>Dabartinė kaina</div><div class=big id=pr></div><div>Lyderis: <b id=ld></b></div></div></div>
  <div class=bar><i id=bar style="width:100%"></i></div><div>${ico('timer')} Liko <b id=tm></b> s</div>
  <div>${Array.from({length:b.lvl},(_,l)=>`<div class=hint>${ico('lightbulb')} ${G.hint(b,l+1)}</div>`).join('')}
  ${b.lvl<3?`<button class=alt data-buy ${p.money<G.HCOST[b.lvl+1]?'disabled':''}>Pirkti užuominą (${G.HCOST[b.lvl+1]} €)</button>`:''}</div>
  <div>${[5,10,25,50].map(v=>`<button data-bid=${v}>+${v} €</button>`).join('')}</div>
  <div class=custom><input id=cb type=number min=1 step=1 inputmode=numeric aria-label="Kiek pridėti prie kainos"><button id=cbb>Pridėti savo sumą</button></div></div>`}
 if(ph==='reveal'){const r=S.rev,t=G.total(r.bag.items),d=t-r.price;
  main=`<div class=card><h2>Kuprinė atidaryta!</h2><div class=stage>${bagSVG(S.ai,1)}<div>${r.bag.items.map((i,k)=>`<span class=chip style="background:${CC[i.c]};animation-delay:${k*.35}s">${ico(i.i)} ${i.n} · ${i.v} €</span>`).join('')}</div></div>
  <p>Daiktų vertė: <b>${t} €</b>. ${r.w?`${who(r.w,r.w.name+' sumokėjo','Tu sumokėjai')} <b>${r.price} €</b> → <span class=${d>=0?'good':'bad'}>${d>=0?'pelnas +':'nuostolis '}${d} €</span>`:'Niekas nesiūlė, kuprinė liko mokykloje.'}</p>
  ${r.w&&d<0?`<p class=bad>${ico('triangle-alert')} Nugalėtojo prakeiksmas: ${who(r.w,'laimėjo, bet permokėjo','laimėjai, bet permokėjai')}.</p>`:''}
  <p><b id=cd>${S.cd}</b> s iki ${S.round<S.rounds?'kito raundo':'prekybos'}...</p><button id=nx>${S.round<S.rounds?'Kitas raundas →':'Prie prekybos →'}</button></div>`}
 if(ph==='trade'){const bots=S.players.slice(1),tb=bots[S.tb||0];
  main=`<div class=card><h2>${ico('handshake')} Prekybos turgus</h2><p>Paskutinė galimybė pasipildyti kolekcijas prieš skaičiuojant rezultatą. Gali pasiūlyti kelis sandorius.</p>
  <label>Su kuo<select id=tb>${bots.map((b,i)=>`<option value=${i} ${i==(S.tb||0)?'selected':''}>${b.name}</option>`).join('')}</select></label>
  <label>Mano daiktas<select id=gv><option value=-1>— nieko —${p.items.map((x,i)=>`<option value=${i}>${x.n} (${x.c})`).join('')}</select></label>
  <label>Jo daiktas<select id=gt><option value=-1>— nieko —${tb.items.map((x,i)=>`<option value=${i}>${x.n} (${x.c})`).join('')}</select></label>
  <label>Pinigai (+ aš moku, − jis moka man)<input id=mn type=number value=0></label><div class=hint id=th>Pasirink bent vieną daiktą (savo arba jo) – vien pinigų pasiūlyti negalima.</div><button id=of disabled>Siūlyti</button><button id=ed class=alt>Baigti žaidimą</button></div>`}
 const stat=ph==='auction'||ph==='reveal'?`Raundas ${S.round}/${S.rounds}`:'Prekyba';
 app.innerHTML=`<div class="card top"><span class=pill>${stat}</span><span>${chI(p.ch)} ${p.name}</span><span>${ico('coins')} ${e(p.money)}</span></div>
 <div class=row><div class=col>${main}<div class="card log" id=log></div></div><div class=side><div class=card><b>Žaidėjai</b><table>${S.players.map(x=>`<tr><td>${chI(x.ch)} ${x.name}${x.bot?`<br><small>${x.pers}</small>`:''}<td>${x.items.length} d.<td>${money(x)}</tr>`).join('')}</table></div>${colPanel(p)}</div></div>`;
 logR();bind();upd()}
const logR=()=>{const l=$('#log');if(l)l.innerHTML=S.log.slice(0,25).map(t=>`<div>${t}</div>`).join('')};

function bind(){
 const on=(s,f)=>{const x=$(s);if(x)x.onclick=f};
 on('[data-buy]',()=>{const g=S.bags[S.ai];p0().money-=G.HCOST[g.lvl+1];g.lvl++;render()});
 on('#nx',go);on('#cbb',custom);const cb=$('#cb');if(cb)cb.onkeydown=ev=>{if(ev.key==='Enter')custom()};
 document.querySelectorAll('[data-bid]').forEach(b=>b.onclick=()=>bid(me(),S.au.price+ +b.dataset.bid));
 const tb=$('#tb');if(tb)tb.onchange=()=>{S.tb=+tb.value;render()};
 on('#of',offer);on('#ed',end);
 const gv=$('#gv'),gt=$('#gt');if(gv&&gt){const sync=()=>{const ok=+gv.value>=0||+gt.value>=0;$('#of').disabled=!ok;$('#th').style.display=ok?'none':''};gv.onchange=gt.onchange=sync;sync()}}
const p0=me;

function startAuction(){
 const b=S.bags[S.ai];
 S.au={price:5,leader:null,end:Date.now()+12000,lock:0};
 S.est=S.players.map(p=>p.bot?G.botEst(b,S.diff):0);S.phase='auction';render();
 clearInterval(timer);timer=setInterval(tick,1000)}
function bid(p,amt){if(!p.bot&&Date.now()<S.au.lock)return;if(amt>p.money){log('Nepakanka pinigų!');return logR()}
 S.au.price=amt;S.au.leader=p;S.au.lock=Date.now()+700;S.au.end=Date.now()+8000;log(`${who(p,p.name+' pakėlė','Tu pakėlei')} kainą iki ${e(amt)}`);logR();upd()}
function custom(){const i=$('#cb'),v=Math.floor(+i.value);
 if(!(v>0)){log('Įvesk, kiek € pridėti prie dabartinės kainos (bent 1 €).');return logR()}
 if(Date.now()<S.au.lock)return;bid(me(),S.au.price+v);if(S.au.leader===me())i.value=''}
function upd(){if(S.phase!=='auction'||!$('#pr'))return;
 const cbb=$('#cbb'),cb=$('#cb');if(cbb){cbb.disabled=Date.now()<S.au.lock||S.au.price+1>me().money;cb.placeholder=`pridėti nuo 1 € iki ${Math.max(0,Math.floor(me().money-S.au.price))} €`}const left=Math.max(0,S.au.end-Date.now());
 $('#pr').textContent=e(S.au.price);$('#ld').textContent=S.au.leader?S.au.leader.name:'—';
 $('#tm').textContent=Math.ceil(left/1000);const lk=Date.now()<S.au.lock;document.querySelectorAll('[data-bid]').forEach(b=>b.disabled=lk||b.dataset.bid>0&&S.au.price+ +b.dataset.bid>me().money);$('#bar').style.width=Math.min(100,left/80)+'%'}
function tick(){
 if(Date.now()>=S.au.end)return resolve();
 S.players.forEach((p,i)=>{if(!p.bot||S.au.leader===p||G.R()>.25)return;
  const nx=S.au.price+G.pick([5,10,15,25]);if(nx<=Math.min(p.money,G.botCap(p,S.est[i])))bid(p,nx)});
 upd()}
function resolve(){clearInterval(timer);const a=S.au,b=S.bags[S.ai],t=G.total(b.items);
 if(a.leader){const w=a.leader;w.money-=a.price;w.items.push(...b.items);w.won=(w.won||0)+1;w.over=Math.max(w.over||0,a.price-t);log(`${who(w,w.name+' laimėjo','Tu laimėjai')} kuprinę už ${e(a.price)}`)}
 S.rev={bag:b,w:a.leader,price:a.price};S.phase='reveal';S.cd=7;render();
 timer=setInterval(()=>{S.cd--;const c=$('#cd');if(c)c.textContent=S.cd;if(S.cd<=0)go()},1000)}
function go(){clearInterval(timer);roundEnd()}

function offer(){
 const p=me(),b=S.players[1+(S.tb||0)],gi=+$('#gv').value,ti=+$('#gt').value,m=+$('#mn').value||0;
 const give=gi>=0?p.items[gi]:null,get=ti>=0?b.items[ti]:null;
 if(!give&&!get){log('Pasirink bent vieną daiktą – vien pinigų pasiūlyti negalima.');return render()}if(m>p.money){log('Nepakanka pinigų!');return render()}
 if(m<0&&-m>b.money){log('Botas tiek neturi.');return render()}
 if(G.botAccepts(b,give,get,m,S.diff)){
  if(give){p.items.splice(gi,1);b.items.push(give)}if(get){b.items.splice(ti,1);p.items.push(get)}
  p.money+=m<0&&p.ch==='ver'?-m*1.1:-m;b.money+=m;log(`<span class=good>${ico('circle-check')} ${b.name} priėmė sandorį</span>`)}
 else log(`<span class=bad>${ico('circle-x')} ${b.name} atmetė pasiūlymą</span>`);render()}

function roundEnd(){
 S.players.forEach(p=>{if(p.ch==='ban'){const i=Math.round(p.money*.05);p.money+=i;if(!p.bot)log(`${ico('landmark')} Palūkanos: +${i} €`)}});
 nextRound()}

function end(){
 const r=S.players.map(p=>({p,v:G.worth(p.items,p.ch),s:p.money+G.worth(p.items,p.ch)})).sort((a,b)=>b.s-a.s);
 app.innerHTML=`<h1>${ico('trophy','lg')} Rezultatai</h1><div class=card><table><tr><th>#<th>Žaidėjas<th>Pinigai<th>Daiktai su bonusais<th>Laimėta kuprinių<th>Didžiausia permoka<th>Iš viso</tr>
 ${r.map((x,i)=>`<tr><td>${i<3?`<span style="color:${MC[i]}">${ico('medal')}</span>`:i+1}<td>${x.p.name}<td>${e(x.p.money)}<td>${e(x.v)} (${x.p.items.length} d.)<td>${x.p.won||0}<td>${e(Math.max(0,x.p.over||0))}<td><b>${e(x.s)}</b></tr>`).join('')}</table></div>
 <button id=ag>Žaisti dar kartą</button>`;$('#ag').onclick=lobby}
lobby();
