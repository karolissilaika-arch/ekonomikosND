import {ITEMS,CATS} from './data.js';
import {ico} from './icons.js';
// Atsitiktinumas su sėkla (mulberry32) – paruošta multiplayer sinchronizacijai
let seed=Date.now();
export const setSeed=s=>seed=s;
export const R=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const pick=a=>a[Math.floor(R()*a.length)];
export const total=a=>a.reduce((s,i)=>s+i.v,0);
let uid=0; // unikalus daikto numeris (prekybai tarp žaidėjų)
export function makeBags(n){return Array.from({length:n},()=>({items:Array.from({length:2+Math.floor(R()*3)},()=>({...pick(ITEMS),u:++uid}))}))}
// Kolekcijų bonusas: 2 daiktai +15%, 3 +40%, 4+ +80% (Kolekcionierius x1.25)
export const MULT=n=>n>=4?.8:n==3?.4:n==2?.15:0;
export const colInfo=(items,ch)=>CATS.map(c=>{const l=items.filter(i=>i.c===c),n=l.length,k=ch==='kol'?1.25:1;
 return{c,n,pct:MULT(n)*k,bonus:Math.round(total(l)*MULT(n)*k),next:n>=4?null:MULT(n+1)*k}});
export const worth=(items,ch)=>Math.round(colInfo(items,ch).reduce((t,x)=>t+total(items.filter(i=>i.c===x.c))+x.bonus,0));
export function hint(b,lv){
 if(lv==1){const m={};b.items.forEach(i=>m[i.c]=(m[i.c]||0)+1);const top=Object.entries(m).sort((x,y)=>y[1]-x[1])[0][0];return`Atrodo, daugiausia daiktų iš kategorijos „${top}“. Iš viso daiktų: ${b.items.length}.`}
 if(b.h2==null){const t=total(b.items);b.h2=[Math.round(t*(.8+R()*.1)),Math.round(t*(1.1+R()*.15))]}
 if(lv==2)return`Bendra vertė tarp ${b.h2[0]} ir ${b.h2[1]} €.`;
 const best=[...b.items].sort((x,y)=>y.v-x.v)[0];return`Brangiausias daiktas: ${ico(best.i)} ${best.n} (${best.r}).`}
export const HCOST=[0,0,40,80];
// Botų vertinimas: įvertis su triukšmu pagal sunkumą, riba pagal asmenybę
export const botEst=(b,d)=>total(b.items)*(1+(R()*2-1)*[0,.35,.2,.08][d]);
export const botCap=(p,est)=>est*p.pf*(R()*.2+.9);
// Prekyba: botas priima, jei jo nauda viršija slenkstį
export function botAccepts(bot,give,get,money,d){// give: daiktas, kurį botas gauna; get: jo atiduodamas; money: kiek bot gauna
 const before=worth(bot.items,bot.ch),it=bot.items.filter(x=>x!==get);if(give)it.push(give);
 return worth(it,bot.ch)-before+money>[0,-10,10,30][d]&&bot.money+money>=0}
