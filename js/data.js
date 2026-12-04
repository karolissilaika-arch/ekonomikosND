// Daiktai: 6 kategorijos x 7 daiktai = 42. Retumas ir vertė priklauso nuo indekso. Formatas: Pavadinimas|ikonos_raktas.
const RAW={Knygos:'Romanas|book-cover,Vadovėlis|open-book,Žodynas|rule-book,Komiksas|black-book,Dienoraštis|notebook,Atlasas|world,Senovinė enciklopedija|scroll-unfurled',
Sportas:'Kamuolys|soccer-ball,Raketė|tennis-racket,Bėgimo bateliai|running-shoe,Riedlentė|skateboard,Badmintonas|shuttlecock,Auksinis medalis|sport-medal,Čempionų taurė|trophy-cup',
Technologijos:'Laidas|jack-plug,Ausinės|headphones,Pelė|mouse-fill,Telefonas|smartphone,Konsolė|gamepad,Nešiojamas|laptop,Robotas|robot-antennas',
Maistas:'Obuolys|shiny-apple,Sumuštinis|sandwich,Šokoladas|chocolate-bar,Sūris|cheese-wedge,Sušiai|sushis,Šampanas|wine-bottle,Triufelis|mushroom',
Menas:'Pieštukas|pencil,Dažai|palette,Paveikslas|easel,Statulėlė|philosopher-bust,Fotoaparatas|photo-camera,Vaza|column-vase,Brangakmenis|gems',
Muzika:'Natos|musical-notes,Būgnelis|drum,Sintezatorius|musical-keyboard,Gitara|guitar,Smuikas|violin,Mikrofonas|microphone,Auksinis diskas|compact-disc'};
const VAL=[10,18,30,50,90,180,350],RAR=['Įprastas','Įprastas','Įprastas','Retas','Retas','Epinis','Legendinis'];
export const CATS=Object.keys(RAW);
export const ITEMS=CATS.flatMap(c=>RAW[c].split(',').map((s,i)=>{const[n,ic]=s.split('|');return{c,i:ic,n,v:VAL[i],r:RAR[i]}}));
// Veikėjai (balansas: kiekvienas turi vieną aiškų pranašumą)
export const CHARS=[
{id:'det',name:'Detektyvas',ic:'search',desc:'Pirmos dvi užuominos kiekvienai kuprinei nemokamos.'},
{id:'ver',name:'Verslininkas',ic:'briefcase',desc:'+10% pinigų, kai parduodi daiktą prekyboje.'},
{id:'kol',name:'Kolekcionierius',ic:'shopping-basket',desc:'Kolekcijų bonusai +25% didesni.'},
{id:'ban',name:'Bankininkas',ic:'landmark',desc:'5% palūkanų nuo pinigų kiekvieno raundo pabaigoje.'},
{id:'zva',name:'Žvalgas',ic:'telescope',desc:'Mato apytikslius kitų žaidėjų pinigus (±20%).'},
{id:'eks',name:'Ekspertas',ic:'graduation-cap',desc:'Užuominos 50% pigesnės.'},
{id:'riz',name:'Rizikuotojas',ic:'dices',desc:'Paskolos pigesnės perpus (mokestis ir palūkanos), o limitas +50%.'}];
export const PERS=[['Atsargus',.7],['Agresyvus',1],['Kolekcionierius',.85],['Oportunistas',.8]];
