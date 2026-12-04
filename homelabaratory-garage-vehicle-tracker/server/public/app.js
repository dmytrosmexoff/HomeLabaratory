startI18n();
const KEY='vehicle-tracker-v2';
const TYPES=[['moto','Мотоцикл'],['car','Автомобиль'],['moped','Мопед / скутер'],['boat','Моторная лодка'],['sail','Парусная яхта'],['jet','Гидроцикл'],['other','Другое']];
const WATER=new Set(['boat','sail','jet']);
const UN=v=>WATER.has(v.type)?'ч':v.unit==='mi'?'миль':'км';
const defUnit=()=>{let u=null;try{u=localStorage.getItem('gt_unit')}catch(e){}return u||(/^en-(us|gb)/i.test(navigator.language||'')?'mi':'km')};
// Шаблоны: "название|интервал км|интервал мес."
const TPL={
moto:{"Двигатель и смазка":"Моторное масло|5000|12;Масляный фильтр|5000|12;Прокладка сливной пробки|5000|12;Воздушный фильтр|10000|24;Свечи зажигания|10000|24;Проверка клапанных зазоров|12000|0;Прокладки клапанных крышек|0|0",
"Топливная система (инжектор)":"Топливный фильтр / сетка бензонасоса|15000|48;Топливные шланги|0|48;Чистка дроссельных заслонок и синхронизация|12000|0;Форсунки: проверка и чистка|0|0",
"Охлаждение":"Антифриз|0|24;Патрубки радиатора|0|48;Крышка радиатора|0|0;Термостат|0|0",
"Тормоза":"Передние колодки|0|0;Задние колодки / накладки|0|0;Тормозная жидкость DOT 4|0|24;Тормозные шланги|0|48;Передний тормозной диск|0|0;Задний тормозной диск|0|0;Ремкомплекты суппортов и цилиндров|0|0;Пыльники и пальцы суппорта|0|0;Болты-банджо и медные шайбы|0|0",
"Трансмиссия (кардан)":"Масло главной передачи / редуктора|12000|24;Смазка карданных шарниров|12000|0;Сальники заднего редуктора|0|0",
"Сцепление и тросики":"Трос сцепления|0|0;Трос газа|0|0;Диски и пружины сцепления|0|0;Смазка тросов|5000|12",
"Подвеска":"Масло в вилке|25000|24;Сальники и пыльники вилки|0|0;Втулки вилки|0|0;Задние амортизаторы|0|0;Подшипники маятника|0|0;Подшипники рулевой колонки|0|24",
"Колёса и шины":"Передняя шина|0|0;Задняя шина|0|0;Камеры / вентили|0|0;Подшипники колёс|0|0;Сальники колёс|0|0;Проверка натяжения спиц|5000|6",
"Электрика":"Аккумулятор|0|48;Предохранители|0|0;Лампы (фара / стоп / поворотники)|0|0;Реле поворотов|0|0;Щётки стартера|0|0;Регулятор напряжения|0|0;Провода и колпачки свечей|0|0;Диагностика ЭБУ (коды ошибок)|0|12",
"Выпуск и впуск":"Прокладки выпускных фланцев|0|0;Уплотнения глушителя|0|0;Патрубки впускных коллекторов|0|0",
"Прочее":"Грипсы|0|0;Рычаги и подножки|0|0;Смазка и фиксатор резьбы|0|0"},
car:{"Двигатель и смазка":"Моторное масло|10000|12;Масляный фильтр|10000|12;Воздушный фильтр|20000|24;Салонный фильтр|15000|12;Свечи зажигания|30000|48;Ремень или цепь ГРМ|90000|60;Ремень навесного оборудования|60000|48",
"Топливная система":"Топливный фильтр|40000|48",
"Охлаждение":"Антифриз|0|48;Патрубки радиатора|0|0;Термостат|0|0;Крышка радиатора|0|0",
"Тормоза":"Передние колодки|0|0;Задние колодки|0|0;Передние диски|0|0;Задние диски|0|0;Тормозная жидкость|0|24;Тормозные шланги|0|0",
"Трансмиссия":"Масло КПП / АКПП|60000|48;Пыльники ШРУС|0|0;Сцепление|0|0",
"Подвеска и рулевое":"Амортизаторы|0|0;Сайлентблоки рычагов|0|0;Шаровые опоры|0|0;Рулевые наконечники и тяги|0|0;Стойки стабилизатора|0|0;Ступичные подшипники|0|0",
"Колёса и шины":"Летние шины|0|0;Зимние шины|0|0;Сезонная смена шин|0|6;Балансировка и развал-схождение|0|12",
"Электрика и кузов":"Аккумулятор|0|48;Лампы|0|0;Щётки стеклоочистителя|0|12;Предохранители|0|0;Жидкость омывателя|0|0"},
moped:{"Двигатель и смазка":"Моторное масло|2000|6;Масляный фильтр / сетка|4000|12;Воздушный фильтр|4000|12;Свеча зажигания|6000|12;Проверка клапанных зазоров|10000|0",
"Привод (вариатор)":"Ремень вариатора|10000|0;Ролики вариатора|10000|0;Масло в редукторе|6000|12;Сцепление и колокол|0|0",
"Тормоза":"Передние колодки|0|0;Задние колодки|0|0;Тормозная жидкость|0|24;Тормозные шланги|0|48",
"Тросики":"Трос газа|0|0;Трос тормоза|0|0;Трос спидометра|0|0",
"Подвеска":"Масло в вилке|0|24;Сальники вилки|0|0;Задний амортизатор|0|0",
"Колёса и шины":"Передняя шина|0|0;Задняя шина|0|0;Камеры|0|0;Подшипники колёс|0|0",
"Электрика":"Аккумулятор|0|36;Лампы|0|0;Предохранители|0|0"},
other:{}};
Object.assign(TPL,{"boat": {"Двигатель и смазка": "Моторное масло|100|12;Масляный фильтр|100|12;Свечи зажигания|100|12;Воздушный фильтр|200|24;Приводной ремень|300|36", "Топливная система": "Топливный фильтр / сепаратор|100|12;Топливные шланги и груша|0|60;Топливный бак: осмотр|0|12", "Охлаждение": "Крыльчатка водяной помпы|200|24;Термостат: проверка|100|12;Промывка системы охлаждения|20|3", "Редуктор": "Масло в редукторе|100|12;Сальники и гребной вал: осмотр|0|12;Гребной винт: осмотр|50|6", "Протекторы и корпус": "Аноды (протекторы)|100|12;Антифоулинг днища|0|12;Чистка и полировка корпуса|0|12", "Управление": "Тросы газа и реверса|0|0;Смазка рулевого, подъёмника и тросов|50|6", "Электрика": "Аккумулятор|0|48;Предохранители|0|0;Ходовые огни|0|12;Трюмная помпа: проверка|0|6", "Безопасность": "Огнетушитель: проверка|0|12;Спасательные жилеты: осмотр|0|12;Сигнальные средства (срок годности)|0|42;Аптечка|0|12"}, "sail": {"Двигатель и смазка": "Моторное масло|100|12;Масляный фильтр|100|12;Топливный фильтр / сепаратор|200|12;Вторичный топливный фильтр|200|36;Крыльчатка водяной помпы|200|24;Фильтр забортной воды: чистка|50|3;Антифриз|0|24;Приводной ремень|300|36;Масло в реверс-редукторе|200|12", "Такелаж": "Стоячий такелаж: осмотр|0|12;Стоячий такелаж: замена|0|120;Бегучий такелаж: осмотр|0|12;Бегучий такелаж: замена|0|72;Снятие мачты и полная проверка|0|48;Система рифления: обслуживание|0|12", "Паруса": "Паруса: осмотр и ремонт швов|0|12;Чехлы и УФ-защита: осмотр|0|12;Паруса: замена|0|0", "Палубное оборудование": "Лебёдки: разборка и смазка|0|12;Блоки и палубные узлы: осмотр|0|12;Кингстоны: проверка и смазка|0|12;Перегерметизация палубной фурнитуры|0|120;Якорь и якорная цепь: осмотр|0|12", "Корпус и подводная часть": "Антифоулинг днища|0|12;Аноды (протекторы)|0|12;Дейдвуд / сальник вала: проверка|0|12;Гребной винт и вал: осмотр|0|12;Руль и пятка киля: осмотр|0|12;Болты киля: осмотр|0|60", "Электрика": "Аккумуляторы|0|48;Проверка АКБ под нагрузкой|0|12;Трюмная помпа: проверка|0|6;Предохранители и автоматы|0|12;Ходовые огни|0|12;Береговое питание: осмотр|0|12", "Безопасность": "Огнетушители: проверка|0|12;Спасательный плот: сервис|0|24;Спасательные жилеты: осмотр|0|12;Сигнальные средства (срок годности)|0|42;Аптечка|0|12"}, "jet": {"Двигатель и смазка": "Моторное масло|50|12;Масляный фильтр|50|12;Свечи зажигания|50|12;Воздушный фильтр|100|24;Опоры двигателя: осмотр|50|12", "Топливная система": "Топливный фильтр|100|12;Топливные шланги|0|48", "Охлаждение": "Промывка системы охлаждения|20|3", "Водомёт и привод": "Крыльчатка (импеллер): осмотр|50|12;Износное кольцо: осмотр|50|12;Приводной вал и уплотнение: осмотр|50|12;Смазка шлицев вала и подшипников водомёта|50|12;Реверсивная заслонка: осмотр|50|12", "Управление": "Тросы газа и реверса|0|0;Жидкость системы трима (если есть)|50|12", "Электрика": "Аккумулятор|0|24;Предохранители|0|0;Диагностика ЭБУ (коды ошибок)|0|12", "Корпус и палуба": "Аноды (протекторы)|50|12;Сливные пробки и уплотнения: осмотр|50|12;Корпус и палуба: осмотр на трещины|0|12;Консервация на зиму|0|12"}});
const DOCS=[['ins','Страховка'],['ti','Техосмотр']];
// Дополнительные поля замены: [ru, ja, подсказка]
const EX={type:['Тип / вязкость','タイプ・粘度','напр. 10W-40'],vol:['Объём, л','量（L）','напр. 3.2'],brand:['Марка / артикул','メーカー・品番',''],len:['Длина, мм','長さ（mm）',''],level:['Уровень масла, мм','油面（mm）',''],conc:['Концентрация','濃度','напр. 50%'],size:['Размер','サイズ','напр. 140/80-15'],dot:['Дата выпуска (DOT)','製造年週（DOT）','напр. 2324'],cap:['Ёмкость, А·ч','容量（Ah）',''],plug:['Модель свечи','プラグ型番',''],gap:['Зазор, мм','ギャップ（mm）',''],lamp:['Тип лампы','ランプ規格','напр. H4 60/55W']};
const EXD=[[/проверк|осмотр/i,[]],[/смазк|сальник|пыльник|втулк/i,['brand']],[/вилк/i,['type','vol','level','brand']],[/масл/i,['type','vol','brand']],[/тормозная жидкость/i,['type','vol','brand']],[/антифриз/i,['type','vol','conc','brand']],[/шланг|патрубк/i,['len','brand']],[/трос|такелаж/i,['len','brand']],[/паруса: замена/i,['size','brand']],[/шин|камер/i,['size','brand','dot']],[/аккумулятор/i,['cap','brand']],[/свеч/i,['plug','gap']],[/ламп/i,['lamp','brand']]];
const exKeys=it=>(EXD.find(([r])=>r.test(it.name))||[0,['brand']])[1];
const detStr=(x,L)=>x?Object.keys(x).filter(k=>EX[k]&&x[k]).map(k=>(L==='ja'?EX[k][1]:(L==='en'||L==='uk')?EXL[k][L]:EX[k][0])+': '+x[k]).join('; '):'';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>Number(n).toLocaleString('ru-RU');
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const dfmt=d=>new Date(d).toLocaleDateString('ru-RU',{timeZone:'UTC'});
const addMonths=(d,m)=>{const x=new Date(d);if(isNaN(x))return'';x.setUTCMonth(x.getUTCMonth()+(+m||0));return x.toISOString().slice(0,10)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const lk=s=>'<span class="u">'+esc(s).replace(/(https?:\/\/[^\s<]+)/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u}</a>`)+'</span>';
const nm=s=>`<span${NM.en[s]?'':' class="u"'}>${esc(s)}</span>`;
const safeUrl=u=>/^https?:\/\//i.test(u)?u:'';
const H=it=>it.hist&&it.hist.length?it.hist:((it.lastDate||it.lastKm!=null)?[{d:it.lastDate,km:it.lastKm,cost:null,note:''}]:[]);
const relast=it=>{const h=H(it),m=h[h.length-1];it.lastDate=m?m.d:null;it.lastKm=m?m.km:null};
const money=(n,v)=>fmt(n)+' '+(v.cc||'¥');

let S={cur:null,v:[]},filter='all',loaded=false,saveT=null;
const setSync=(t,bad)=>{const el=$('sync');if(!el)return;if(!(ME&&ME.admin)){el.textContent='';return}el.textContent=t;el.className='sync'+(bad?' bad':'')};
async function push(){
  saveT=null;setSync('Сохранение…');
  try{
    const r=await fetch('api/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(S)});
    if(r.status===401){toast('Сессия истекла, войдите заново',1);setTimeout(()=>location.reload(),1500);return}
    if(!r.ok)throw new Error(r.status);
    setSync('Ок');
  }catch(e){setSync('Ошибка сохранения в базу',1);sys('Не удалось сохранить в базу данных. Проверьте, что приложение запущено.',1)}
}
const save=()=>{if(!loaded)return;clearTimeout(saveT);saveT=setTimeout(push,250)};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveT){clearTimeout(saveT);push()}});
const V=()=>S.v.find(v=>v.id===S.cur)||S.v[0];
const yday=()=>new Date(Date.parse(today())-864e5).toISOString().slice(0,10);
const ensure=v=>{if(!v.log||!v.log.length)v.log=[{d:yday(),odo:v.odo||0,trip:null}];if(!v.cc)v.cc='¥';if(/\d/.test(v.cc)||String(v.cc).trim().length>4)v.cc='¥';v.off=v.off||0;v.panels=v.panels||[];v.plans=v.plans||[];v.unit=v.unit||'km'};
S.v.forEach(ensure);

function build(type,unit){
  const out=build0(type,unit);
  CATALOG.filter(c=>c.vtype===type).forEach(c=>out.push({id:uid(),cat:c.cat,name:c.names.ru,km:unit==='mi'&&!WATER.has(type)?Math.round(c.km*0.621371/100)*100:c.km,mo:c.mo,lastKm:null,lastDate:null,note:''}));
  return out;
}
function build0(type,unit){
  const out=[];
  for(const cat in TPL[type]||{})TPL[type][cat].split(';').forEach(s=>{const p=s.split('|');out.push({id:uid(),cat,name:p[0],km:unit==='mi'&&!WATER.has(type)?Math.round(+p[1]*0.621371/100)*100:+p[1],mo:+p[2],lastKm:null,lastDate:null,note:''})});
  return out;
}
const ext=it=>(it.checks||[]).reduce((a,c)=>({km:a.km+(c.ak||0),mo:a.mo+(c.am||0)}),{km:0,mo:0});
function tireAge(it){
  if(!/шин[аы]/i.test(it.name))return null;
  const h=H(it),e=h[h.length-1],d=e&&e.x?String(e.x.dot||'').replace(/\D/g,'').slice(-4):'';
  if(d.length<4)return null;
  const wk=+d.slice(0,2),yr=2000+(+d.slice(2));
  if(wk<1||wk>53)return null;
  return (Date.now()-Date.UTC(yr,0,1+7*(wk-1)))/31557600000;
}
function baseStatus(it0,odo){
  const X=ext(it0),it={...it0,km:it0.km?it0.km+X.km:0,mo:it0.mo?it0.mo+X.mo:0};
  if(it.lastKm==null&&!it.lastDate)return{k:'none',t:'нет данных',p:0};
  if(!it.km&&!it.mo)return{k:'none',t:'без интервала',p:0};
  let r=0,left=null;
  if(it.km&&it.lastKm!=null){const u=odo-it.lastKm;r=u/it.km;left=it.km-u}
  if(it.mo&&it.lastDate)r=Math.max(r,(Date.now()-Date.parse(it.lastDate))/2629800000/it.mo);
  let k=r>=1?'bad':r>=.8?'soon':'ok';if((X.km||X.mo)&&k==='bad')k='soon';
  let t=(X.km||X.mo)?'проверено':k==='bad'?'просрочено':k==='soon'?'скоро':'в норме';
  if(left!=null)t+=left<0?` (+${fmt(-left)} км)`:` (ещё ${fmt(left)} км)`;
  return{k,t,p:Math.min(r,1)*100,left,r};
}
function itemStatus(it,odo){
  const s=baseStatus(it,odo),a=tireAge(it);
  if(a==null||a<5)return s;
  const bad=a>=6||s.k==='bad';
  return{...s,k:bad?'bad':'soon',t:`Возраст шины: ${a.toFixed(1)} г.`+(s.k==='none'?'':', '+s.t),p:100,r:Math.max(s.r||0,a>=6?1:.9),age:a};
}
function docStatus(d){
  if(!d||!d.end)return{k:'none',t:'Дата не задана'};
  const n=Math.round((Date.parse(d.end)-Date.parse(today()))/864e5);
  if(n<0)return{k:'bad',t:`Просрочено на ${-n} дн.`};
  const k=d.end<=addMonths(today(),1)?'bad':d.end<=addMonths(today(),3)?'soon':'ok';
  return{k,t:n===0?'Истекает сегодня':`Осталось ${n} дн.`};
}
function owned(v){
  const m=Math.max(0,Math.floor((Date.now()-Date.parse(v.buyDate))/2629800000)),y=Math.floor(m/12),r=m%12;
  return [y?y+' г.':'',r||!y?r+' мес.':''].filter(Boolean).join(' ');
}

let view='home',tab='parts',CD=[],CH={a:0,n:30,sel:-1};

// ---- учёт пробега: запись = {d: дата, odo: показание на конец дня, trip: км за день} ----
const recalc=v=>{const L=v.log;L.sort((a,b)=>a.d.localeCompare(b.d));L.forEach((e,i)=>e.trip=i?e.odo-L[i-1].odo:null);v.odo=L[L.length-1].odo};
function setReading(v,d,r){
  const L=v.log,p=L.filter(e=>e.d<d).length-1,i=L.findIndex(e=>e.d===d);
  if(p<0)return 'Дата раньше начала учёта ('+dfmt(L[0].d)+')';
  const prev=L[p].odo;if(r<prev)return `Показание меньше предыдущего (${fmt(prev)} км)`;
  const nx=L.find(e=>e.d>d);if(nx&&r>nx.odo)return `Показание больше следующей записи (${fmt(nx.odo)} км)`;
  if(i>=0)L[i].odo=r;else L.push({d,odo:r,trip:0});
  recalc(v);return 0;
}
function addTrip(v,d,t){
  const L=v.log,p=L.filter(e=>e.d<d).length-1;
  if(p<0)return 'Дата раньше начала учёта ('+dfmt(L[0].d)+')';
  if(!(t>0))return 'Введите число километров больше нуля';
  const i=L.findIndex(e=>e.d===d);
  if(i>=0)L[i].odo+=t;else L.push({d,odo:L[p].odo+t,trip:0});
  L.forEach(e=>{if(e.d>d)e.odo+=t});
  recalc(v);return 0;
}
function sys(m,bad){
  if(!(ME&&ME.admin)){console.warn(m);return}
  const box=$('sysbar');if(!box||[...box.children].some(c=>c.dataset.m===m))return;
  const d=document.createElement('div');d.className='sysm'+(bad?' bad':'');d.dataset.m=m;
  d.innerHTML=`<b>⚙ ${trStr('Системное')}</b><span>${esc(trStr(m))}</span><button aria-label="×">×</button>`;
  d.querySelector('button').onclick=()=>d.remove();
  box.appendChild(d);
}
let tt;function toast(m,bad){const el=$('toast');el.textContent=trStr(m);el.className='toast show'+(bad?' bad':'');clearTimeout(tt);tt=setTimeout(()=>el.className='toast',3000)}

// ---- главная ----
const ICONS={
car:'<svg viewBox="0 0 130 66"><path d="M8 48V37q0-6 7-7l20-4 13-13q3-3 7-3h31q4 0 8 3l13 13 14 3q6 1 6 8v11z"/><path d="M45 26l10-11h14v11zM76 15h8q2 0 4 2l9 9H76z"/><circle class="w" cx="36" cy="48" r="11"/><circle class="w" cx="94" cy="48" r="11"/><circle class="h" cx="36" cy="48" r="3"/><circle class="h" cx="94" cy="48" r="3"/></svg>',
moto:'<svg viewBox="0 0 130 66"><path d="M104 46L90 14M83 12h13"/><path d="M48 28q2-8 14-8h14q6 0 8 4l-2 4z"/><path d="M22 27q14-5 26-5"/><path d="M52 32v12h22V34M52 44l-24 2M74 44l16-4M54 52h30"/><circle class="w" cx="28" cy="46" r="14"/><circle class="w" cx="104" cy="46" r="14"/><circle class="h" cx="28" cy="46" r="3.5"/><circle class="h" cx="104" cy="46" r="3.5"/></svg>',
moped:'<svg viewBox="0 0 130 66"><path d="M100 50L88 14M81 12h14"/><path d="M40 40h40q4 0 6-4l2-8"/><path d="M12 36q0-14 16-14h12l8 18"/><path d="M18 24h26"/><path d="M88 30q10-2 16 6"/><circle class="w" cx="30" cy="50" r="10"/><circle class="w" cx="100" cy="50" r="10"/><circle class="h" cx="30" cy="50" r="3"/><circle class="h" cx="100" cy="50" r="3"/></svg>'};
function alerts(v){
  const a=[],b=v.items.filter(it=>itemStatus(it,v.odo).k==='bad').length,c=v.items.filter(it=>itemStatus(it,v.odo).k==='soon').length;
  if(b)a.push(['bad','просрочено: '+b]);if(c)a.push(['soon','скоро: '+c]);
  DOCS.forEach(([k,n])=>{const s=docStatus(v.docs[k]);if(s.k==='bad'||s.k==='soon')a.push([s.k,n+': '+s.t])});
  return a;
}
Object.assign(ICONS,{
boat:'<svg viewBox="0 0 130 66"><path d="M8 38h112l-14 16H26z"/><path d="M34 38V24h42l12 14"/><path d="M42 30h30"/><path d="M112 34v16h6V34z"/><path d="M4 61q8-5 16 0t16 0t16 0t16 0t16 0t16 0t16 0"/></svg>',
sail:'<svg viewBox="0 0 130 66"><path d="M12 44h106l-16 12H30z"/><path d="M62 6v38"/><path d="M66 10v30h32z"/><path d="M58 14v26H30z"/><path d="M4 62q8-5 16 0t16 0t16 0t16 0t16 0t16 0t16 0"/></svg>',
jet:'<svg viewBox="0 0 130 66"><path d="M10 44q4 10 28 10h58q14 0 22-16l-28 2-10-16H66l-6 12H34q-18 0-24 8z"/><path d="M80 24l-4-10h12"/><circle class="h" cx="96" cy="40" r="3"/><path d="M4 62q8-5 16 0t16 0t16 0t16 0t16 0t16 0t16 0"/></svg>'});
ICONS.moto=vehMotoArt();ICONS.car=vehCarArt();
const TILES=[['car','Автомобиль'],['moto','Мотоцикл'],['moped','Мопед'],['boat','Моторная лодка'],['sail','Парусная яхта'],['jet','Гидроцикл']];
const langBox=()=>`<div class="langbox"><select id="langSel" aria-label="Language">${LANGS.map(l=>`<option value="${l[0]}" ${l[0]===LANG?'selected':''}>${l[1]}</option>`).join('')}</select></div>`;
let deferredPrompt=null;
const isStandalone=()=>(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
const isMobile=()=>/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;if(ME&&view==='home')render()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null});
async function installApp(){
  if(!deferredPrompt)return toast('Установка недоступна в этом браузере',1);
  deferredPrompt.prompt();
  try{await deferredPrompt.userChoice}catch(e){}
  deferredPrompt=null;render();
}
const CE_ICON='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 24h6v-6h6v-4h12v4h6v6h2v14h-6v4H16v-4H8z"/><path d="M20 30l4 4 7-8" stroke-width="3.2"/></svg>';
function promoBanner(){
  if(!ME)return '';
  if(RATE.pending&&RATE.pending.length)return `<div class="promo"><span>Оцените мастерскую после ремонта: это видите только вы.</span><span class="btnr"><button class="p" id="accBtn">Открыть профиль</button></span></div>`;
  let off=k=>{try{return localStorage.getItem('gt_promo_'+k)}catch(e){return null}};
  if(deferredPrompt&&!isStandalone()&&isMobile()&&!off('inst'))return `<div class="promo"><span>Установите Garage Journal на телефон: так будет быстрее открывать и приходить уведомления.</span><span class="btnr"><button class="p" id="promoInst">Установить</button><button id="promoOff" data-off="inst">Не сейчас</button></span></div>`;
  if(isStandalone()&&'Notification' in window&&Notification.permission==='default'&&!off('push'))return `<div class="promo"><span>Включите уведомления: напомним о масле, свечах, ремне ГРМ и страховке.</span><span class="btnr"><button class="p" id="promoPush">Включить уведомления</button><button id="promoOff" data-off="push">Не сейчас</button></span></div>`;
  return '';
}
function accPanel(){return `<div class="panel"><label class="lang">Язык<select id="langSel">${LANGS.map(l=>`<option value="${l[0]}" ${l[0]===LANG?'selected':''}>${l[1]}</option>`).join('')}</select></label><button id="exp">Экспорт данных</button><button id="imp">Импорт данных</button>${deferredPrompt?'<button id="installBtn">Установить приложение</button>':''}<button id="pushBtn">Уведомления</button><button id="logout">Выйти</button><span class="meta">Экспорт и импорт: резервная копия всего вашего транспорта в файле JSON</span></div>`}
function admPanel(){return `<div class="panel"><button id="dbBtn">Подключение к базе</button><button id="admBtn">Публичный адрес и доступ</button><button id="admItemsBtn">Пункты для транспорта</button><span class="meta">Видны только администратору. Системные оповещения не пропадают сами, их можно закрыть крестиком.</span></div>`}
const GROUPS=[['Автотранспорт',['car','moto','moped']],['Водный транспорт',['boat','sail','jet']]];
function typeTiles(){
  const cnt=k=>S.v.filter(v=>v.type===k).length,tn=Object.fromEntries(TILES);
  return GROUPS.map(([title,types])=>`<div class="sg">${title}</div><div class="tiles">${types.map(k=>`<button class="tile" data-type="${k}">${ICONS[k]}<b>${tn[k]}</b><span>${cnt(k)?'в гараже: '+cnt(k):'добавить'}</span></button>`).join('')}</div>`).join('');
}
function openTypes(){$('typeBody').innerHTML=typeTiles();$('typeDlg').showModal()}
function renderHome(){
  WATERCTX=false;MILECTX=false;
  const tl=v=>(TYPES.find(t=>t[0]===v.type)||[0,''])[1];
  const card=v=>{
    const al=alerts(v),worst=al.some(a=>a[0]==='bad')?'bad':al.some(a=>a[0]==='soon')?'soon':'ok';
    return `<div class="vc ${worst}"><button class="vcm" data-open="${v.id}">${ICONS[v.type]||''}<b class="u">${esc(v.name)}</b><small>${tl(v)}, ${fmt(v.odo)} ${UN(v)}</small><span class="vb">${al.map(a=>`<span class="badge ${a[0]}">${esc(a[1])}</span>`).join('')}</span></button><button class="vq" data-quick="${v.id}">+ пробег</button></div>`;
  };
  const mine=S.v.length?`<section class="mine"><div class="gh"><h2>Мой транспорт</h2><button id="addV">Добавить транспорт</button></div>`
    +GROUPS.map(([title],gi)=>{
      const l=S.v.filter(v=>gi===0?!WATER.has(v.type):WATER.has(v.type));
      return l.length?`<div class="grp">${title}</div><div class="vgrid" data-n="${l.length}">${l.map(card).join('')}</div>`:'';
    }).join('')+`</section>`
    :`<section class="mine mine-empty"><h2>Выберите тип транспорта</h2><p>В гараже пока пусто. Добавьте первый транспорт, чтобы вести журнал обслуживания.</p><button id="addV">Добавить транспорт</button></section>`;
  $('main').innerHTML=`<div class="hero"><div><h1>Привет${ME?', <span class="u">'+esc(ME.login)+'</span>':''}!</h1><p>Что обслуживаем сегодня?</p></div><button id="accBtn">Профиль</button>${ME&&ME.admin?'<button id="admSetBtn">Админ-панель</button>':''}</div>
  ${homeSet==='acc'?accPanel():''}${homeSet==='adm'&&ME&&ME.admin?admPanel():''}
  ${promoBanner()}${inboxBar()}${mine}`;
}
let homeSet=false;

// ---- страница транспорта ----
const mileBar=v=>`<div class="mbig"><div class="left">
  <label>Показание панели, км<input id="odo" type="number" min="0" inputmode="numeric" value="${v.odo-(v.off||0)}"></label>
  <div class="btnr"><button class="p" id="saveOdo">Сохранить пробег</button><button id="dayBtn">Суточный пробег</button>${tab==='parts'?'<button id="add">Добавить позицию</button>':''}</div>
  <p class="hint2">Впишите показание счётчика: разница с прошлой записью попадёт в график. Или нажмите «Суточный пробег» и введите километры за день.${v.off?` Общий пробег с учётом замены панели: ${fmt(v.odo)} км.`:''}</p></div>
  <div class="dmini">${DOCS.map(([k,t])=>{const d=v.docs[k],s=docStatus(d);
    return `<div class="dm ${s.k}" ${d.note?`title="${esc(d.note)}"`:''}><div><b>${t}</b><div>${s.t}${d.end?', до '+dfmt(d.end):''}</div></div><button data-doc="${k}">${d.end?'Продлить':'Задать'}</button></div>`}).join('')}</div></div>`;
function renderVehicle(){
  const v=V();WATERCTX=WATER.has(v.type);MILECTX=!WATERCTX&&v.unit==='mi';const tl=(TYPES.find(t=>t[0]===v.type)||[0,''])[1];
  $('main').innerHTML=`<div class="top"><button id="goHome">← Главная</button><h1 class="u">${esc(v.name)}</h1></div>${inboxBar(v.id)}
  <div class="tabs">${[['parts','Расходники'],['mile','Пробег'],['plans','Планы'],['set','Настройки авто']].map(([k,n])=>`<button class="tab ${tab===k?'on':''}" data-tab="${k}">${n}</button>`).join('')}</div>
  <p class="info">${tl}. Куплен ${dfmt(v.buyDate)}${v.price!=null?' за '+money(v.price,v):''}, пробег при покупке ${fmt(v.buyKm)} км. С покупки проехано ${fmt(Math.max(0,v.odo-v.buyKm))} км, владение ${owned(v)}.${v.off?` Панель показывает ${fmt(v.odo-v.off)} км.`:''}</p>`
  +(tab==='parts'?partsHtml(v):tab==='mile'?mileHtml(v):tab==='plans'?plansHtml(v):setHtml(v));
  if(tab==='mile')initChart();
}
function partsHtml(v){
  const groups={},cnt={bad:0,soon:0,ok:0,none:0};
  v.items.forEach(it=>{const s=itemStatus(it,v.odo);cnt[s.k]++;(groups[it.cat]=groups[it.cat]||[]).push([it,s])});
  const chips=[['all','Все',v.items.length],['bad','Просрочено',cnt.bad],['soon','Скоро',cnt.soon],['ok','В норме',cnt.ok],['none','Нет данных',cnt.none]];
  let list='';
  for(const cat in groups){
    const rows=groups[cat].filter(([it,s])=>filter==='all'||s.k===filter);
    if(!rows.length)continue;
    list+=`<h2>${nm(cat)}</h2>`+rows.map(([it,s])=>{
      const iv=[it.km?fmt(it.km)+' км':'',it.mo?it.mo+' мес.':''].filter(Boolean).join(' / ')||'по состоянию';
      const h=H(it),e=h[h.length-1],ck=it.checks||[],cl=ck[ck.length-1],phn=h.reduce((a,x)=>a+((x.ph||[]).length),0);
      const last=e?`Заменено: ${e.d?dfmt(e.d):'—'}${e.km!=null?', '+fmt(e.km)+' км':''}${e.cost!=null?', '+money(e.cost,v):''}${h.length>1?` (замен: ${h.length})`:''}`:'Замена не отмечена';
      return `<div class="row ${s.k}"><div><div class="nm">${nm(it.name)}</div><div class="meta">Интервал: ${iv}. ${last}${cl?'. Проверено: '+dfmt(cl.d):''}${e&&detStr(e.x)?'. '+esc(detStr(e.x)):''}${e&&e.note?'. '+lk(e.note):''}${it.note?'. '+lk(it.note):''}</div></div>
      <div><div class="st">${s.t}</div><div class="prog"><i style="width:${s.p}%"></i></div></div>
      <div class="acts"><button class="gear ce" data-a="chk" data-id="${it.id}" title="Проверено" aria-label="Проверено">${CE_ICON}</button><button class="p" data-a="done" data-id="${it.id}">Заменил</button>${phn?`<button class="gear" data-ph="${it.id}" title="Фото">📷 ${phn}</button>`:''}<button class="gear" data-a="gear" data-id="${it.id}" title="Настройки позиции" aria-label="Настройки позиции">⚙</button></div></div>`}).join('');
  }
  return `${mileBar(v)}
  <div class="sum">${chips.map(c=>`<button class="chip ${filter===c[0]?'on':''}" data-f="${c[0]}">${c[1]}<b>${c[2]}</b></button>`).join('')}<span class="sp"></span><button id="chkBtn">Чек-лист для мастерской</button><button id="qrBtn" class="qrb" aria-label="QR-лист">${QR_ICON}</button></div>
  ${list||'<div class="empty">Здесь пока ничего нет</div>'}
  `;
}
function mileHtml(v){
  const L=v.log.map((e,i)=>({e,i})).reverse().slice(0,60);
  return `${mileBar(v)}
  <div class="chartbox"><div class="ctl">${[['7','7 дн.'],['30','30 дн.'],['90','90 дн.'],['365','Год'],['all','Всё']].map(([k,n])=>`<button data-rng="${k}">${n}</button>`).join('')}<span class="sp"></span><button id="zout" aria-label="Уменьшить масштаб">−</button><button id="zin" aria-label="Увеличить масштаб">+</button></div>
  <svg id="chart" viewBox="0 0 800 300" role="img" aria-label="График пробега по дням"></svg>
  <div class="meta" id="chInfo"></div><p class="sumtxt" id="chSum"></p></div>
  <h2>Записи пробега</h2>${L.map(({e,i})=>`<div class="lg"><span>${dfmt(e.d)}</span><span>${fmt(e.odo)} км</span><span>${i?'+'+fmt(e.trip)+' км':'начало учёта'}</span>${i?`<button data-del="${i}">Удалить</button>`:'<span></span>'}</div>`).join('')}
  <p class="hint">Если пропустили дни, пробег запишется на день ввода: разница считается с предыдущей записи. При удалении записи её километры переходят на следующую.</p>`;
}
function plansHtml(v){
  const pl=v.plans||[],tot=pl.reduce((a,q)=>a+(+q.price||0),0);
  return `<div class="sum"><button class="p" id="planAdd">Добавить план</button><span class="sp"></span>${pl.length&&tot?`<b>Всего запланировано: ${money(tot,v)}</b>`:''}</div>`
  +(pl.length?pl.map(q=>{const it=q.itemId&&v.items.find(x=>x.id===q.itemId),u=safeUrl(q.url||'');
    return `<div class="row none"><div><div class="nm">${it?nm(it.name):'<span class="u">'+esc(q.title)+'</span>'}</div><div class="meta">${q.price!=null?'Ожидаемая цена: '+money(q.price,v):''}${u?'. <a href="'+esc(u)+'" target="_blank" rel="noopener">Ссылка</a>':''}${q.note?'. '+lk(q.note):''}</div></div><div></div><div class="acts"><button class="p" data-plan="done" data-id="${q.id}">Выполнено</button><button data-plan="edit" data-id="${q.id}">Править</button></div></div>`}).join('')
  :'<div class="empty">Планов пока нет. Добавьте то, что хотите сделать: со ссылкой на товар и ожидаемой ценой.</div>');
}
const setHtml=v=>`<div class="setrow"><div><b>Данные транспорта</b><span>Название, дата покупки, пробег при покупке, валюта</span></div><button id="editV">Изменить транспорт</button></div>
  <div class="setrow"><div><b>Чек-лист для мастерской</b><span>Лист для печати: что просрочено и что скоро, с пометкой «не обязательно»</span></div><button id="chkBtn">Открыть чек-лист</button></div>
  <div class="setrow"><div><b>Отчёт для печати</b><span>На выбранном языке: история замен, стоимость, комментарии</span></div><button id="repBtn">Открыть отчёт</button></div>
  <div class="setrow"><div><b>Ссылки для мастера</b><span>QR-коды чек-листов: закрыть ссылку или открыть ответ</span></div><button id="linksBtn">Открыть</button></div>
  <div class="setrow"><div><b>Данные для мастера</b><span>Госномер, номер рамы, объём и дату техосмотра мастер увидит после ввода PIN</span></div><button id="vdBtn">Изменить</button></div>
  <div class="setrow"><div><b>Удалить транспорт</b><span>Вместе со всеми отметками и пробегом</span></div><button class="danger" id="delV">Удалить</button></div>
  <details class="adv"><summary>Дополнительно</summary>
  <div class="setrow"><div><b>Замена приборной панели</b><span>Если новая панель показывает 0, пробег продолжит считаться правильно.</span>${(v.panels||[]).map(p=>`<span>${dfmt(p.d)}: старая ${fmt(p.old)} км, новая ${fmt(p.nw)} км</span>`).join('')}</div><button id="panelBtn">Панель заменена</button></div></details>`;

// ---- график ----
function chartDays(v){
  const L=v.log,map={},res=[];L.forEach(e=>map[e.d]=e);
  const last=Math.max(Date.parse(today()),Date.parse(L[L.length-1].d));let odo=L[0].odo;
  for(let t=Date.parse(L[0].d);t<=last;t+=864e5){const d=new Date(t).toISOString().slice(0,10),e=map[d];if(e)odo=e.odo;res.push({d,trip:e&&e.trip!=null?e.trip:0,odo})}
  return res;
}
function setRange(k){const N=CD.length;CH.n=k==='all'?N:+k;CH.a=N-CH.n;CH.sel=-1;drawChart()}
function zoomBy(f,fr=.5){fr=Math.max(0,Math.min(1,fr));const o=CH.n;CH.n=Math.max(Math.min(7,CD.length),Math.min(CD.length,o*f));CH.a+=(o-CH.n)*fr;drawChart()}
function drawChart(){
  const N=CD.length;CH.n=Math.max(Math.min(7,N),Math.min(CH.n,N));CH.a=Math.max(0,Math.min(CH.a,N-CH.n));
  const W=800,Ht=300,ml=46,mr=10,mt=12,mb=28,pw=W-ml-mr,ph=Ht-mt-mb,i0=Math.floor(CH.a),i1=Math.min(N,Math.ceil(CH.a+CH.n)),vis=CD.slice(i0,i1);
  const mx=Math.max(10,...vis.map(d=>d.trip)),pp=Math.pow(10,Math.floor(Math.log10(mx))),ym=[1,2,2.5,5,10].find(f=>f*pp>=mx)*pp,bw=pw/CH.n;
  let g='',bars='',lab='';const st=Math.max(1,Math.ceil(CH.n/6));
  for(let k=0;k<=4;k++){const y=mt+ph-ph*k/4;g+=`<line x1="${ml}" x2="${W-mr}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${ml-6}" y="${y+4}" text-anchor="end" font-size="11" fill="var(--mute)">${fmt(Math.round(ym*k/4*10)/10)}</text>`}
  vis.forEach((d,j)=>{const i=i0+j,x=ml+(i-CH.a)*bw,h=d.trip?Math.max(1,d.trip/ym*ph):0;
    bars+=`<rect x="${x+bw*.1}" y="${mt+ph-h}" width="${Math.max(1,bw*.8)}" height="${h}" fill="${i===CH.sel?'var(--soon)':'var(--acc)'}"/>`;
    if(i%st===0)lab+=`<text x="${x+bw/2}" y="${Ht-8}" text-anchor="middle" font-size="11" fill="var(--mute)">${d.d.slice(8)}.${d.d.slice(5,7)}</text>`});
  $('chart').innerHTML=`<defs><clipPath id="cp"><rect x="${ml}" y="0" width="${pw}" height="${Ht}"/></clipPath></defs>${g}<g clip-path="url(#cp)">${bars}${lab}</g>`;
  const sum=vis.reduce((a,d)=>a+d.trip,0),top=vis.reduce((a,d)=>d.trip>a.trip?d:a,vis[0]),sel=CD[CH.sel];
  $('chSum').textContent=`За период (${vis.length} дн.): ${fmt(sum)} км, в среднем ${fmt(Math.round(sum/vis.length))} км в день, максимум ${fmt(top.trip)} км (${dfmt(top.d)}).`;
  $('chInfo').textContent=sel?`${dfmt(sel.d)}: проехано ${fmt(sel.trip)} км, одометр ${fmt(sel.odo)} км`:'Нажмите на столбец, чтобы увидеть день. Колесо мыши, щипок и кнопки +/− меняют масштаб, перетаскивание сдвигает график.';
}
function initChart(){
  CD=chartDays(V());CH={a:CD.length-30,n:30,sel:-1};drawChart();
  const sv=$('chart'),pts=new Map();let moved=false,pin=0,sx=0;
  const geo=e=>{const r=sv.getBoundingClientRect();return{fr:((e.clientX-r.left)/r.width*800-46)/744,k:800/r.width/744}};
  const pick=e=>{const fr=geo(e).fr,i=Math.floor(CH.a+fr*CH.n);if(fr>=0&&fr<=1&&i>=0&&i<CD.length&&CH.sel!==i){CH.sel=i;drawChart()}};
  const dist=()=>{const a=[...pts.values()];return Math.hypot(a[0].clientX-a[1].clientX,a[0].clientY-a[1].clientY)};
  sv.onpointerdown=e=>{sv.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);moved=false;sx=e.clientX;if(pts.size===2)pin=dist()};
  sv.onpointermove=e=>{
    if(!pts.has(e.pointerId))return pick(e);
    const o=pts.get(e.pointerId);pts.set(e.pointerId,e);
    if(pts.size===2){const d=dist();if(pin&&d>0)zoomBy(pin/d,geo(e).fr);pin=d;moved=true;return}
    if(Math.abs(e.clientX-sx)>4)moved=true;
    if(moved){CH.a-=(e.clientX-o.clientX)*geo(e).k*CH.n;drawChart()}
  };
  sv.onpointerup=e=>{if(!moved)pick(e);pts.delete(e.pointerId);pin=0};
  sv.onpointercancel=e=>{pts.delete(e.pointerId);pin=0};
  sv.onwheel=e=>{e.preventDefault();zoomBy(e.deltaY>0?1.25:.8,geo(e).fr)};
}
function render(){
  const w=document.querySelector(".wrap");if(w)w.classList.remove("lnd-full");if(view==='inbox'&&INB)renderInbox();else if(view==='veh'&&V())renderVehicle();else if(view==='profile'&&ME)renderProfile();else if(view==='admin'&&ME&&ME.admin)renderAdmin();else if(view==='adminUser'&&ME&&ME.admin&&AUID)renderAdminUser(AUID);else if(view==='adminThread'&&ME&&ME.admin&&AUID)renderAdminThread(AUID);else{view='home';renderHome()}renderReqBar()}

let onOk=null,lock=false;
function dialog(title,fields,ok,o={}){
  $('dOk').textContent=o.ok||'Сохранить';$('dTitle').textContent=title;$('dLead').textContent=o.lead||'';$('dSmall').textContent=o.small||'';$('dErr').textContent='';
  $('dBody').innerHTML=fields.map(f=>{
    if(f.sep)return `<h4>${esc(f.sep)}</h4>`;
    if(f.multi)return `<div class="w"><div class="ml">${esc(f.l||'')}</div><div class="multi">${f.multi.map(([val,lab])=>`<label class="mc"><input type="checkbox" name="f_${f.n}" value="${val}" ${(String(f.v||'')).split(',').includes(val)?'checked':''}>${esc(lab)}</label>`).join('')}</div></div>`;
    if(f.file)return `<label class="w">${f.l}<input id="f_${f.n}" type="file" accept="image/*" multiple></label>`;
    const c=f.opts?`<select id="f_${f.n}">${f.opts.map(p=>`<option value="${p[0]}" ${p[0]===f.v?'selected':''}>${esc(p[1])}</option>`).join('')}</select>`
      :`<input id="f_${f.n}" type="${f.t||'text'}" value="${esc(f.v??'')}" placeholder="${esc(f.p||'')}" ${f.t==='number'?'min="0" inputmode="numeric"':''}>`;
    return `<label class="${f.w?'w':''}">${f.l}${c}</label>`}).join('');
  lock=!!o.lock;$('dCancel').hidden=lock;
  onOk=()=>{const v={};fields.forEach(f=>{if(f.sep)return;v[f.n]=f.multi?[...document.querySelectorAll('[name="f_'+f.n+'"]:checked')].map(x=>x.value).join(','):$('f_'+f.n).value});const r=ok(v);if(typeof r==='string'){$('dErr').textContent=r;return}$('dlg').close()};
  $('dlg').showModal();if(o.after)o.after();
}
$('dlg').addEventListener('cancel',e=>{if(lock)e.preventDefault()});
$('dOk').onclick=()=>onOk&&onOk();
$('dCancel').onclick=()=>$('dlg').close();

function vehicleDialog(type){
  dialog('Новый транспорт',[
    {n:'name',l:'Название',w:1,v:''},
    {n:'type',l:'Тип',w:1,opts:TYPES,v:type||'moto'},{n:'unit',l:'Единицы расстояния',w:1,opts:[['km','Километры'],['mi','Мили']],v:defUnit()},
    {n:'buyDate',l:'Дата покупки',t:'date'},{n:'buyKm',l:'Пробег при покупке (км / мили / моточасы)',t:'number',v:0},{n:'price',l:'Цена покупки (число, без символа валюты)',t:'number',w:1},
    {n:'odo',l:'Текущий пробег (км / мили / моточасы)',t:'number'},{n:'cc',l:'Символ валюты (¥, ₽, $), не сумма',v:'¥'},
    {n:'ins',l:'Страховка действует до',t:'date'},{n:'ti',l:'Техосмотр действует до',t:'date'}],
  v=>{
    if(!v.name.trim())return 'Укажите название';
    if(!v.buyDate)return 'Укажите дату покупки';
    const buyKm=+v.buyKm||0,odo=v.odo===''?buyKm:+v.odo;
    if(odo<buyKm)return 'Текущий пробег не может быть меньше пробега при покупке';
    if(/\d/.test((v.cc||''))||String((v.cc||'')).trim().length>4)return 'В поле валюты нужен символ (¥, ₽, $), а не сумма';
    const n={id:uid(),name:v.name.trim(),type:v.type,buyDate:v.buyDate,buyKm,price:v.price===''?null:+v.price,odo,log:[{d:yday(),odo,trip:null}],unit:WATER.has(v.type)?'km':v.unit,items:build(v.type,v.unit),cc:(v.cc||'¥').trim(),docs:{ins:{end:v.ins,note:''},ti:{end:v.ti,note:''}}};
    try{localStorage.setItem('gt_unit',v.unit)}catch(e){}
    S.v.push(n);S.cur=n.id;view='veh';tab='parts';filter='all';save();render();
  },{lead:'Дата покупки и пробег нужны для расчёта пробега и срока владения. Страховку и техосмотр можно заполнить позже.'});
}

function docDialog(k){
  const v=V(),d=v.docs[k],title=DOCS.find(x=>x[0]===k)[1];
  dialog(title,[
    {n:'start',l:'Дата начала',t:'date',v:today()},{n:'term',l:'Срок, мес.',t:'number',v:24},
    {n:'end',l:'Дата окончания (можно изменить вручную)',t:'date',w:1,v:d.end||addMonths(today(),24)},
    {n:'note',l:'Заметка (номер полиса, компания)',w:1,v:d.note}],
  x=>{v.docs[k]={end:x.end,note:x.note};save();render()},
  {lead:'Срок по умолчанию 24 месяца. Дата окончания пересчитывается при смене начала или срока, но её можно поставить любой.',
   after(){const up=()=>{const e=addMonths($('f_start').value,$('f_term').value);if(e)$('f_end').value=e};$('f_start').oninput=up;$('f_term').oninput=up}});
}

async function shrink(file){
  try{
    const bmp=await createImageBitmap(file),k=Math.min(1,1600/Math.max(bmp.width,bmp.height));
    const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',.82));
  }catch(e){return file}
}
async function uploadPhotos(files){
  const ids=[];
  for(const f of files){
    const b=await shrink(f);
    const r=await fetch('api/photo',{method:'POST',headers:{'Content-Type':b.type||'image/jpeg'},body:b});
    if(!r.ok)throw new Error(r.status);
    ids.push((await r.json()).id);
  }
  return ids;
}
function attachPhotos(entry,files){
  if(!files.length)return;
  toast('Загружаю фото…');
  uploadPhotos(files).then(ids=>{entry.ph=(entry.ph||[]).concat(ids);save();render()}).catch(()=>toast('Не удалось загрузить фото',1));
}
function lightbox(ids,i){
  const el=$('lb');i=(i+ids.length)%ids.length;
  el.innerHTML=`<img src="api/photo/${ids[i]}" alt=""><div class="lbb"><button data-lb="-1">‹</button><span>${i+1} / ${ids.length}</span><button data-lb="1">›</button><button data-lb="0">Закрыть</button></div>`;
  el.dataset.ids=ids.join(',');el.dataset.i=i;el.hidden=false;
}
function doneDialog(v,it,pre){
  pre=pre||{};const keys=exKeys(it);
  dialog('Замена: '+it.name,[
    {n:'date',l:'Дата',t:'date',v:today()},{n:'km',l:'Общий пробег, км',t:'number',v:v.odo},
    {n:'cost',l:'Стоимость, '+(v.cc||'¥'),t:'number',w:1,v:pre.cost==null?'':pre.cost},
    ...(keys.length?[{sep:'Детали замены'}]:[]),
    ...keys.map(k=>({n:'x_'+k,l:EX[k][0],p:EX[k][2]})),
    {sep:'Комментарий'},{n:'note',l:'Место замены, ссылка на Google Карты, примечания',w:1,v:pre.note||''},
    {n:'ph',l:'Фото (чек, упаковка, одометр)',w:1,file:1}],
  x=>{
    const km=x.km===''?v.odo:+x.km,det={},files=[...(($('f_ph')||{}).files||[])];
    keys.forEach(k=>{const q=(x['x_'+k]||'').trim();if(q)det[k]=q});
    const e={d:x.date||today(),km,cost:x.cost===''?null:+x.cost,note:x.note.trim(),x:det,ph:[]};
    if(pre.isNew&&!v.items.includes(it))v.items.push(it);
    it.hist=H(it).slice();it.hist.push(e);
    it.hist.sort((a,b)=>(a.d||'').localeCompare(b.d||''));relast(it);it.checks=[];
    if(km>v.odo)setReading(v,today(),km);
    if(pre.planId)v.plans=(v.plans||[]).filter(p=>p.id!==pre.planId);
    save();render();attachPhotos(e,files);
  });
}
function checkItem(v,it){
  if(!it.km&&!it.mo)return toast('У позиции нет интервала',1);
  dialog('Проверено: '+it.name,[],()=>doCheck(v,it),{ok:'Да, проверил',lead:'Точно ли вы провели проверку? Деталь будет отмечена как проверенная, до следующей замены добавится 20% интервала.',small:'Ответственность за проверку и решение о замене несёте вы: приложение только считает интервал и не заменяет мастера.'});
}
function doCheck(v,it){
  let am=0,ak=0;
  if(it.mo)am=Math.max(1,Math.round(it.mo*.2));
  if(it.km)ak=Math.round(it.km*.2);
  if(!am&&!ak)return toast('У позиции нет интервала',1);
  (it.checks=it.checks||[]).push({d:today(),km:v.odo,ak,am});
  save();render();
  toast('Отмечено как проверено: '+[am?'+'+am+' мес.':'',ak?'+'+fmt(ak)+' км':''].filter(Boolean).join(' '));
}
function gearDialog(v,it){
  const h=H(it).slice(),ck=(it.checks||[]).slice(),keys=exKeys(it),ks=[],fields=[
    {n:'name',l:'Название',w:1,v:it.name},{n:'km',l:'Интервал, км (0 — нет)',t:'number',v:it.km},{n:'mo',l:'Интервал, мес. (0 — нет)',t:'number',v:it.mo},
    {n:'note',l:'Заметка',w:1,v:it.note},
    {n:'imp',l:'Важная деталь (для уведомлений)',w:1,opts:[['','По умолчанию'],['1','Да'],['0','Нет']],v:it.imp===true||it.imp===1?'1':it.imp===false||it.imp===0?'0':''}];
  if(ck.length)fields.push({sep:'Проверки'},...ck.map((c,i)=>({n:'q'+i,l:`Проверка ${dfmt(c.d)}: +${c.am} мес., +${fmt(c.ak)} км`,w:1,opts:[['','Оставить'],['1','Удалить проверку']],v:''})));
  h.forEach((e,i)=>{
    ks[i]=[...new Set([...keys,...Object.keys(e.x||{}).filter(k=>EX[k])])];
    fields.push({sep:'Замена '+(i+1)},{n:'d'+i,l:'Дата',t:'date',v:e.d||''},{n:'k'+i,l:'Пробег, км',t:'number',v:e.km==null?'':e.km},
      {n:'c'+i,l:'Стоимость, '+(v.cc||'¥'),t:'number',w:1,v:e.cost==null?'':e.cost},
      ...ks[i].map(k=>({n:'x'+i+'_'+k,l:EX[k][0],p:EX[k][2],v:(e.x||{})[k]||''})),
      {n:'n'+i,l:'Комментарий',w:1,v:e.note||''},
      ...((e.ph||[]).length?[{n:'pd'+i,l:'Фото: '+e.ph.length,w:1,opts:[['','Оставить'],['1','Удалить фото']],v:''}]:[]),
      {n:'pa'+i,l:'Добавить фото',w:1,file:1},
      {n:'r'+i,l:'Эта запись',w:1,opts:[['','Оставить'],['1','Удалить запись']],v:''});
  });
  fields.push({sep:'Удаление'},{n:'del',l:'Позиция в списке',w:1,opts:[['','Оставить'],['1','Удалить позицию целиком']],v:''});
  dialog('⚙ '+it.name,fields,x=>{
    if(x.del){v.items=v.items.filter(q=>q!==it);save();render();return}
    it.name=x.name.trim()||it.name;it.km=+x.km||0;it.mo=+x.mo||0;it.note=x.note;it.imp=x.imp===''?null:x.imp==='1';
    it.checks=ck.filter((c,i)=>!x['q'+i]);
    it.hist=[];const adds=[];
    h.forEach((e,i)=>{
      if(x['r'+i])return;
      const det={};ks[i].forEach(k=>{const q=(x['x'+i+'_'+k]||'').trim();if(q)det[k]=q});
      const ne={d:x['d'+i]||null,km:x['k'+i]===''?null:+x['k'+i],cost:x['c'+i]===''?null:+x['c'+i],note:x['n'+i].trim(),x:det,ph:x['pd'+i]?[]:(e.ph||[]).slice()};
      it.hist.push(ne);
      const f=[...(($('f_pa'+i)||{}).files||[])];if(f.length)adds.push([ne,f]);
    });
    it.hist.sort((a,b)=>(a.d||'').localeCompare(b.d||''));relast(it);save();render();
    adds.forEach(([ne,f])=>attachPhotos(ne,f));
  },{lead:'Поправьте интервал, исправьте или удалите записи о заменах и проверках, добавьте фото либо уберите позицию из списка.'});
}
const inboxBar=vid=>{const d=INBOX.filter(c=>c.status==='done'&&(!vid||c.vehicleId===vid));return d.length?`<button class="inbar" data-inbox="${d[0].id}">🔔 Ответ мастера: ${d.length}</button>`:''};
async function openInbox(id){
  try{
    const c=await api('checklist/'+id),v=S.v.find(x=>x.id===c.vehicleId);
    if(!v)return toast('Транспорт не найден',1);
    INB={c,v};S.cur=v.id;view='inbox';render();window.scrollTo(0,0);
  }catch(e){toast(e.message,1)}
}
function inbCard(i,e,v){
  const k=i.key,ex=(i.ex||[]).map(q=>`<label>${esc(q.label)}<input data-ib="${k}|x_${q.k}" value="${esc((e.x||{})[q.k]||'')}"></label>`).join('');
  return `<div class="ib"><label class="acc"><input type="checkbox" id="ia_${k}" checked> <b>${nm(i.name)}</b></label>
  <div class="f"><label>Дата<input type="date" data-ib="${k}|date" value="${esc(e.date||today())}"></label><label>Пробег<input type="number" data-ib="${k}|km" value="${e.km!=null?e.km:v.odo}"></label>
  <label class="w">Стоимость, ${esc(v.cc||'¥')}<input type="number" data-ib="${k}|cost" value="${e.cost!=null?e.cost:''}"></label>${ex}
  <label class="w">Комментарий<input data-ib="${k}|note" value="${esc(e.note||'')}"></label>
  ${(e.ph||[]).length?`<div class="w"><button data-lbx="${e.ph.join(',')}">📷 ${e.ph.length}</button></div>`:''}
  <label class="w">Причина отказа<input data-ib="${k}|rej" value=""></label></div></div>`;
}
function renderInbox(){
  const {c,v}=INB,ents=c.entries||{},items=(c.snapshot||{}).items||[];
  WATERCTX=WATER.has(v.type);MILECTX=!WATERCTX&&v.unit==='mi';
  const done=items.filter(i=>(ents[i.key]||{}).state==='done'&&(ents[i.key]||{}).review!=='accepted'),skipped=items.filter(i=>(ents[i.key]||{}).state==='skip');
  $('main').innerHTML=`<div class="top"><button id="inbBack">← Назад</button><h1>Ответ мастера</h1></div>
  <p class="info"><span class="u">${esc(v.name)}</span>. Мастер закончил работу: ${c.finished?dfmt(String(c.finished).slice(0,10)):''}</p>
  ${done.map(i=>inbCard(i,ents[i.key],v)).join('')||'<div class="empty">Мастер не отметил выполненных работ</div>'}
  ${skipped.length?'<h2>Пропущено мастером:</h2>'+skipped.map(i=>`<div class="meta">${nm(i.name)}${(ents[i.key].note?' — <span class="u">'+esc(ents[i.key].note)+'</span>':'')}</div>`).join(''):''}
  <div class="btnr" style="margin-top:14px"><button class="p" id="inbAccept">Принять выбранные и закрыть ссылку</button><button id="inbReopen">Вернуть мастеру отклонённое</button><button id="inbClose">Закрыть ссылку без принятия</button></div>`;
}
async function inbDecide(action){
  const {c,v}=INB,ents=c.entries||{},items=(c.snapshot||{}).items||[],acc=[],rej={};
  const val=(k,f)=>{const el=document.querySelector(`[data-ib="${k}|${f}"]`);return el?el.value:''};
  const todo=items.filter(i=>(ents[i.key]||{}).state==='done'&&(ents[i.key]||{}).review!=='accepted');
  if(action==='reopen'&&!todo.some(i=>!$('ia_'+i.key).checked))return toast('Нет отклонённых позиций',1);
  todo.forEach(i=>{
    const key=i.key,e=ents[key],on=$('ia_'+key).checked;
    if(!on){if(action!=='close')rej[key]=val(key,'rej');return}
    if(action==='close')return;
    const km=val(key,'km')===''?v.odo:+val(key,'km'),x={};
    (i.ex||[]).forEach(q=>{const t=val(key,'x_'+q.k).trim();if(t)x[q.k]=t});
    let it=v.items.find(z=>z.id===key);
    if(!it){it={id:uid(),cat:i.cat||'Прочее',name:i.name,km:0,mo:0,lastKm:null,lastDate:null,note:'',hist:[],checks:[]};v.items.push(it)}
    it.hist=H(it).slice();
    it.hist.push({d:val(key,'date')||today(),km,cost:val(key,'cost')===''?null:+val(key,'cost'),note:val(key,'note').trim(),x,ph:(e.ph||[]).slice()});
    it.hist.sort((a,b)=>(a.d||'').localeCompare(b.d||''));relast(it);it.checks=[];
    if(km>v.odo)setReading(v,today(),km);
    acc.push(key);
  });
  try{
    if(acc.length)save();
    await api('checklist/'+c.id+'/decide','POST',{accepted:acc,rejected:rej,action:action==='reopen'?'reopen':action==='close'?'close':'accept'});
    toast(action==='reopen'?'Возвращено мастеру':action==='close'?'Ссылка закрыта':'Записи приняты');
    await refreshInbox();INB=null;view='veh';tab='parts';render();
  }catch(e){toast(e.message,1)}
}
function linksDialog(v){
  const l=INBOX.filter(c=>c.vehicleId===v.id).slice(0,8),sl={open:'ждёт мастера',done:'ответ получен',accepted:'принято',closed:'закрыта'};
  if(!l.length)return dialog('Ссылки для мастера',[],()=>{},{ok:'Понятно',lead:'Ссылок пока нет. Они создаются при печати чек-листа с QR-кодом.'});
  dialog('Ссылки для мастера',l.map((c,i)=>({n:'a'+i,l:`${dfmt(String(c.created).slice(0,10))}: ${sl[c.status]||c.status} (${c.done}/${c.total})`,w:1,opts:[['','—'],...(c.status==='open'?[['edit','Изменить список']]:[]),...(c.status==='done'?[['review','Открыть ответ мастера']]:[]),...(c.status==='open'||c.status==='done'?[['close','Закрыть ссылку']]:[])],v:''})),
  x=>{l.forEach((c,i)=>{const a=x['a'+i];
    if(a==='close')api('checklist/'+c.id+'/decide','POST',{action:'close'}).then(refreshInbox).then(()=>render()).catch(e=>toast(e.message,1));
    if(a==='review')setTimeout(()=>openInbox(c.id),50);if(a==='edit')setTimeout(()=>editSheet(c.id),50)})});
}
async function adminDialog(){
  let s;try{s=await api('admin/settings')}catch(e){return toast(e.message,1)}
  dialog('Публичный адрес и доступ',[
    {n:'url',l:'Публичный адрес приложения',w:1,v:s.publicUrl,p:'https://auto.example.com'},
    {n:'redir',l:'Перенаправлять с локального адреса на публичный',w:1,opts:[['0','Выключено'],['1','Включено']],v:s.redirect?'1':'0'},
    {n:'reg',l:'Регистрация новых пользователей',w:1,opts:[['0','Закрыта'],['1','Открыта']],v:s.regOpen?'1':'0'}],
  x=>{
    const body={publicUrl:x.url.trim(),redirect:x.redir==='1',regOpen:x.reg==='1'};
    api('admin/settings','PUT',body).then(async r=>{ST.publicUrl=r.publicUrl;ST.redirect=body.redirect&&!!r.publicUrl;toast('Сохранено');
      if(r.publicUrl&&!(await reachable(r.publicUrl)))sys('Адрес сохранён, но сейчас не открывается. Проверьте туннель.',1)}).catch(e=>toast(e.message,1));
  },{lead:'Этот адрес попадает в QR-коды чек-листов. Если поменяете домен, укажите новый: старые напечатанные QR перестанут работать. Чтобы открыть приложение локально без перенаправления, добавьте ?local=1 к адресу.'});
}
const PUSH_DAYS=[['1,4','Пн и Чт'],['1','Только понедельник'],['1,3,5','Пн, Ср, Пт'],['1,2,3,4,5','Будни'],['0,1,2,3,4,5,6','Каждый день']];
const b64=x=>{const p='='.repeat((4-x.length%4)%4),r=atob((x+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
async function pushEnable(){
  if(!('serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window)){toast('Уведомления недоступны на этом устройстве',1);return false}
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){toast('Разрешение на уведомления не выдано',1);return false}
  try{
    const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,j)=>setTimeout(()=>j(new Error('sw')),6000))]),k=await api('push/key');
    if(!k.enabled){sys('На сервере не установлен web-push. Перезапустите приложение.',1);return false}
    const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(k.publicKey)});
    await api('push/subscribe','POST',{subscription:sub.toJSON(),tz:Intl.DateTimeFormat().resolvedOptions().timeZone});
    return true;
  }catch(e){sys(e.message==='sw'?'Service worker не запущен. Откройте сайт по https-адресу.':e.message,1);return false}
}
async function pushDisable(){
  try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
    if(sub){await api('push/unsubscribe','POST',{endpoint:sub.endpoint});await sub.unsubscribe()}toast('Отключено на этом устройстве')}catch(e){toast(e.message,1)}
}
async function adminItems(){
  let list;try{list=await api('admin/items')}catch(e){return toast(e.message,1)}
  const cats=[...new Set(Object.values(TPL).flatMap(o=>Object.keys(o)).concat(['Прочее']))];
  dialog('Пункты для транспорта',[
    {n:'vtype',l:'Тип транспорта',w:1,opts:TYPES,v:'moto'},
    {n:'cat',l:'Категория',w:1,opts:cats.map(c=>[c,c]),v:'Прочее'},
    {n:'n_ru',l:'Название (русский)',w:1,v:''},{n:'n_en',l:'Название (English)',w:1,v:''},
    {n:'n_uk',l:'Название (українська)',w:1,v:''},{n:'n_ja',l:'Название (日本語)',w:1,v:''},
    {n:'km',l:'Интервал, км (0 — нет)',t:'number',v:0},{n:'mo',l:'Интервал, мес. (0 — нет)',t:'number',v:0},
    {sep:'Уже добавленные: скрыть или вернуть'},
    {n:'act',l:'Пункт',w:1,opts:[['','—'],...list.map(i=>[i.id+'|'+(i.archived?'show':'hide'),((TYPES.find(t=>t[0]===i.vtype)||[0,i.vtype])[1])+': '+i.names.ru+(i.archived?' (скрыт)':'')])],v:''}],
  x=>{
    const ru=(x.n_ru||'').trim();
    if(!ru&&!x.act)return 'Укажите название на русском или выберите пункт';
    (async()=>{
      try{
        if(ru)await api('admin/items','POST',{vtype:x.vtype,cat:x.cat,names:{ru,en:x.n_en,uk:x.n_uk,ja:x.n_ja},km:+x.km||0,mo:+x.mo||0});
        if(x.act){const [id,a]=x.act.split('|');await api('admin/items/'+id,'POST',{archived:a==='hide'})}
        await loadCatalog();await loadState();toast('Сохранено');
      }catch(e){toast(e.message,1)}
    })();
  },{lead:'Пункт появится у всех пользователей этого типа: у уже добавленных транспортов и у новых. Название заполните на всех языках сайта; пустые языки возьмут русское.'});
}
async function pushDialog(){
  let p;try{p=await api('push/prefs')}catch(e){return toast(e.message,1)}
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),sa=isStandalone();
  const wd=[['1','Пн'],['2','Вт'],['3','Ср'],['4','Чт'],['5','Пт'],['6','Сб'],['0','Вс']];
  const md=Array.from({length:31},(_,i)=>[String(i+1),String(i+1)]);
  dialog('Уведомления',[
    {n:'on',l:'Уведомления',w:1,opts:[['1','Включены'],['0','Выключены']],v:p.on?'1':'0'},
    {n:'mode',l:'Как часто',w:1,opts:[['weekly','Каждую неделю'],['monthly','Раз в месяц']],v:p.mode||'weekly'},
    {n:'days',l:'Каждую неделю: в какие дни',multi:wd,v:p.days||'1,4'},
    {n:'mdays',l:'Раз в месяц: до 4 раз, числа месяца (приходит, только если деталь просрочена)',multi:md,v:p.mdays||''},
    {n:'hour',l:'Час отправки',w:1,opts:Array.from({length:17},(_,i)=>[String(i+6),(i+6)+':00']),v:String(p.hour)},
    {n:'act',l:'Это устройство',w:1,opts:[['','Оставить как есть'],['on','Включить уведомления здесь'],['test','Отправить тестовое уведомление'],['off','Отключить здесь']],v:''}],
  x=>{
    const mcount=x.mdays?x.mdays.split(',').length:0;
    if(x.mode==='monthly'&&(!mcount||mcount>4))return 'Выберите от 1 до 4 чисел месяца';
    if(x.mode!=='monthly'&&!x.days)return 'Выберите хотя бы один день недели';
    api('push/prefs','PUT',{on:x.on==='1',mode:x.mode,days:x.days,mdays:x.mdays,hour:+x.hour,tz:Intl.DateTimeFormat().resolvedOptions().timeZone}).catch(e=>sys(e.message,1));
    if(x.act==='on')pushEnable().then(ok=>ok&&toast('Уведомления включены на этом устройстве'));
    if(x.act==='test')api('push/test','POST').then(r=>toast(r.sent?'Тест отправлен':'Нет устройств с уведомлениями. Сначала включите их здесь.',!r.sent)).catch(e=>toast(e.message,1));
    if(x.act==='off')pushDisable();
  },{lead:'Выберите, как часто напоминать: каждую неделю в выбранные дни или раз в месяц в выбранные числа. Страховка и техосмотр приходят отдельно, по своему графику. Устройств с уведомлениями: '+p.devices+'.'+(ios&&!sa?' На iPhone сначала установите сайт на экран «Домой» и откройте его оттуда.':'')});
}
const QR_ICON='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm11-2h2v2h-2zm-2 2h2v2h-2zm4 0h2v4h-4v-2h2zm-4 4h2v2h-2z"/></svg>';
function plate(r,k){
  const head=r.kind==='add'?'Мастер запросил дополнительную работу':'Мастер отменил работу';
  return `<button class="rq ${k}" data-reqs="1">${head}: «${esc(r.name)}»${r.vehicleName?' · '+esc(r.vehicleName):''}${k==='free'?' (бесплатно)':''}</button>`;
}
function renderReqBar(){
  const el=$('reqbar');if(!el)return;
  if(!ME||!REQS.length){el.innerHTML='';return}
  el.innerHTML=[...REQS.filter(r=>r.price>0).map(r=>plate(r,'paid')),...REQS.filter(r=>!(r.price>0)).map(r=>plate(r,'free'))].join('');
}
function requestsDialog(){
  if(!REQS.length)return toast('Запросов нет');
  dialog('Запросы мастера',[
    ...REQS.map(r=>({n:'q'+r.id,l:`${r.vehicleName}: ${r.kind==='add'?'добавить':'убрать'} «${r.name}»${r.price>0?' — '+r.price:' (бесплатно)'}${r.note?'. '+r.note:''}`,w:1,opts:[['','Ждёт'],['accept','Принять'],['reject','Отклонить']],v:''})),
    {n:'nt',l:'Комментарий для мастера (необязательно)',w:1,v:''}],
  x=>{(async()=>{try{
      for(const r of REQS){const a=x['q'+r.id];if(a)await api('requests/'+r.id,'POST',{action:a,ownerNote:x.nt||''})}
      await refreshInbox();renderReqBar();toast('Готово');
    }catch(e){toast(e.message,1)}})()},
  {lead:'Пункт, который вы не приняли, мастер не выполняет. Остальные работы он продолжает по списку.'});
}
async function editSheet(cid){
  try{
    const c=await api('checklist/'+cid),items=(c.snapshot.items||[]);
    const cats=[...new Set(Object.values(TPL).flatMap(o=>Object.keys(o)).concat(['Прочее']))];
    dialog('Изменить открытый лист',[
      {n:'rm',l:'Убрать позицию',w:1,opts:[['','—'],...items.map(i=>[i.key,trName(i.name,LANG)])],v:''},
      {n:'an',l:'Добавить позицию: название',w:1,v:''},
      {n:'ac',l:'Категория',w:1,opts:cats.map(x=>[x,x]),v:'Прочее'}],
    x=>{(async()=>{try{
        if(x.rm)await api('checklist/'+cid+'/edit','POST',{remove:x.rm});
        if(x.an.trim())await api('checklist/'+cid+'/edit','POST',{add:{name:x.an.trim(),cat:x.ac}});
        await refreshInbox();renderReqBar();toast('Лист изменён');
      }catch(e){toast(e.message,1)}})()},
    {lead:'Пока мастер не нажал «Сделано», вы можете менять список сами. После этого список фиксируется.'});
  }catch(e){toast(e.message,1)}
}
function vehDetailsDialog(v){
  dialog('Данные для мастера',[
    {n:'plate',l:'Госномер (мастер увидит после ввода PIN)',w:1,v:v.plate||''},
    {n:'frame',l:'Номер рамы (мастер увидит после ввода PIN)',w:1,v:v.frame||''},
    {n:'eng',l:'Объём двигателя, см³',t:'number',v:v.eng||''},
    {n:'tiLast',l:'Техосмотр пройден: дата',t:'date',v:v.tiLast||''}],
  x=>{v.plate=x.plate.trim();v.frame=x.frame.trim();v.eng=x.eng===''?null:+x.eng;v.tiLast=x.tiLast||'';save();render();toast('Сохранено')},
  {lead:'Страховку и срок техосмотра задавайте в карточках выше. Эти данные нужны только мастеру и не попадают в QR-код.'});
}
const QR_FONT='"Lucida Grande","Lucida Sans Unicode","Helvetica Neue",Helvetica,Arial,"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic",Meiryo,sans-serif';
function qrWrap(g,t,max){
  const sp=/\s/.test(t),parts=sp?t.split(/\s+/):[...t],out=[];let line='';
  for(const w of parts){const x=line?(sp?line+' '+w:line+w):w;if(line&&g.measureText(x).width>max){out.push(line);line=w}else line=x}
  if(line)out.push(line);return out;
}
// карточка QR как картинка: рамка, QR слева, текст и PIN справа (отрисовка в 2x для чёткости)
function qrCanvas(url,pin){
  const K=2,W=940,H=310,q=QR.matrix(url),n=q.length,c=CK[LANG]||CK.ru,tx=272,maxW=W-tx-48;
  const cv=document.createElement('canvas');cv.width=W*K;cv.height=H*K;
  const g=cv.getContext('2d');g.scale(K,K);g.fillStyle='#fff';g.fillRect(0,0,W,H);
  g.strokeStyle='#9a9a9a';g.lineWidth=2;
  const x0=18,y0=16,w0=W-36,h0=H-32,r=22;
  g.beginPath();g.moveTo(x0+r,y0);g.arcTo(x0+w0,y0,x0+w0,y0+h0,r);g.arcTo(x0+w0,y0+h0,x0,y0+h0,r);g.arcTo(x0,y0+h0,x0,y0,r);g.arcTo(x0,y0,x0+w0,y0,r);g.closePath();g.stroke();
  const cell=Math.floor(172/n),qs=cell*n,ox=62+Math.floor((172-qs)/2),oy=Math.floor((H-qs)/2);
  g.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q[y][x])g.fillRect(ox+x*cell,oy+y*cell,cell,cell);
  g.fillStyle='#111';g.textBaseline='alphabetic';
  let fs=26,lines;
  for(;;){g.font='bold '+fs+'px '+QR_FONT;lines=[...qrWrap(g,c.qrTitle,maxW),...qrWrap(g,c.qrHint,maxW)];if(lines.length<=3||fs<=18)break;fs-=2}
  lines.forEach((t,i)=>g.fillText(t,tx,76+i*Math.round(fs*1.38)));
  g.font='bold 24px '+QR_FONT;const lab=c.pin+':';g.fillText(lab,tx,214);
  const lx=tx+g.measureText(lab).width+14;g.font='bold 54px Georgia,"Times New Roman",serif';
  [...String(pin)].forEach((d,i)=>g.fillText(d,lx+i*46,214));
  let us=18;const u=url.replace(/^https?:\/\//,'');
  for(;us>11;us--){g.font='bold '+us+'px '+QR_FONT;if(g.measureText(u).width<=maxW)break}
  g.fillStyle='#444';g.fillText(u,tx,256);
  return cv;
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
async function qrSheet(v){
  if(!ST.publicUrl)return noPublicAddress();
  try{
    if(!(await reachable(ST.publicUrl)))toast('Публичный адрес сейчас не отвечает: мастер не сможет открыть ссылку',1);
    RL=LANG;RMODE='check';renderCheck(v);
    const snapshot={vehicle:{name:v.name,type:v.type,odo:v.odo,unit:WATER.has(v.type)?'h':(v.unit||'km'),cc:v.cc},note:'',date:today(),items:CKSNAP};
    if(!snapshot.items.length)return toast('Нет позиций для листа',1);
    const r=await api('checklist','POST',{vehicleId:v.id,lang:LANG,snapshot});
    const url=(r.publicUrl||ST.publicUrl)+'/m/'+r.token;
    const nm0=String(v.name).replace(/[\\\/:*?"<>|\s]+/g,'-').replace(/^-+|-+$/g,'')||'sheet';
    qrCanvas(url,r.pin).toBlob(b=>{if(b){download(b,'qr-'+nm0+'.png');toast('Лист создан, предыдущий открытый лист этого транспорта закрыт.')}else toast('Не удалось создать картинку',1)},'image/png');
  }catch(e){toast(e.message,1)}
}
let ADMIN=null,AUSERS=null,ADMIN_TAB='overview',AFILTER={q:'',f:'all'},AUID=null,PROF=null,AVA='';
const MOOD_EMO=['😞','😐','😊'];
const fmtTime=d=>{try{return new Date(String(d).replace(' ','T')+'Z').toLocaleString(LOC_NOW(),{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'UTC'})}catch(e){return ''}};
const LOC_NOW=()=>({ru:'ru-RU',en:'en-GB',uk:'uk-UA',ja:'ja-JP'})[LANG]||'en-GB';
function chatHtml(list,inputId,btnId,extra){
  const bubbles=list.map(m=>`<div class="bub ${m.admin?'in':'out'}"><div class="bt">${esc(m.body)}</div><small>${fmtTime(m.created)}</small></div>`).join('')||'<div class="meta">Переписки пока нет. Напишите, что нужно: ответим здесь.</div>';
  return `<div class="chat">${bubbles}</div><div class="panel form"><label class="w"><textarea id="${inputId}" rows="2" maxlength="2000" placeholder="Сообщение"></textarea></label><div class="w btnr">${extra||''}<button class="p" id="${btnId}">Отправить</button></div></div>`;
}
function threadsHtml(list){
  return (list.length?list.map(t=>`<button class="ucard tcard" data-athread="${t.userId}"><div class="uh"><div><b class="u">${esc(t.login)}</b>${t.unread?` <span class="badge bad">новых: ${t.unread}</span>`:''}<small>${t.count} сообщ. · ${fmtTime(t.last)}</small></div><span>›</span></div></button>`).join(''):'<div class="empty">Переписок пока нет</div>');
}
async function renderAdminThread(uid){
  if(!(ME&&ME.admin)){view='home';return render()}
  view='adminThread';AUID=uid;
  $('main').innerHTML=`<div class="top"><button class="tab" data-atab="support">← Обращения</button><h1>Переписка</h1></div><div class="empty">Загрузка…</div>`;
  try{
    const d=await api('admin/threads/'+uid);
    $('main').innerHTML=`<div class="top"><button class="tab" data-atab="support">← Обращения</button><h1 class="u">${esc(d.login)}</h1></div>
    ${chatHtml(d.messages,'thrReply','thrSend',`<button id="thrClose">Закрыть обращение</button>`)}`;
  }catch(e){toast(e.message,1);renderAdmin('support')}
}
function noPublicAddress(){toast('QR не создан: не задан публичный адрес приложения. Его задаёт администратор в Админ-панели → Публичный адрес.',1)}
async function adminAct(path,method='POST',body){
  try{await api(path,method,body);toast('Сохранено');await renderAdmin()}catch(e){toast(e.message,1)}
}
const ADM_TABS=[['overview','Сводка'],['settings','Настройки'],['users','Пользователи'],['support','Обращения'],['log','Журнал']];
async function renderAdmin(tab){
  if(!(ME&&ME.admin)){view='home';return render()}
  if(tab)ADMIN_TAB=tab;
  view='admin';AUID=null;
  $('main').innerHTML=`<div class="top"><button id="admBack">← Назад</button><h1>Админ-панель</h1></div>
  <div class="tabs">${ADM_TABS.map(([k,n])=>`<button class="tab ${ADMIN_TAB===k?'on':''}" data-atab="${k}">${n}</button>`).join('')}</div><div id="admBody"><div class="empty">Загрузка…</div></div>`;
  const body=$('admBody');
  try{
    if(ADMIN_TAB==='overview'){const o=await api('admin/overview');body.innerHTML=`<div class="astat">${[[o.users,'пользователей'],[o.vehicles,'транспорта'],[o.openSheets,'открытых листов'],[o.pendingRequests,'запросов мастера'],[o.supportNew,'новых обращений'],[o.ratings,'оценок мастерских'],[o.blocked,'заблокировано']].map(([n,t])=>`<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>`}
    if(ADMIN_TAB==='settings'){const l=await api('admin/limits');body.innerHTML=admSettingsHtml(l)}
    if(ADMIN_TAB==='users'){AUSERS=await api('admin/users');ADMIN=AUSERS;body.innerHTML=usersHtml()}
    if(ADMIN_TAB==='support'){const l=await api('admin/threads');body.innerHTML=threadsHtml(l)}
    if(ADMIN_TAB==='log'){const l=await api('admin/log');body.innerHTML=logHtml(l)}
  }catch(e){body.innerHTML=`<div class="empty">${esc(e.message)}</div>`}
}
function admSettingsHtml(l){
  return `<div class="panel form"><h2 class="w">Ограничения сообщений в поддержку</h2>
  <label>Сообщений в сутки<input id="lPerDay" type="number" min="0" value="${l.perDay}"></label>
  <label>Интервал между сообщениями, мин<input id="lGap" type="number" min="0" value="${l.gap}"></label>
  <label class="w">Открытых обращений одновременно<input id="lOpen" type="number" min="0" value="${l.open}"></label>
  <h2 class="w">Оценки мастерских</h2>
  <label class="w">Оценки<select id="lRate"><option value="1" ${l.ratingsOn?'selected':''}>Включены</option><option value="0" ${!l.ratingsOn?'selected':''}>Выключены</option></select></label>
  <label class="w">Минимум символов в комментарии (0 — не нужен)<input id="lMin" type="number" min="0" value="${l.minComment}"></label>
  <div class="w"><button class="p" data-lsave="1">Сохранить</button></div></div>
  <h2>Сайт</h2><div class="panel"><button id="dbBtn">Подключение к базе</button><button id="admBtn">Публичный адрес и доступ</button><button id="admItemsBtn">Пункты для транспорта</button></div>`;
}
function usersList(){
  const q=AFILTER.q.trim().toLowerCase();
  const list=AUSERS.users.filter(u=>(!q||u.login.toLowerCase().includes(q)||(u.displayName||'').toLowerCase().includes(q))&&
    (AFILTER.f==='all'||(AFILTER.f==='admins'&&u.admin)||(AFILTER.f==='blocked'&&u.blocked)||(AFILTER.f==='novehicle'&&!u.vehicles.length)||
     (AFILTER.f==='inactive'&&(!u.lastLogin||Date.now()-Date.parse(u.lastLogin)>30*864e5))));
  return list.map(u=>`<div class="ucard ${u.blocked?'blk':''}"><div class="uh"><div><b class="u">${esc(u.login)}</b>${u.admin?' <span class="badge ok">админ</span>':''}${u.blocked?' <span class="badge bad">заблокирован</span>':''}<small>${u.lang?u.lang.toUpperCase():'—'} · транспорта: ${u.vehicles.length} · вход: ${u.lastLogin?dfmt(String(u.lastLogin).slice(0,10)):'никогда'}</small></div><span class="btnr"><button data-udetail="${u.id}">Открыть</button><button data-uedit="${u.id}">Изменить</button></span></div></div>`).join('')||'<div class="empty">Никого не найдено</div>';
}
function usersHtml(){
  return `<div class="panel"><input id="uSearch" placeholder="Поиск по логину или имени" value="${esc(AFILTER.q)}"><select id="uFilter">${[['all','Все'],['admins','Администраторы'],['blocked','Заблокированные'],['novehicle','Без транспорта'],['inactive','Не заходили 30 дней']].map(([k,n])=>`<option value="${k}" ${AFILTER.f===k?'selected':''}>${n}</option>`).join('')}</select></div><div class="ulist" id="uList">${usersList()}</div>`;
}
function supAdminHtml(list){
  return (list.length?list.map(m=>`<div class="card"><div class="hd"><b>${esc(m.subject)}</b><span class="st ${m.status==='new'?'wait':m.status==='closed'?'no':'ok'}">${esc(m.status)}</span></div>
    <small>${esc(m.login)} · ${dfmt(String(m.created_at).slice(0,10))}</small><div class="why">${esc(m.body)}</div>
    <div class="row"><button data-asup="${m.id}|read">Прочитано</button><button data-asup="${m.id}|closed">Закрыть</button><button data-asup="${m.id}|new">Вернуть как новое</button></div></div>`).join(''):'<div class="empty">Обращений нет</div>');
}
function logHtml(list){
  return list.map(x=>`<div class="pr"><span><b>${esc(x.login||'—')}</b> · ${esc(x.action)}</span><small>${esc(x.target)} · ${dfmt(String(x.created_at).slice(0,10))}</small></div>`).join('')||'<div class="empty">Журнал пуст</div>';
}
async function renderAdminUser(id){
  if(!(ME&&ME.admin)){view='home';return render()}
  view='adminUser';AUID=id;
  $('main').innerHTML=`<div class="top"><button class="tab" data-atab="users">← Пользователи</button><h1>Пользователь</h1></div><div class="empty">Загрузка…</div>`;
  try{
    const d=await api('admin/users/'+id+'/detail'),u=d.user;
    $('main').innerHTML=`<div class="top"><button class="tab" data-atab="users">← Пользователи</button><h1 class="u">${esc(u.login)}</h1></div>
    <div class="pcard"><div class="av av-c${(u.id%8)+1}">${esc(u.login.slice(0,2).toUpperCase())}</div><div class="pinfo"><b class="u">${esc(u.displayName||u.login)}</b>
    <small>${u.admin?'администратор · ':''}${u.blocked?'заблокирован · ':''}с ${dfmt(String(u.created).slice(0,10))} · вход: ${u.lastLogin?dfmt(String(u.lastLogin).slice(0,10)):'никогда'}</small>
    <small>Открытых листов: ${d.openSheets}</small></div></div>
    <div class="row" style="margin:8px 0 14px"><button data-uedit="${u.id}">Изменить</button><button data-ublock="${u.id}|${u.blocked?'0':'1'}">${u.blocked?'Разблокировать':'Заблокировать'}</button></div>
    <h2>Транспорт</h2>${d.vehicles.map(v=>`<div class="avh"><span><b class="u">${esc(v.name)}</b> <small>${(TYPES.find(t=>t[0]===v.type)||[0,''])[1]}, ${fmt(v.odo)} ${v.unit==='mi'?'миль':(WATER.has(v.type)?'ч':'км')}</small></span><button data-vdel="${v.id}" class="danger">Удалить</button></div>`).join('')||'<div class="meta">Транспорта нет</div>'}
    <h2>Оценки мастерских</h2>${d.ratings.map(r=>`<div class="pr"><span>${MOOD_EMO[r.mood-1]} <span class="u">${esc(r.shop_link)}</span></span><small>${esc(r.comment||'')}</small></div>`).join('')||'<div class="meta">Оценок нет</div>'}
    <h2>Обращения</h2>${d.support.map(m=>`<div class="card"><div class="hd"><b>${esc(m.subject)}</b><span class="st">${esc(m.status)}</span></div><div class="why">${esc(m.body)}</div><div class="row"><button data-asup="${m.id}|read">Прочитано</button><button data-asup="${m.id}|closed">Закрыть</button></div></div>`).join('')||'<div class="meta">Обращений нет</div>'}`;
  }catch(e){toast(e.message,1);renderAdmin('users')}
}
function userDialog(u){
  dialog('Пользователь: '+u.login,[
    {n:'login',l:'Логин',w:1,v:u.login},
    {n:'name',l:'Имя для показа',w:1,v:u.displayName||''},
    {n:'lang',l:'Язык интерфейса',w:1,opts:[['','—'],...LANGS.map(l=>[l[0],l[1]])],v:u.lang||''},
    {n:'admin',l:'Права',w:1,opts:[['0','Обычный пользователь'],['1','Администратор']],v:u.admin?'1':'0'},
    {n:'password',l:'Новый пароль (необязательно, минимум 6 символов)',w:1,v:''},
    {sep:'Опасная зона'},
    {n:'del',l:'Удалить пользователя и весь его транспорт',w:1,opts:[['','Не удалять'],['1','Удалить пользователя']],v:''}],
  x=>{
    if(x.del==='1'){
      if(u.id===ME.id)return 'Нельзя удалить самого себя';
      if(!confirm('Удалить «'+u.login+'» и весь его транспорт? Это нельзя отменить.'))return;
      adminAct('admin/users/'+u.id+'/delete');return;
    }
    const body={},login=x.login.trim();
    if(login&&login!==u.login)body.login=login;
    if(x.name!==(u.displayName||''))body.displayName=x.name.trim();
    if(x.lang!==(u.lang||''))body.lang=x.lang;
    if((x.admin==='1')!==u.admin)body.admin=x.admin==='1';
    if(x.password)body.password=x.password;
    if(Object.keys(body).length)adminAct('admin/users/'+u.id,'POST',body);
  },{lead:'Изменения сразу применяются. При смене пароля пользователь выйдет из всех устройств.'});
}
// ---- профиль ----
async function loadRatings(){try{RATE=await api('ratings')}catch(e){}}
async function renderProfile(){
  if(!ME)return;
  view='profile';
  $('main').innerHTML=`<div class="top"><button id="profBack">← Назад</button><h1>Профиль</h1></div><div class="empty">Загрузка…</div>`;
  try{PROF=await api('profile')}catch(e){toast(e.message,1);view='home';return render()}
  let THREAD=[];try{THREAD=await api('support/thread')}catch(e){}
  const p=PROF,init=(p.displayName||p.login||'?').trim().slice(0,2).toUpperCase(),col=p.avatar||'c1';
  const rateCard=x=>`<div class="card"><div class="hd"><b class="u">${esc(x.vehicle)}</b><small>${dfmt(String(x.date).slice(0,10))}</small></div><small class="u">${esc(x.link)}</small>
    <div class="smile">${[1,2,3].map(m=>`<button data-rate="${x.checklistId}|${m}">${MOOD_EMO[m-1]}</button>`).join('')}</div>
    <textarea data-rcomm="${x.checklistId}" rows="2" placeholder="Комментарий (необязательно)"></textarea></div>`;
  const supRow=m=>`<div class="card"><div class="hd"><b>${esc(m.subject)}</b><span class="st ${m.status==='new'?'wait':m.status==='closed'?'no':'ok'}">${esc(({new:'отправлено',read:'прочитано',closed:'закрыто'})[m.status]||m.status)}</span></div><div class="why">${esc(m.body)}</div></div>`;
  $('main').innerHTML=`<div class="top"><button id="profBack">← Назад</button><h1>Профиль</h1></div>
  <div class="pcard"><div class="av av-${col}">${esc(init)}</div><div class="pinfo"><b class="u">${esc(p.displayName||p.login)}</b>
  <small>@${esc(p.login)} · с ${dfmt(String(p.created).slice(0,10))}${p.lastLogin?' · вход: '+dfmt(String(p.lastLogin).slice(0,10)):''}</small><small>Транспорта: ${p.vehicles}</small></div></div>
  <h2>Внешний вид</h2>
  <div class="panel"><label>Имя для показа<input id="pName" maxlength="60" value="${esc(p.displayName)}"></label>
    <div class="avpick">${['c1','c2','c3','c4','c5','c6','c7','c8'].map(c=>`<button class="av av-${c} ${c===col?'sel':''}" data-avatar="${c}">${esc(init)}</button>`).join('')}</div>
    <button class="p" id="profSave">Сохранить профиль</button></div>
  ${RATE.pending&&RATE.pending.length?`<h2>Оцените мастерскую</h2>${RATE.pending.map(rateCard).join('')}`:''}
  <h2>Мои оценки</h2>${p.ratings.length?p.ratings.map(r=>`<div class="pr"><span>${MOOD_EMO[r.mood-1]} <span class="u">${esc(r.vehicle)}</span></span><small class="u">${esc(r.shop_link)}</small>${r.comment?`<div class="meta">${esc(r.comment)}</div>`:''}</div>`).join(''):'<div class="meta">Оценок пока нет.</div>'}
  ${p.shops.length?`<h2>Средняя оценка по адресам</h2>${p.shops.map(x=>`<div class="pr"><span class="u">${esc(x.link||'—')}</span><b>${MOOD_EMO[Math.round(x.avg)-1]} ${x.avg}</b><small>оценок: ${x.n}</small></div>`).join('')}`:''}
  <h2>Поддержка</h2>${chatHtml(THREAD,'supBody','supSend')}
  <h2>Иконка приложения</h2><div id="iconSettings"></div>
  <h2>Настройки аккаунта</h2>${accPanel()}`;
  if(window.IconSettings)IconSettings.mount(document.getElementById('iconSettings'));
}
function convertUnit(v,to){
  const f=to==='mi'?0.621371:1.609344,c=n=>n==null?n:Math.round(n*f),r100=n=>n?Math.max(100,Math.round(n*f/100)*100):0;
  v.buyKm=c(v.buyKm);v.off=c(v.off||0);
  (v.log||[]).forEach(e=>e.odo=c(e.odo));if(v.log&&v.log.length)recalc(v);else v.odo=c(v.odo);
  (v.panels||[]).forEach(p=>{p.old=c(p.old);p.nw=c(p.nw);p.at=c(p.at)});
  v.items.forEach(it=>{it.km=r100(it.km);if(it.lastKm!=null)it.lastKm=c(it.lastKm);(it.hist||[]).forEach(h=>{if(h.km!=null)h.km=c(h.km)});(it.checks||[]).forEach(k=>{k.km=c(k.km);k.ak=r100(k.ak)})});
  v.unit=to;
}
function panelDialog(v){
  const shown=v.odo-(v.off||0);
  dialog('Замена приборной панели',[
    {n:'date',l:'Дата замены',t:'date',v:today()},
    {n:'old',l:'Последнее показание старой панели, км',t:'number',v:shown},
    {n:'nw',l:'Показание новой панели сейчас, км',t:'number',v:0},
    {n:'note',l:'Заметка',w:1}],
  x=>{
    const d=x.date||today(),old=+x.old,nw=+x.nw||0,off=v.off||0;
    if(x.old===''||old<0)return 'Укажите последнее показание старой панели';
    const trueOld=old+off;
    if(trueOld>v.odo){const r=setReading(v,d,trueOld);if(r)return r}
    else if(trueOld<v.odo)return `Показание старой панели меньше записанного (${fmt(shown)} км). Проверьте число.`;
    v.off=trueOld-nw;v.panels=v.panels||[];v.panels.push({d,old,nw,at:trueOld,note:x.note.trim()});
    save();render();toast(`Готово. Общий пробег ${fmt(v.odo)} км продолжит считаться по новой панели`);
  },{lead:'Если новая панель показывает 0 или другое число, приложение запомнит разницу: общий пробег и сроки замен расходников не собьются.'});
}
function dayDialog(v){
  dialog('Суточный пробег',[
    {n:'date',l:'Дата',t:'date',v:today()},{n:'km',l:'Проехал за день, км',t:'number',w:1}],
    x=>{const d=x.date||today(),r=addTrip(v,d,+x.km);if(r)return r;save();render();toast(`Записано: +${fmt(+x.km)} км, ${dfmt(d)}, одометр ${fmt(v.odo)} км`)},
    {lead:'Сколько километров проехали за день. Показание одометра увеличится на это число. Несколько поездок за день складываются.'});
}
function planDialog(v,q){
  const isNew=!q;q=q||{};
  dialog(isNew?'Новый план':'План',[
    {n:'item',l:'Позиция из списка',w:1,opts:[['','— своя работа —'],...v.items.map(i=>[i.id,i.name])],v:q.itemId||''},
    {n:'title',l:'Название работы',w:1,v:q.title||''},
    {n:'url',l:'Ссылка на товар',w:1,v:q.url||''},
    {n:'price',l:'Ожидаемая цена',t:'number',w:1,v:q.price==null?'':q.price},
    {n:'note',l:'Заметка',w:1,v:q.note||''},
    ...(isNew?[]:[{n:'del',l:'Удалить план',w:1,opts:[['','Оставить'],['1','Удалить план']],v:''}])],
  x=>{
    if(x.del){v.plans=v.plans.filter(p=>p!==q);save();render();return}
    if(!x.item&&!x.title.trim())return 'Укажите название или выберите позицию';
    const o={id:q.id||uid(),itemId:x.item,title:x.title.trim(),url:x.url.trim(),price:x.price===''?null:+x.price,note:x.note.trim()};
    if(isNew)(v.plans=v.plans||[]).push(o);else Object.assign(q,o);
    save();render();
  });
}
function planDone(v,q){
  let it=q.itemId&&v.items.find(x=>x.id===q.itemId),isNew=false;
  if(!it){it={id:uid(),cat:'Прочее',name:q.title||'—',km:0,mo:0,lastKm:null,lastDate:null,note:'',hist:[],checks:[]};isNew=true}
  doneDialog(v,it,{planId:q.id,isNew,cost:q.price,note:[q.url,q.note].filter(Boolean).join(' ')});
}

document.addEventListener('click',async e=>{
  const t=e.target;
  if(t.closest('#lndSwitch')){AUTH_MODE=AUTH_MODE==='reg'?'login':'reg';renderAuthForm();return}
  if(t.closest('#lndGo')){submitAuth();return}
  const at=t.closest('[data-atab]');if(at){renderAdmin(at.dataset.atab);return}
  const ud=t.closest('[data-udetail]');if(ud){renderAdminUser(ud.dataset.udetail);return}
  const ue=t.closest('[data-uedit]');if(ue){const id=+ue.dataset.uedit,u=(AUSERS&&AUSERS.users.find(x=>x.id===id))||null;if(u){userDialog(u);return}
    try{const d=await api('admin/users/'+id+'/detail');userDialog(d.user)}catch(err){toast(err.message,1)};return}
  const vd=t.closest('[data-vdel]');if(vd){if(confirm('Удалить этот транспорт со всеми записями?')){try{await api('admin/vehicles/'+vd.dataset.vdel+'/delete','POST');toast('Удалено');AUID?renderAdminUser(AUID):renderAdmin('users')}catch(err){toast(err.message,1)}}return}
  const ub=t.closest('[data-ublock]');if(ub){const [id,val]=ub.dataset.ublock.split('|');if(val==='1'&&!confirm('Заблокировать пользователя? Он выйдет из всех устройств.'))return;try{await api('admin/users/'+id,'POST',{blocked:val==='1'});toast('Сохранено');renderAdminUser(id)}catch(err){toast(err.message,1)}return}
  const th=t.closest('[data-athread]');if(th){renderAdminThread(th.dataset.athread);return}
  if(t.closest('#thrSend')){const ta=$('thrReply'),txt=ta?ta.value.trim():'';if(!txt)return toast('Напишите ответ',1);try{await api('admin/threads/'+AUID+'/reply','POST',{body:txt});toast('Отправлено');renderAdminThread(AUID)}catch(err){toast(err.message,1)}return}
  if(t.closest('#thrClose')){if(!confirm('Закрыть обращение?'))return;try{await api('admin/threads/'+AUID+'/close','POST');toast('Закрыто');renderAdmin('support')}catch(err){toast(err.message,1)}return}
  const sp=t.closest('[data-asup]');if(sp){const [id,st]=sp.dataset.asup.split('|');try{await api('admin/support/'+id,'POST',{status:st});toast('Сохранено');AUID?renderAdminUser(AUID):renderAdmin('support')}catch(err){toast(err.message,1)}return}
  if(t.closest('[data-lsave]')){try{await api('admin/limits','PUT',{perDay:$('lPerDay').value,gap:$('lGap').value,open:$('lOpen').value,ratingsOn:$('lRate').value==='1',minComment:$('lMin').value});toast('Сохранено');renderAdmin('settings')}catch(err){toast(err.message,1)}return}
  const av=t.closest('[data-avatar]');if(av){document.querySelectorAll('[data-avatar]').forEach(x=>x.classList.toggle('sel',x===av));AVA=av.dataset.avatar;return}
  if(t.closest('#profSave')){try{await api('profile','POST',{displayName:$('pName').value.trim(),avatar:AVA||(PROF&&PROF.avatar)||'',lang:LANG});toast('Сохранено');renderProfile()}catch(err){toast(err.message,1)}return}
  const rt=t.closest('[data-rate]');if(rt){const [cid,m]=rt.dataset.rate.split('|'),ta=document.querySelector('[data-rcomm="'+cid+'"]');try{await api('ratings','POST',{checklistId:cid,mood:+m,comment:ta?ta.value:''});toast('Спасибо за оценку');await loadRatings();renderProfile()}catch(err){toast(err.message,1)}return}
  if(t.closest('#supSend')){try{await api('support','POST',{body:$('supBody').value.trim()});toast('Сообщение отправлено');renderProfile()}catch(err){toast(err.message,1)}return}
  if(t.closest('#profBack')){view='home';return render()}
  if(t.closest('#admBack')){view='home';return render()}

  const v=V();
  if(t.closest('#rClose')){document.body.classList.remove('rep');return}
  if(t.closest('#rPrint'))return RMODE==='check'&&RQR&&!RCKL?printChecklist():window.print();
  const rl=t.closest('[data-rl]');if(rl){RL=rl.dataset.rl;return renderReport()}
  if(t.closest('#repBtn')){RMODE='doc';RL=LANG;document.body.classList.add('rep');window.scrollTo(0,0);return renderReport()}
  if(t.closest('#chkBtn')){RMODE='check';RL=LANG;RCKL=null;RX=new Set();RADD=new Set();RCUS=[];document.body.classList.add('rep');window.scrollTo(0,0);return renderReport()}
  
  if(t.closest('#logout')){api('auth/logout','POST').catch(()=>{}).finally(()=>location.reload());return}
  if(t.closest('#admBack')){view='home';return render()}
  if(t.closest('#dbBtn'))return showSetup(null,true);
  if(t.closest('#installBtn'))return installApp();
  if(t.closest('#promoInst'))return installApp();
  if(t.closest('#promoPush'))return pushEnable().then(ok=>{if(ok)render()});
  if(t.closest('#promoOff')){try{localStorage.setItem('gt_promo_'+t.closest('#promoOff').dataset.off,'1')}catch(e){}return render()}
  if(t.closest('#accBtn')){view='profile';return render()}
  if(t.closest('#admSetBtn')){view='admin';return render()}
  if(t.closest('#admBtn'))return adminDialog();
  if(t.closest('#pushBtn'))return pushDialog();
  if(t.closest('#linksBtn')&&v)return linksDialog(v);
  const ib=t.closest('[data-inbox]');if(ib)return openInbox(ib.dataset.inbox);
  const lx=t.closest('[data-lbx]');if(lx)return lightbox(lx.dataset.lbx.split(','),0);
  if(t.closest('#inbBack')){INB=null;view='veh';tab='parts';return render()}
  if(t.closest('#inbAccept'))return inbDecide('accept');
  if(t.closest('#inbReopen'))return inbDecide('reopen');
  if(t.closest('#inbClose'))return inbDecide('close');
  const lb=t.closest('[data-lb]');if(lb){const el=$('lb'),ids=(el.dataset.ids||'').split(',');if(lb.dataset.lb==='0'){el.hidden=true;el.innerHTML=''}else lightbox(ids,(+el.dataset.i)+(+lb.dataset.lb));return}
  if(t.id==='lb'){t.hidden=true;t.innerHTML='';return}
  const qk=t.closest('[data-quick]');if(qk){S.cur=qk.dataset.quick;view='veh';tab='parts';save();render();return dayDialog(V())}
  const rx=t.closest('[data-rx]');if(rx){RX.add(rx.dataset.rx);RADD.delete(rx.dataset.rx);return renderReport()}
  const rxc=t.closest('[data-rxc]');if(rxc){RCUS=RCUS.filter(x=>x.id!==rxc.dataset.rxc);return renderReport()}
  if(t.closest('#rCusBtn')){const q=($('rCus').value||'').trim();if(q){RCUS.push({id:uid(),text:q});renderReport()}return}
  if(t.closest('#rReset')){RX=new Set();RADD=new Set();RCUS=[];return renderReport()}
  const rm=t.closest('[data-rm]');if(rm){RMODE=rm.dataset.rm;return renderReport()}
  if(t.closest('#exp')){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download='vehicles-'+today()+'.json';a.click();return}
  if(t.closest('#imp'))return $('file').click();
  const ty=t.closest('[data-type]');
  if(ty){$('typeDlg').close();return vehicleDialog(ty.dataset.type)}
  const op=t.closest('[data-open]');if(op){S.cur=op.dataset.open;view='veh';tab='parts';filter='all';save();return render()}
  if(t.closest('#addV'))return openTypes();
  if(t.closest('#typeClose')){$('typeDlg').close();return}
  if(t.id==='typeDlg'){const r=t.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)t.close();return}
  if(t.closest('#goHome')){view='home';return render()}
  const tb=t.closest('[data-tab]');if(tb){tab=tb.dataset.tab;return render()}
  if(!v)return;
  const f=t.closest('[data-f]');if(f){filter=f.dataset.f;return render()}
  const dk=t.closest('[data-doc]');if(dk)return docDialog(dk.dataset.doc);
  const rg=t.closest('[data-rng]');if(rg)return setRange(rg.dataset.rng);
  if(t.closest('#zin'))return zoomBy(.7);
  if(t.closest('#zout'))return zoomBy(1/.7);
  const dl=t.closest('[data-del]');
  if(dl){const i=+dl.dataset.del;if(i>0&&confirm('Удалить запись о пробеге за '+dfmt(v.log[i].d)+'?')){v.log.splice(i,1);recalc(v);save();render()}return}
  if(t.closest('#saveOdo')){
    const x=$('odo').value;if(x==='')return toast('Введите показание одометра',1);
    const r=setReading(v,today(),+x+(v.off||0));if(r)return toast(r,1);
    save();const e=v.log.find(q=>q.d===today());render();return toast(`Записано: +${fmt(e.trip)} км за сегодня, одометр ${fmt(v.odo)} км`);
  }
  if(t.closest('#dayBtn'))return dayDialog(v);
  if(t.closest('#planAdd'))return planDialog(v);
  const pa=t.closest('[data-plan]');
  if(pa){const q=(v.plans||[]).find(x=>x.id===pa.dataset.id);if(q)pa.dataset.plan==='done'?planDone(v,q):planDialog(v,q);return}
  const ph=t.closest('[data-ph]');
  if(ph){const it=v.items.find(x=>x.id===ph.dataset.ph);if(it){const ids=H(it).flatMap(x=>x.ph||[]);if(ids.length)lightbox(ids,0)}return}
  if(t.closest('#panelBtn'))return panelDialog(v);
  if(t.closest('#vdBtn'))return vehDetailsDialog(v);
  if(t.closest('#qrBtn'))return qrSheet(v);
  if(t.closest('[data-reqs]'))return requestsDialog();
  if(t.closest('#admItemsBtn'))return adminItems();
  const b=t.closest('[data-a]');
  if(b){
    const it=v.items.find(x=>x.id===b.dataset.id);
    if(b.dataset.a==='chk')checkItem(v,it);else if(b.dataset.a==='done')doneDialog(v,it);else gearDialog(v,it);
    return;
  }
  if(t.closest('#add'))dialog('Новая позиция',[
    {n:'cat',l:'Категория',w:1,v:'Прочее'},{n:'name',l:'Название',w:1},
    {n:'km',l:'Интервал, км',t:'number',v:0},{n:'mo',l:'Интервал, мес.',t:'number',v:0}],
    x=>{if(!x.name.trim())return 'Укажите название';v.items.push({id:uid(),cat:x.cat.trim()||'Прочее',name:x.name.trim(),km:+x.km||0,mo:+x.mo||0,lastKm:null,lastDate:null,note:''});save();render()});
  if(t.closest('#editV'))dialog('Изменить транспорт',[
    {n:'name',l:'Название',w:1,v:v.name},{n:'buyDate',l:'Дата покупки',t:'date',v:v.buyDate},
    {n:'buyKm',l:'Пробег при покупке, км',t:'number',v:v.buyKm},{n:'price',l:'Цена покупки (число, без символа валюты)',t:'number',w:1,v:v.price==null?'':v.price},{n:'cc',l:'Символ валюты (¥, ₽, $), не сумма',v:v.cc||'¥'},...(WATER.has(v.type)?[]:[{n:'unit',l:'Единицы расстояния',w:1,opts:[['km','Километры'],['mi','Мили']],v:v.unit||'km'}])],
    x=>{if(!x.name.trim()||!x.buyDate)return 'Заполните название и дату покупки';if(/\d/.test(x.cc)||String(x.cc).trim().length>4)return 'В поле валюты нужен символ (¥, ₽, $), а не сумма';v.name=x.name.trim();v.buyDate=x.buyDate;v.buyKm=+x.buyKm||0;v.price=x.price===''?null:+x.price;v.cc=x.cc.trim()||'¥';if(x.unit&&x.unit!==(v.unit||'km'))convertUnit(v,x.unit);save();render()},{lead:'При смене единиц все числа пересчитываются автоматически: пробег, интервалы, записи замен.'});
  if(t.closest('#delV')&&confirm(`Удалить «${v.name}» со всеми отметками?`)){
    S.v=S.v.filter(x=>x!==v);S.cur=S.v[0]?.id||null;view='home';save();render();
  }
});
let RL='ru',RALL=false,RMODE='doc',RSOON=true,RNONE=false,RNOTE='',RX=new Set(),RADD=new Set(),RCUS=[],RQR=true,RCKL=null,CKSNAP=[],INBOX=[],INB=null;
const LOC={ru:'ru-RU',en:'en-GB',uk:'uk-UA',ja:'ja-JP'};
function rctx(v,L){
  const t={...RT[L]};if(WATER.has(v.type))t.km=t.h;else if(v.unit==='mi')t.km=UNITMI[L];
  const loc=LOC[L];
  return{t,isW:WATER.has(v.type),nf:n=>Number(n).toLocaleString(loc),df:d=>d?new Date(d).toLocaleDateString(loc,{timeZone:'UTC'}):'—',tr:s=>trName(s,L)};
}
document.addEventListener('input',e=>{if(e.target.id==='uSearch'){AFILTER.q=e.target.value;const l=$('uList');if(l)l.innerHTML=usersList()}});
document.addEventListener('change',e=>{if(e.target.id==='uFilter'){AFILTER.f=e.target.value;const l=$('uList');if(l)l.innerHTML=usersList();return}
const i=e.target.id;
  if(i==='rAll'){RALL=e.target.checked;renderReport()}
  if(i==='rSoon'){RSOON=e.target.checked;renderReport()}
  if(i==='rNone'){RNONE=e.target.checked;renderReport()}
  if(i==='rQr'){RQR=e.target.checked;renderReport()}
  if(i==='rAdd'&&e.target.value){RADD.add(e.target.value);RX.delete(e.target.value);renderReport()}
  if(i==='langSel'){saveLang(e.target.value);(ME?api('auth/lang','POST',{lang:e.target.value}).catch(()=>{}):Promise.resolve()).finally(()=>location.reload())}
});
document.addEventListener('input',e=>{if(e.target.id==='rNote'){RNOTE=e.target.value;const n=$('cNote');if(n)n.textContent=RNOTE}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='rCus'){e.preventDefault();$('rCusBtn').click()}});
const plain=x=>String(x).replace(/<br>/g,' · ').replace(/<div[^>]*>/g,' · ').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&').trim();
function snapAdd(it,kind,why,prev,L){
  CKSNAP.push({key:it.id,names:catNames(it.name),name:it.name,cat:it.cat,kind,why:plain(why),prev:plain(prev),ex:exKeys(it).map(k=>({k,label:L==='ja'?EX[k][1]:(L==='en'||L==='uk')?EXL[k][L]:EX[k][0],ph:EX[k][2]}))});
}
const qrBlock=c=>`<div class="qrbox">${QR.svg(RCKL.url,120)}<div><b>${c.qrTitle}</b><div>${c.qrHint}</div><div class="pin">${c.pin}: <b>${RCKL.pin}</b></div><div class="qurl">${esc(RCKL.url.replace(/^https?:\/\//,''))}</div></div></div>`;
async function printChecklist(){
  const v=V();
  if(!ST.publicUrl){noPublicAddress();window.print();return}
  try{
    const snapshot={vehicle:{name:v.name,type:v.type,odo:v.odo,unit:WATER.has(v.type)?'h':(v.unit||'km'),cc:v.cc},note:RNOTE,date:today(),items:CKSNAP};
    const r=await api('checklist','POST',{vehicleId:v.id,lang:RL,snapshot});
    const base=r.publicUrl||ST.publicUrl;
    RCKL={token:r.token,pin:r.pin,url:base+'/m/'+r.token};
    renderReport(true);setTimeout(()=>window.print(),350);
  }catch(e){toast(e.message,1);window.print()}
}
function toolbar(){
  const c=RMODE==='check',v=V();
  return `<div class="rtool"><button data-rm="doc" class="${c?'':'p'}">Отчёт</button><button data-rm="check" class="${c?'p':''}">Чек-лист для мастерской</button>
  ${LANGS.map(([k,n])=>`<button data-rl="${k}" class="${RL===k?'p':''}">${n}</button>`).join('')}
  ${c?`<label><input type="checkbox" id="rSoon" ${RSOON?'checked':''}> Добавить «не обязательно» (осталось до 10%)</label><label><input type="checkbox" id="rNone" ${RNONE?'checked':''}> Позиции без данных о замене</label><label><input type="checkbox" id="rQr" ${RQR?'checked':''}> QR-код для мастера</label>
  <select id="rAdd"><option value="">— добавить из списка —</option>${v.items.map(it=>`<option value="${it.id}">${esc(it.name)}</option>`).join('')}</select>
  <input id="rCus" class="rnote" style="flex:1 1 130px" placeholder="Свой пункт"><button id="rCusBtn">Добавить</button>${(RX.size||RADD.size||RCUS.length)?'<button id="rReset">Вернуть скрытые</button>':''}
  <input id="rNote" class="rnote" placeholder="Пожелания мастеру (печатаются в листе)" value="${esc(RNOTE)}">`
  :`<label><input type="checkbox" id="rAll" ${RALL?'checked':''}> Показать позиции без замен</label>`}
  <span class="sp"></span><button class="p" id="rPrint">Печать</button><button id="rClose">Закрыть</button></div>`;
}
const wrapDoc=html=>`<table class="pg"><thead><tr><td></td></tr></thead><tbody><tr><td class="repdoc" translate="no">${html}</td></tr></tbody><tfoot><tr><td></td></tr></tfoot></table>`;
function renderCheck(v){
  const L=RL,{t,isW,nf,df,tr}=rctx(v,L),c=CK[L],fu=n=>nf(n)+' '+t.km;
  CKSNAP=[];
  const iv=it=>{const X=ext(it);return[it.km?fu(it.km):'',it.mo?it.mo+' '+t.mo:''].filter(Boolean).join(' / ')||t.cond};
  const why=it=>{
    const X=ext(it),a=[];
    if(it.km&&it.lastKm!=null)a.push(c.km(v.odo-it.lastKm,it.km+X.km,fu,c.w[isW?1:0]));
    if(it.mo&&it.lastDate)a.push(c.mo(Math.round((Date.now()-Date.parse(it.lastDate))/2629800000*10)/10,it.mo+X.mo));
    const ta=tireAge(it);if(ta!=null&&ta>=5)a.push(c.tire(ta.toFixed(1)));
    return a.join('<br>')||'—';
  };
  const must=[],opt=[],nod=[];
  v.items.forEach(it=>{
    if(RX.has(it.id))return;
    const s=itemStatus(it,v.odo);
    if(s.k==='none'){if(RNONE&&(it.km||it.mo)&&!H(it).length)nod.push({it});return}
    if(s.r>=1)must.push({it,s});else if(RSOON&&s.r>=.9)opt.push({it,s});
  });
  must.sort((a,b)=>b.s.r-a.s.r);opt.sort((a,b)=>b.s.r-a.s.r);
  const inList=new Set([...must,...opt,...nod].map(x=>x.it.id));
  const extra=[...RADD].filter(id=>!inList.has(id)&&!RX.has(id)).map(id=>v.items.find(i=>i.id===id)).filter(Boolean).map(it=>({it}));
  const prevOf=it=>{const h=H(it),e=h[h.length-1];return e?df(e.d)+(e.km!=null?', '+fu(e.km):'')+(detStr(e.x,L)?`<div class="det">${esc(detStr(e.x,L))}</div>`:''):'—'};
  const rmt=trStr('Убрать из листа');
  const row=(it,kind,why2)=>{snapAdd(it,kind,why2,prevOf(it),L);return `<tr class="${kind==='opt'||kind==='extra'?'opt':''}"><td class="cb"><span class="box"></span><button class="rx" data-rx="${it.id}" title="${rmt}">✕</button></td><td>${esc(tr(it.name))}<span class="tag ${kind==='must'?'must':''}">${{must:c.tagM,opt:c.tagO,nod:c.tagN,extra:c.tagE}[kind]}</span><div class="sub">${esc(tr(it.cat))}</div></td><td>${why2}</td><td>${prevOf(it)}</td><td class="blank"></td></tr>`};
  const table=(title,rows)=>rows?`<h2>${title}</h2><table><tr><th></th><th>${c.work}</th><th>${c.why}</th><th>${c.prev}</th><th>${c.mech}</th></tr>${rows}</table>`:'';
  const cus=RCUS.map(x=>{CKSNAP.push({key:'c'+x.id,name:x.text,cat:'',kind:'custom',why:'',prev:'',ex:[]});return `<tr><td class="cb"><span class="box"></span><button class="rx" data-rxc="${x.id}" title="${rmt}">✕</button></td><td colspan="3">${esc(x.text)}<span class="tag">${c.tagE}</span></td><td class="blank"></td></tr>`}).join('');
  const body=table(c.must,must.map(({it})=>row(it,'must',why(it))).join(''))+table(c.opt,opt.map(({it})=>row(it,'opt',why(it))).join(''))+table(c.nod,nod.map(({it})=>row(it,'nod',c.nd(iv(it)))).join(''))+table(c.tagE.charAt(0).toUpperCase()+c.tagE.slice(1),extra.map(({it})=>row(it,'extra',why(it))).join('')+cus);
  $('rep').lang=L;
  $('rep').innerHTML=toolbar()+wrapDoc(`${RCKL?qrBlock(c):''}<h1>${c.title}</h1>
  <table class="kv"><tr><td>${c.veh}</td><td>${esc(v.name)}, ${t.types[v.type]||''}</td></tr>
  <tr><td>${c.mil}</td><td>${fu(v.odo)}${v.off?` (${c.panel}: ${fu(v.odo-v.off)})`:''}</td></tr>
  <tr><td>${c.date}</td><td>${df(today())}</td></tr></table>
  <h2>${c.wish}</h2><div class="cnote" id="cNote">${esc(RNOTE)}</div>
  ${body||`<p>${c.none}</p>`}`);
}
function renderReport(keep){
  if(!keep)RCKL=null;
  const v=V();if(!v)return;
  if(RMODE==='check')return renderCheck(v);
  const L=RL,{t,nf,df,tr}=rctx(v,L),fu=n=>nf(n)+' '+t.km;
  const mon=n=>n==null?'—':nf(n)+' '+esc(v.cc||'¥');
  const iv=it=>{const X=ext(it);return[it.km?fu(it.km):'',it.mo?it.mo+' '+t.mo:''].filter(Boolean).join(' / ')||t.cond};
  const mm=Math.max(0,Math.floor((Date.now()-Date.parse(v.buyDate))/2629800000)),y=Math.floor(mm/12),r=mm%12;
  const own=L==='ja'?`${y?y+t.y:''}${r||!y?r+t.m:''}`:[y?y+' '+t.y:'',r||!y?r+' '+t.m:''].filter(Boolean).join(' ');
  const ds=k=>{const d=v.docs[k];if(!d.end)return t.notSet;const n=Math.round((Date.parse(d.end)-Date.parse(today()))/864e5);return df(d.end)+' ('+(n<0?t.over(-n):t.left(n))+')'+(d.note?', '+lk(d.note):'')};
  const groups={},hist=[];let total=0;
  v.items.forEach(it=>{const h=H(it),c=h.reduce((a,e)=>a+(e.cost||0),0);total+=c;h.forEach(e=>hist.push({...e,cat:it.cat,name:it.name}));(groups[it.cat]=groups[it.cat]||[]).push({it,h,c,s:itemStatus(it,v.odo)})});
  hist.sort((a,b)=>(a.d||'').localeCompare(b.d||'')||(a.km||0)-(b.km||0));
  const catRows=Object.keys(groups).map(c=>[c,groups[c].reduce((a,x)=>a+x.c,0)]).filter(x=>x[1]>0);
  const stTbl=Object.keys(groups).map(cat=>{
    const rows=groups[cat].filter(x=>RALL||x.h.length);
    if(!rows.length)return'';
    return `<h3>${esc(tr(cat))}</h3><table><tr><th>${t.item}</th><th>${t.iv}</th><th>${t.last}</th><th>${t.status}</th><th>${t.cost}</th></tr>`+rows.map(({it,h,c,s})=>{
      const e=h[h.length-1];
      const kl=s.left==null?'':(s.left<0?` (+${fu(-s.left)})`:` (${t.rem} ${fu(s.left)})`);
      return `<tr><td>${esc(tr(it.name))}</td><td>${iv(it)}</td><td>${e?df(e.d)+(e.km!=null?', '+fu(e.km):''):'—'}${h.length>1?` (${t.cnt}: ${h.length})`:''}</td><td class="s-${s.k}">${t.st[s.k]}${kl}${s.age!=null?', '+CK[L].tire(s.age.toFixed(1)):''}</td><td class="num">${c?mon(c):'—'}</td></tr>`}).join('')+'</table>'}).join('');
  const hTbl=hist.length?`<table><tr><th>${t.date}</th><th>${t.mil}</th><th>${t.item}</th><th>${t.cost}</th><th>${t.cmt}</th></tr>`+hist.map(e=>`<tr><td>${df(e.d)}</td><td class="num">${e.km!=null?fu(e.km):'—'}</td><td>${esc(tr(e.name))}<div style="color:#555;font-size:11px">${esc(tr(e.cat))}</div></td><td class="num">${mon(e.cost)}</td><td>${detStr(e.x,L)?`<div class="det">${esc(detStr(e.x,L))}</div>`:''}${e.note?lk(e.note):''}${(e.ph||[]).length?` 📷${e.ph.length}`:''}</td></tr>`).join('')+`<tr><th colspan="3">${t.total}</th><th class="num">${mon(total)}</th><th></th></tr></table>`:`<p>${t.none}</p>`;
  $('rep').lang=L;
  $('rep').innerHTML=toolbar()+wrapDoc(`<h1>${t.title}</h1><div>${esc(v.name)}. ${t.made}: ${df(today())}</div>
  <h2>${t.veh}</h2><table class="kv">
  <tr><td>${t.type}</td><td>${t.types[v.type]||''}</td></tr><tr><td>${t.buy}</td><td>${df(v.buyDate)}</td></tr>${v.price!=null?`<tr><td>${t.price}</td><td>${mon(v.price)}</td></tr>`:''}
  <tr><td>${t.buyKm}</td><td>${fu(v.buyKm)}</td></tr><tr><td>${t.odo}</td><td>${fu(v.odo)}</td></tr>
  <tr><td>${t.drv}</td><td>${fu(Math.max(0,v.odo-v.buyKm))}</td></tr><tr><td>${t.own}</td><td>${own}</td></tr>${(v.panels||[]).length?`<tr><td>${t.panel}</td><td>${v.panels.map(p=>`${df(p.d)}: ${nf(p.old)} → ${nf(p.nw)} ${t.km}`).join('<br>')}</td></tr>`:''}</table>
  <h2>${t.docs}</h2><table class="kv">${DOCS.map(([k])=>`<tr><td>${t.dn[k]}</td><td>${ds(k)}</td></tr>`).join('')}</table>
  <h2>${t.costs}</h2><table class="kv"><tr><td>${t.maint}</td><td>${mon(total)}</td></tr>${v.price!=null?`<tr><td>${t.price}</td><td>${mon(v.price)}</td></tr><tr><td>${t.all}</td><td>${mon(total+v.price)}</td></tr>`:''}</table>${catRows.length?`<table><tr><th>${t.byCat}</th><th>${t.cost}</th></tr>${catRows.map(c=>`<tr><td>${esc(tr(c[0]))}</td><td class="num">${mon(c[1])}</td></tr>`).join('')}</table>`:''}
  <h2>${t.state}</h2>${stTbl||`<p>${t.none}</p>`}
  <h2>${t.hist}</h2>${hTbl}`);
}

$('file').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.v)||!d.v.length)throw 0;S=d;S.v.forEach(ensure);save();view='home';render()}catch(x){alert('Не удалось прочитать файл')}};
  r.readAsText(f);e.target.value='';
};

let ME=null,bootGen=0,ST={};
let CATALOG=[];
let REQS=[];
async function loadCatalog(){try{CATALOG=await api('catalog')}catch(e){CATALOG=[]}registerCatalog()}
function registerCatalog(){
  Object.keys(RXC).forEach(k=>delete RXC[k]);
  CATALOG.forEach(c=>['en','uk','ja'].forEach(l=>{if(c.names[l]){NM[l][c.names.ru]=c.names[l];UIM[l][c.names.ru]=c.names[l]}}));
}
const catNames=ru=>{const c=CATALOG.find(x=>x.names.ru===ru);return c?c.names:null};
const reachable=u=>Promise.race([fetch(u+'/api/health',{mode:'no-cors',cache:'no-store'}).then(()=>true,()=>false),new Promise(r=>setTimeout(()=>r(false),3500))]);
let RATE={pending:[],enabled:true};
async function refreshInbox(){try{INBOX=await api('checklists')}catch(e){}try{REQS=await api('requests')}catch(e){}try{RATE=await api('ratings')}catch(e){}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function api(p,method='GET',body){
  const r=await fetch('api/'+p,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw Object.assign(new Error(j.error||('Ошибка '+r.status)),{status:r.status});
  return j;
}
async function loadState(){
  if(ME&&ME.lang&&ME.lang!==LANG){saveLang(ME.lang);location.reload();return}
  if(ME&&!ME.lang)api('auth/lang','POST',{lang:LANG}).catch(()=>{});
  const x=await api('state');S=x&&Array.isArray(x.v)?x:{cur:null,v:[]};
  const bad=S.v.some(v=>v.cc&&(/\d/.test(v.cc)||String(v.cc).trim().length>4));
  S.v.forEach(ensure);loaded=true;if(bad)save();view='home';setSync('Ок');await refreshInbox();render();if(isStandalone()&&'Notification' in window&&Notification.permission==='granted')pushEnable().catch(()=>{});
  if(location.hash==='#inbox'){const d=INBOX.find(x=>x.status==='done');history.replaceState(null,'',location.pathname);if(d)openInbox(d.id)}
  if(location.hash==='#day'&&V()){S.cur=V().id;view='veh';tab='parts';render();history.replaceState(null,'',location.pathname);dayDialog(V())}
}
async function boot(){
  const g=++bootGen;let st=null;
  for(let i=0;i<15&&!st;i++){try{st=await api('status')}catch(e){$('main').innerHTML='<div class="empty">Подключаюсь к приложению…</div>';await sleep(2000)}}
  if(!st){$('main').innerHTML='<div class="empty">Не удалось связаться с сервером.<br><br><button class="p" onclick="location.reload()">Повторить</button></div>';return}
  ST=st;
  await loadCatalog();
  if(st.redirect&&st.publicUrl&&location.origin!==st.publicUrl&&!/[?&]local=1/.test(location.search)){
    if(await reachable(st.publicUrl)){location.replace(st.publicUrl+location.pathname+location.search+location.hash);return}
    sys('Публичный адрес недоступен, остаёмся на локальном',1);
  }
  if(!st.ready){
    if(st.configured&&st.connecting){
      $('main').innerHTML=`<div class="auth card"><h1>Подключаюсь к базе…</h1><p class="meta">${esc(st.current.host)}:${st.current.port}, база «${esc(st.current.database)}». При первом запуске MySQL стартует до минуты.</p>${st.error?`<p class="msg bad">${esc(st.error)}</p>`:''}<div class="btnr"><button id="sChange">Изменить настройки базы</button></div></div>`;
      $('sChange').onclick=()=>showSetup(st);
      await sleep(2500);if(g===bootGen)return boot();return;
    }
    return showSetup(st);
  }
  if(!st.user)return showAuth(st);
  ME=st.user;
  try{await loadState()}catch(e){showAuth(st)}
}
async function showSetup(st,reconf){
  bootGen++;
  if(!st){try{st=await api('status')}catch(e){return toast(e.message,1)}}
  const cur=st.current,df=st.defaults,builtin=cur?cur.builtin:true,val=cur||df;
  $('main').innerHTML=`<div class="auth card">${langBox()}<h1>Подключение к базе данных</h1>
  <p class="meta">Все данные хранятся в MySQL. Используйте встроенную базу Umbrel или укажите свой сервер.</p>
  <label class="chk"><input type="checkbox" id="sB" ${builtin?'checked':''}> Встроенная база Umbrel (по умолчанию)</label>
  <div class="form">
   <label>Адрес сервера (host)<input id="sH" value="${esc(val.host)}"></label>
   <div class="f"><label>Порт<input id="sP" type="number" value="${val.port}"></label><label>Имя базы<input id="sD" value="${esc(val.database)}"></label></div>
   <label>Логин MySQL<input id="sU" value="${esc(val.user)}" autocomplete="off"></label>
   <label>Пароль MySQL<input id="sW" type="password" autocomplete="new-password" placeholder="${cur&&!cur.builtin?'оставьте пустым, чтобы не менять':''}"></label>
  </div>
  <div class="msg" id="sM"></div>
  <div class="btnr"><button id="sT">Проверить подключение</button><button id="sC">Создать пустую базу</button><button class="p" id="sS">Сохранить и продолжить</button>${reconf?'<button id="sX">Отмена</button>':''}</div></div>`;
  const sync=()=>{const b=$('sB').checked;['sH','sP','sD','sU','sW'].forEach(i=>$(i).disabled=b);if(b){$('sH').value=df.host;$('sP').value=df.port;$('sD').value=df.database;$('sU').value=df.user;$('sW').value=''}};
  $('sB').onchange=sync;sync();
  const body=()=>({builtin:$('sB').checked,host:$('sH').value,port:$('sP').value,database:$('sD').value,user:$('sU').value,password:$('sW').value});
  const msg=(m,k)=>{$('sM').textContent=m;$('sM').className='msg '+(k||'')};
  const go=async p=>{msg('Выполняю…');try{return await api(p,'POST',body())}catch(e){msg(e.message,'bad');return null}};
  $('sT').onclick=async()=>{const r=await go('setup/test');if(r)msg(r.dbExists?'Подключение успешно, база найдена.':'Подключение успешно, но базы с таким именем нет: нажмите «Создать пустую базу».','ok')};
  $('sC').onclick=async()=>{const r=await go('setup/create-db');if(r)msg('Пустая база создана. Теперь нажмите «Сохранить и продолжить».','ok')};
  $('sS').onclick=async()=>{const r=await go('setup/save');if(r){if(reconf)location.reload();else boot()}};
  if(reconf)$('sX').onclick=()=>render();
}
// ---- экран входа для гостей: две сцены (автодорога и море), переключатель, шутки ----
function vehMotoArt(){return '<svg viewBox="0 0 300 150" aria-hidden="true"><g fill="none" stroke="#263238" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M70 106 L110 96 L168 96 L236 106"/><path d="M104 80 L128 96"/><path d="M236 106 L214 46" stroke-width="6"/><path d="M228 106 L208 46" stroke="#cfd8dc" stroke-width="3"/><path d="M214 46 L206 36 L186 34" stroke="#cfd8dc" stroke-width="5"/></g><path d="M120 62 Q126 50 146 50 L166 54 Q178 58 176 68 Q170 78 150 78 L122 78 Q114 72 120 62 Z" fill="#ff1744" stroke="#b71c1c" stroke-width="2"/><path d="M124 62 Q140 54 160 60" fill="none" stroke="#ffea00" stroke-width="3" stroke-linecap="round"/><path d="M94 66 Q112 58 150 62 L142 72 L96 76 Z" fill="#212121"/><path d="M128 80 L168 80 L174 98 L122 98 Z" fill="#546e7a"/><rect x="132" y="70" width="10" height="12" rx="2" fill="#cfd8dc"/><rect x="150" y="70" width="10" height="12" rx="2" fill="#cfd8dc"/><path d="M142 100 L102 112 L80 114" fill="none" stroke="#cfd8dc" stroke-width="5" stroke-linecap="round"/><rect x="80" y="108" width="28" height="10" rx="4" fill="#cfd8dc"/><path d="M30 82 Q70 58 110 82" fill="none" stroke="#212121" stroke-width="7" stroke-linecap="round"/><path d="M206 84 Q236 62 266 84" fill="none" stroke="#212121" stroke-width="7" stroke-linecap="round"/><circle cx="226" cy="64" r="8" fill="#fff176" stroke="#cfd8dc" stroke-width="3"/><g transform="translate(70 106)"><circle r="36" fill="none" stroke="#212121" stroke-width="12"/><g class="lnd-wheel"><circle r="24" fill="#eceff1"/><path d="M0 -24 L0 24 M-24 0 L24 0 M-17 -17 L17 17 M-17 17 L17 -17" stroke="#90a4ae" stroke-width="2.5"/><circle r="5" fill="#212121"/></g></g><g transform="translate(236 106)"><circle r="30" fill="none" stroke="#212121" stroke-width="11"/><g class="lnd-wheel"><circle r="20" fill="#eceff1"/><path d="M0 -20 L0 20 M-20 0 L20 0 M-14 -14 L14 14 M-14 14 L14 -14" stroke="#90a4ae" stroke-width="2.5"/><circle r="4" fill="#212121"/></g></g></svg>';}
function vehCarArt(){return '<svg viewBox="0 0 300 140" aria-hidden="true"><circle cx="74" cy="110" r="30" fill="#212121"/><circle cx="226" cy="110" r="30" fill="#212121"/><path d="M14 110 L14 62 Q14 56 22 54 L56 46 L86 22 Q92 16 104 16 L210 16 Q218 16 224 24 L250 46 L282 52 Q288 56 288 64 L288 112 Z" fill="#ff9100" stroke="#e65100" stroke-width="2"/><path d="M104 16 L212 16" stroke="#cfd8dc" stroke-width="3" stroke-linecap="round"/><path d="M90 46 L102 26 L146 26 L146 46 Z" fill="#b3e5fc"/><path d="M152 46 L152 26 L204 26 L220 46 Z" fill="#b3e5fc"/><rect x="268" y="66" width="16" height="24" rx="3" fill="#263238"/><rect x="276" y="56" width="8" height="6" rx="2" fill="#fff59d"/><rect x="14" y="62" width="4" height="14" rx="1" fill="#ff1744"/><g transform="translate(74 110)"><g class="lnd-wheel"><circle r="20" fill="#eceff1"/><path d="M0 -20 L0 20 M-20 0 L20 0 M-14 -14 L14 14 M-14 14 L14 -14" stroke="#90a4ae" stroke-width="2.5"/><circle r="4" fill="#212121"/></g></g><g transform="translate(226 110)"><g class="lnd-wheel"><circle r="20" fill="#eceff1"/><path d="M0 -20 L0 20 M-20 0 L20 0 M-14 -14 L14 14 M-14 14 L14 -14" stroke="#90a4ae" stroke-width="2.5"/><circle r="4" fill="#212121"/></g></g></svg>';}
// ---- Главная страница (вход и регистрация): сцена, форма, переход в приложение ----
const LND_JOKES=["Масло само себя не поменяет 😅", "Якорь не бросают в Wi-Fi", "Свечи тоже сами себя не меняют 🔧", "Ремень ГРМ не любит сюрпризов", "Тормоза не живут вечно, честно 🛑", "Лодка не скажет «пора в док». Скажем мы", "Шины стареют даже в гараже 🛞", "Проверь, пока не зазвенело", "Мастер — друг, а записи ведёте вы 📒", "Гидроцикл после солёной воды любит промывку", "Страховка сама себя не продлит 📄", "Регламент — не наказание, а шпаргалка", "Сверил один раз — мастер уже не удивит 🧐", "Консервация на зиму: лодка спит, а вы думаете", "Фильтры не умеют напоминать о себе 🧽", "Моточасы не врут, а километры иногда врут", "Если стучит, не терпим, а записываем 🔍", "Лодочный мотор тоже ест масло, только тихо", "Хорошая запись — лучший попутчик 🗺️", "Пусть техника едет долго, а вы спокойно"];
const LND_DISC="Garage Journal — напоминатель, а не полный контроль. Сайт создан, чтобы помочь тем, кто мало разбирается в машинах: вовремя заметить регламент замены и проверки деталей. Решения о ремонте, безопасность и ответственность за работы остаются за владельцем транспорта. Сверяйтесь с сервис-мануалом и мастером.";
function landScene(){return `<section class="lnd-scene" aria-hidden="true">
  <div class="lnd-sun"></div><div class="lnd-speech lnd-joke"></div>
  <div class="lnd-hill"></div>
  <div class="lnd-speech">Масло само себя не поменяет 😅</div>
  <div class="lnd-sea"></div>
  <svg class="lnd-sea-wave" viewBox="0 0 2400 60" preserveAspectRatio="none"><path d="M0 30 Q75 0 150 30 T300 30 T450 30 T600 30 T750 30 T900 30 T1050 30 T1200 30 T1350 30 T1500 30 T1650 30 T1800 30 T1950 30 T2100 30 T2250 30 T2400 30 V60 H0 Z" fill="#0b4f8a"/></svg>
  <svg class="lnd-sailboat" viewBox="0 0 130 66" aria-hidden="true">
    <path d="M12 44h106l-16 12H30z" fill="#ff7043" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <path d="M62 6v38" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
    <path d="M66 10v30h32z" fill="#ffffff" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <path d="M58 14v26H30z" fill="#fff59d" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
  </svg>
  <div class="lnd-jet-wrap"><svg class="lnd-jet" viewBox="0 0 130 66" aria-hidden="true">
    <path d="M10 44q4 10 28 10h58q14 0 22-16l-28 2-10-16H66l-6 12H34q-18 0-24 8z" fill="#00e5ff" stroke="#0d2540" stroke-width="3" stroke-linejoin="round"/>
    <path d="M80 24l-4-10h12" fill="none" stroke="#0d2540" stroke-width="3" stroke-linecap="round"/>
    <circle cx="96" cy="40" r="3" fill="#ff1744"/>
  </svg></div>
  <div class="lnd-road"></div>
  <svg class="lnd-vehicle lnd-moto" viewBox="0 0 130 66" style="bottom:4%;width:170px;color:#1b1f2a">
    <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M104 46L90 14M83 12h13"/><path class="lnd-tank" d="M48 28q2-8 14-8h14q6 0 8 4l-2 4z" fill="#ff1744"/><path d="M22 27q14-5 26-5"/><path d="M52 32v12h22V34M52 44l-24 2M74 44l16-4M54 52h30"/>
    </g>
    <g class="lnd-wheel" style="transform-box:view-box;transform-origin:28px 46px"><circle cx="28" cy="46" r="14" fill="none" stroke="currentColor" stroke-width="3"/><path d="M28 35V57M17 46H39M20.2 38.2L35.8 53.8M35.8 38.2L20.2 53.8" stroke="currentColor" stroke-width="1.6"/><circle cx="28" cy="46" r="3.5" fill="#1f5f7a"/></g>
    <g class="lnd-wheel" style="transform-box:view-box;transform-origin:104px 46px"><circle cx="104" cy="46" r="14" fill="none" stroke="currentColor" stroke-width="3"/><path d="M104 35V57M93 46H115M96.2 38.2L111.8 53.8M111.8 38.2L96.2 53.8" stroke="currentColor" stroke-width="1.6"/><circle cx="104" cy="46" r="3.5" fill="#1f5f7a"/></g>
  </svg>
  <svg class="lnd-vehicle lnd-car" viewBox="0 0 130 66" style="bottom:4%;width:200px;color:#1b1f2a">
    <g transform="translate(130 0) scale(-1 1)">
    <g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path class="lnd-body" fill-rule="evenodd" fill="#ffab00" d="M8 48V37q0-6 7-7l20-4 13-13q3-3 7-3h31q4 0 8 3l13 13 14 3q6 1 6 8v11z M45 26l10-11h14v11z M76 15h8q2 0 4 2l9 9H76z"/><path d="M45 26l10-11h14v11zM76 15h8q2 0 4 2l9 9H76z" fill="none"/>
    </g>
    <g class="lnd-wheel" style="transform-box:view-box;transform-origin:36px 48px"><circle cx="36" cy="48" r="11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M36 40V56M28 48H44M30.3 42.3L41.7 53.7M41.7 42.3L30.3 53.7" stroke="currentColor" stroke-width="1.6"/><circle cx="36" cy="48" r="3" fill="#1f5f7a"/></g>
    <g class="lnd-wheel" style="transform-box:view-box;transform-origin:94px 48px"><circle cx="94" cy="48" r="11" fill="none" stroke="currentColor" stroke-width="3"/><path d="M94 40V56M86 48H102M88.3 42.3L99.7 53.7M99.7 42.3L88.3 53.7" stroke="currentColor" stroke-width="1.6"/><circle cx="94" cy="48" r="3" fill="#1f5f7a"/></g>
  </g>
  </svg>
</section>`;}
let LND_RAF=0;
function startLandJokes(){
  clearInterval(window.__lndJk);
  let i=Math.floor(Math.random()*LND_JOKES.length);
  const show=()=>{i=(i+1+Math.floor(Math.random()*4))%LND_JOKES.length;document.querySelectorAll('.lnd-joke').forEach(e=>{e.textContent=LND_JOKES[i]})};
  document.querySelectorAll('.lnd-joke').forEach(e=>{e.textContent=LND_JOKES[i]});
  window.__lndJk=setInterval(()=>{if(!document.querySelector('.lnd-joke')){clearInterval(window.__lndJk);return}show()},5200);
}
function startLandScene(){
  cancelAnimationFrame(LND_RAF);
  const PAL=['#ff1744','#ff9100','#ffea00','#00e676','#00b0ff','#d500f9','#ff4081','#76ff03','#ffab00'];
  const last={};
  const pick=k=>{let c;do{c=PAL[Math.floor(Math.random()*PAL.length)]}while(c===last[k]);last[k]=c;return c};
  const items=[...document.querySelectorAll('.lnd-vehicle')].map(el=>({el,moto:el.classList.contains('lnd-moto'),pending:false}));
  items.forEach(it=>it.el.addEventListener('animationiteration',()=>{it.pending=true}));
  const off=el=>{const r=el.getBoundingClientRect();return r.right<=0||r.left>=window.innerWidth};
  const tick=()=>{
    items.forEach(it=>{
      if(!it.pending||!off(it.el))return;
      it.pending=false;
      if(it.moto){const t=it.el.querySelector('.lnd-tank');if(t)t.setAttribute('fill',pick('moto'))}
      else{const b=it.el.querySelector('.lnd-body');if(b)b.setAttribute('fill',pick('car'))}
    });
    LND_RAF=requestAnimationFrame(tick);
  };
  LND_RAF=requestAnimationFrame(tick);
}
function landPage(){
  return `<div class="lnd-page">${landScene()}<div class="lnd-main">
    <div class="lnd-hero">
      <h1>Гараж в кармане. Мотоцикл, машина, лодка.</h1>
      <p>Сверьте работу с мастерской сами: история замен, фото и честная оценка.</p>
      <ul class="lnd-steps">
        <li><b>Ведём журнал.</b> Что менялось, когда и за сколько. Без таблиц.</li>
        <li><b>Мастер работает по QR.</b> Что сделал, видно вам, а не только ему.</li>
        <li><b>Вы решаете сами.</b> Каждая платная работа ждёт вашего «да».</li>
      </ul>
      <p class="lnd-disc">${LND_DISC}</p>
    </div>
    <div class="lnd-card"><h2 id="lndTitle"></h2><div id="lndForm"></div></div>
  </div></div>`;
}
let AUTH_MODE='login',AUTH_ST=null;
function showAuth(st,mode){
  const w=document.querySelector(".wrap");if(w)w.classList.add("lnd-full");
  AUTH_ST=st||ST||{};
  AUTH_MODE=(mode==='reg'||!AUTH_ST.hasUsers)?'reg':'login';
  $('main').innerHTML=landPage();
  startLandScene();
  startLandJokes();
  renderAuthForm();
}
function renderAuthForm(){
  const st=AUTH_ST||{},reg=AUTH_MODE==='reg',f=$('lndForm');
  if(!f)return;
  $('lndTitle').textContent=reg?(st.hasUsers?'Регистрация':'Создайте первого пользователя'):'Добро пожаловать в гараж';
  f.innerHTML=`<div class="lnd-msg" id="lndMsg"></div>
    <label>Логин<input id="lndL" autocomplete="username"></label>
    <label>Пароль<input id="lndP" type="password" autocomplete="${reg?'new-password':'current-password'}"></label>
    ${reg?'<label>Повторите пароль<input id="lndP2" type="password" autocomplete="new-password"></label>':''}
    <button class="lnd-go" id="lndGo" type="button">${reg?'Создать аккаунт':'Заехать в гараж'}</button>
    <button class="lnd-link" id="lndSwitch" type="button">${reg?'Уже есть аккаунт? Войти':'Нет аккаунта? Регистрация'}</button>`;
}
async function submitAuth(){
  const l=($('lndL').value||'').trim(),p=$('lndP').value||'',reg=AUTH_MODE==='reg',msg=$('lndMsg');
  msg.textContent='';
  if(reg&&p!==$('lndP2').value){msg.textContent='Пароли не совпадают';return}
  try{
    const r=await api('auth/'+(reg?'register':'login'),'POST',{login:l,password:p,lang:LANG});
    ME=r.user;
    await loadState();
  }catch(e){msg.textContent=e.message}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
setInterval(async()=>{if(!loaded||document.hidden||$('dlg').open||view==='inbox')return;const n=INBOX.filter(x=>x.status==='done').length;await refreshInbox();renderReqBar();if(INBOX.filter(x=>x.status==='done').length!==n&&(view==='home'||view==='veh'))render()},60000);
boot();

document.addEventListener('keydown',e=>{if(e.key==='Enter'&&$('lndForm')&&$('lndForm').contains(e.target)){submitAuth()}});
