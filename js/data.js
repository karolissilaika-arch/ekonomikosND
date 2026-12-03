// Daiktai: 6 kategorijos x 7 daiktai = 42. Retumas ir vertė priklauso nuo indekso.
const RAW={Knygos:'📕Romanas,📘Vadovėlis,📗Žodynas,📙Komiksas,📓Dienoraštis,📔Atlasas,📚Senovinė enciklopedija',
Sportas:'⚽Kamuolys,🏓Raketė,🥾Bėgimo bateliai,🛹Riedlentė,🏸Badmintonas,🥇Auksinis medalis,🏆Čempionų taurė',
Technologijos:'🔌Laidas,🎧Ausinės,🖱️Pelė,📱Telefonas,🎮Konsolė,💻Nešiojamas,🤖Robotas',
Maistas:'🍎Obuolys,🥪Sumuštinis,🍫Šokoladas,🧀Sūris,🍣Sušiai,🍾Šampanas,🍄Triufelis',
Menas:'✏️Pieštukas,🎨Dažai,🖼️Paveikslas,🗿Statulėlė,📷Fotoaparatas,🏺Vaza,💎Brangakmenis',
Muzika:'🎵Natos,🥁Būgnelis,🎹Sintezatorius,🎸Gitara,🎻Smuikas,🎤Mikrofonas,📀Auksinis diskas'};
const VAL=[10,18,30,50,90,180,350],RAR=['Įprastas','Įprastas','Įprastas','Retas','Retas','Epinis','Legendinis'];
export const CATS=Object.keys(RAW);
export const ITEMS=CATS.flatMap(c=>RAW[c].split(',').map((s,i)=>{const e=s.match(/^\p{Extended_Pictographic}\uFE0F?/u)[0];return{c,e,n:s.slice(e.length),v:VAL[i],r:RAR[i]}}));
// Veikėjai (balansas: kiekvienas turi vieną aiškų pranašumą)
export const CHARS=[
{id:'det',name:'Detektyvas',emoji:'🕵️',desc:'Pirmos dvi užuominos kiekvienai kuprinei nemokamos.'},
{id:'ver',name:'Verslininkas',emoji:'💼',desc:'+10% pinigų, kai parduodi daiktą prekyboje.'},
{id:'kol',name:'Kolekcionierius',emoji:'🧺',desc:'Kolekcijų bonusai +25% didesni.'},
{id:'ban',name:'Bankininkas',emoji:'🏦',desc:'5% palūkanų nuo pinigų kiekvieno raundo pabaigoje.'},
{id:'zva',name:'Žvalgas',emoji:'🔭',desc:'Mato apytikslius kitų žaidėjų pinigus (±20%).'}];
export const PERS=[['Atsargus',.7],['Agresyvus',1],['Kolekcionierius',.85],['Oportunistas',.8]];
