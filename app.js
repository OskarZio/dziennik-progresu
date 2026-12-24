
(function(){
"use strict";
/* index.html loads app.js?v=N; raise N there and in sw.js with every release. */
const VERSION = ((document.currentScript && document.currentScript.src.match(/[?&]v=(\d+)/)) || [])[1] || "?";
/* ---------- helpers ---------- */
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
const today = () => { const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); return d.toISOString().slice(0,10); };
const num = v => { if(v===""||v==null) return null; const n=parseFloat(String(v).replace(",", ".")); return isFinite(n)?n:null; };
const fmtKg = n => n==null ? "–" : (Math.round(n*100)/100).toLocaleString("pl-PL");
const DAYS = ["nd","pn","wt","śr","cz","pt","sb"];
const MONTHS = ["sty","lut","mar","kwi","maj","cze","lip","sie","wrz","paź","lis","gru"];
const fmtDate = iso => { const d=new Date(iso+"T12:00:00"); return d.getDate()+" "+MONTHS[d.getMonth()]; };
const dow = iso => DAYS[new Date(iso+"T12:00:00").getDay()];
const e1rm = (w,r) => (w && r) ? w*(1+r/30) : 0;
const plural = (n, a, b, c) => n===1 ? a : (n%10>=2 && n%10<=4 && (n%100<10 || n%100>=20)) ? b : c;
const store = { get(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }, set(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } } };

const ICON = {
  cal:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18M8 15l2.5 2.5L16 13"/></svg>',
  train:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/></svg>',
  plan:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2v4M16 2v4M8 11h8M8 15h5"/></svg>',
  stats:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  team:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="9" r="5"/><path d="M8.5 13 7 22l5-3 5 3-1.5-9"/></svg>',
  up:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  info:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  gear:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  cam:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
};

/* ---------- state ---------- */
const DEFAULT_BANDS = [ {name:"Czarna", color:"#2b2b2b"}, {name:"Fioletowa", color:"#7b4bb7"}, {name:"Zielona", color:"#2f9a52"}, {name:"Czerwona", color:"#d0402f"}, {name:"Żółta", color:"#e2b318"} ];

const SAMPLE_PLAN = () => ({ updatedAt: 0, days: [
  { id:"d-push", name:"Push", exercises:[
    { id:"e-bench", name:"Wyciskanie leżąc", sets:3, repMin:6, repMax:8, weight:60, inc:2.5 },
    { id:"e-ohp", name:"Wyciskanie nad głowę", sets:3, repMin:8, repMax:10, weight:35, inc:2.5 },
    { id:"e-dips", name:"Pompki na poręczach", sets:3, repMin:8, repMax:12, weight:0, inc:2.5 },
    { id:"e-hs", name:"Stanie na rękach", type:"time", sets:3, secGoal:20, secInc:5 } ]},
  { id:"d-pull", name:"Pull", exercises:[
    { id:"e-row", name:"Wiosłowanie sztangą", sets:3, repMin:8, repMax:10, weight:50, inc:2.5 },
    { id:"e-pullup", name:"Podciąganie z gumą", type:"band", sets:3, repMin:5, repMax:8, band:1 },
    { id:"e-curl", name:"Uginanie ze sztangą", sets:3, repMin:10, repMax:12, weight:25, inc:1.25 } ]},
  { id:"d-legs", name:"Nogi", exercises:[
    { id:"e-squat", name:"Przysiad", sets:3, repMin:5, repMax:6, weight:80, inc:5 },
    { id:"e-rdl", name:"Martwy ciąg rumuński", sets:3, repMin:8, repMax:10, weight:70, inc:5 },
    { id:"e-calf", name:"Wspięcia na palce", sets:3, repMin:12, repMax:15, weight:40, inc:5 } ]},
]});

let S = store.get("dp.state") || { v:1, name:"", plan: SAMPLE_PLAN(), samplePlan:true, workouts:{}, friends:[] };
if(!S.workouts) S.workouts = {};
if(!S.friends) S.friends = [];
/* Progression knobs: method, step in kg or %, how many good sessions before adding load,
   automatic deload after a stall, plate rounding, target RIR, and an optional week-by-week cycle. */
const SETTINGS_DEFAULTS = () => ({ prog:"drop", tempo:"2010", theme:{ mode:"auto", accent:"", bg:"" }, bands: DEFAULT_BANDS.map(b=>({...b})),
  incUnit:"kg", incPct:2.5, needOk:1, deloadAfter:0, deloadPct:10, round:1.25, rirTarget:2, maxSetsAdd:2, details:false, period:{ on:false, start:"", weeks:[] } });
S.settings = Object.assign(SETTINGS_DEFAULTS(), S.settings||{});
if(!S.settings.theme) S.settings.theme = { mode:"auto", accent:"", bg:"" };
if(!S.settings.tempo) S.settings.tempo = "2010";
let UI = Object.assign({ tab:"train", activeId:null, statEx:null }, store.get("dp.ui")||{});
UI.editName = null;
const saveLocal = () => { const ok = store.set("dp.state", S); store.set("dp.ui", UI); return ok; };

const liveWorkouts = () => Object.values(S.workouts).filter(w=>!w.deleted).sort((a,b)=> a.date===b.date ? (a.createdAt||0)-(b.createdAt||0) : a.date<b.date?-1:1);
const findPlanEx = id => { for(const d of S.plan.days) for(const e of d.exercises) if(e.id===id) return e; return null; };
const allExercises = () => { const m=new Map(); for(const d of S.plan.days) for(const e of d.exercises) m.set(e.id,e.name); for(const w of liveWorkouts()) for(const e of w.exercises) if(!m.has(e.exId)) m.set(e.exId,e.name); return m; };

/* ---------- training logic ---------- */
/* "hs" (handstand practice) only counts sets: each set is ticked as done, nothing else is logged.
   Three kinds of exercise: with weight (kg), with an assistance band, or held for time (handstand). */
const TYPES = { weight:"Ciężar (kg)", band:"Guma (odciążenie)", time:"Sekundy (na czas)", hs:"Stanie na rękach (serie)" };
const bands = () => S.settings.bands;
const bandName = i => i==null ? "–" : i >= bands().length ? "Bez gumy" : (bands()[i] ? bands()[i].name : "Guma " + (i+1));
const typeOf = ex => ex.type || "weight";
/* The number a set is judged by: kg, band level (higher = less help), or seconds. */
function setValue(ex, s){ const t = typeOf(ex); return t==="hs" ? (s.ok?1:0) : t==="time" ? (s.sec||0) : t==="band" ? (s.b==null ? 0 : s.b+1) : (s.w||0); }
function setDone(ex, s){ const t = typeOf(ex); return t==="hs" ? !!s.ok : t==="time" ? (s.sec!=null && s.sec>0) : (s.r!=null && s.r>0); }
function fmtVal(ex, v){ const t = typeOf(ex); return t==="hs" ? `${v} ${plural(v,"seria","serie","serii")}` : t==="time" ? `${fmtKg(v)} s` : t==="band" ? (v>0 ? bandName(v-1) : "–") : `${fmtKg(v)} kg`; }
function fmtSet(ex, s){ const t = typeOf(ex); return t==="hs" ? "✓" : t==="time" ? `${fmtKg(s.sec)} s` : t==="band" ? `${bandName(s.b)}×${s.r}` : `${fmtKg(s.w)}×${s.r}`; }
function exStats(ex){
  const t = typeOf(ex);
  const sets = ex.sets.filter(s => setDone(ex, s));
  const top = sets.reduce((m,s)=>Math.max(m, setValue(ex,s)), 0);
  const reps = t==="hs" ? sets.length : sets.reduce((m,s)=>m+(t==="time" ? (s.sec||0) : (s.r||0)), 0);
  const vol = t==="weight" ? sets.reduce((m,s)=>m+(s.w||0)*(s.r||0), 0) : reps;
  const best = t==="weight" ? sets.reduce((m,s)=>Math.max(m, e1rm(s.w||0, s.r||0)), 0) : top;
  const fats = sets.filter(s=>s.fat!=null).map(s=>s.fat);
  const rates = sets.filter(s=>s.rate).map(s=>s.rate);
  return { sets:sets.length, top, reps, vol, best,
    fat: fats.length? fats.reduce((a,b)=>a+b,0)/fats.length : null,
    rate: rates.length? rates.reduce((a,b)=>a+b,0)/rates.length : null };
}
/* Progress follows the exercise name, so the same lift keeps its history across different plans. */
const keyOf = ex => String((ex && ex.name) || "").trim().toLowerCase().replace(/\s+/g, " ");
function previousEx(key, beforeDate, excludeId){
  const cur = excludeId && S.workouts[excludeId];
  const ws = liveWorkouts().filter(w => w.id!==excludeId && (w.date<beforeDate || (cur && w.date===beforeDate && (w.createdAt||0) < (cur.createdAt||0))));
  for(let i=ws.length-1;i>=0;i--){ const e = ws[i].exercises.find(x=>keyOf(x)===key && exStats(x).sets>0); if(e) return { w:ws[i], ex:e }; }
  return null;
}
/* Progression methods. "drop" = double progression (reps up to the top of the range, then +kg and
   reps back to the minimum: 3×8 at 60 kg → 3×6 at 62.5 kg); "keep" = linear (+kg, same reps);
   "rir" = add load when every set reached the minimum with reps in reserve above the target;
   "sets" = add a set each time until the set ceiling, then +kg and back to the base number of sets. */
const PROG = { drop:"Podwójna progresja", keep:"Liniowa (+kg co trening)", rir:"Wg zapasu (RIR)", sets:"Objętość (+1 seria)" };
const PROG_HELP = {
  drop:"Dokładasz powtórzenia do górnej granicy, potem więcej kg i wracasz do minimum (3 × 8 → 3 × 6 i +2,5 kg).",
  keep:"Co udany trening więcej kg przy tej samej liczbie powtórzeń.",
  rir:"Więcej kg, gdy we wszystkich seriach zrobisz minimum powtórzeń i zostaje Ci więcej zapasu (RIR) niż docelowo.",
  sets:"Najpierw dokładasz serię co trening aż do limitu, potem więcej kg i wracasz do bazowej liczby serii."
};
const progOfEx = ex => ex.prog || S.settings.prog || "drop";
const roundLoad = v => { const r = S.settings.round || 1.25; return Math.round(v / r) * r; };
/* Weight step: fixed kg from the plan, or a percentage of the current weight rounded to plates. */
function incFor(ex, w){
  const unit = ex.incUnit || S.settings.incUnit || "kg";
  if(unit==="%"){ const pct = ex.incPct ?? S.settings.incPct ?? 2.5; return Math.max(S.settings.round || 1.25, roundLoad(w * pct / 100)); }
  return ex.inc || 2.5;
}
function suggestion(ex){
  const t = typeOf(ex);
  const done = ex.sets.filter(s => setDone(ex, s));
  if(t==="hs" || done.length < ex.targetSets) return null;
  const first = done.slice(0, ex.targetSets);
  if(t==="time"){
    const goal = ex.secGoal || 0, low = Math.min(...first.map(s=>s.sec||0));
    if(goal && low >= goal) return { kind:"up", text:`Następnym razem: ${ex.targetSets} × ${goal + (ex.secInc||5)} s.`, nextSec: goal + (ex.secInc||5) };
    return { kind:"hold", text: goal ? `Zostań przy celu ${ex.targetSets} × ${goal} s, aż zrobisz wszystkie serie.` : "" };
  }
  const method = progOfEx(ex);
  if(ex.cyc && method==="cycle"){
    const pe = findPlanEx(ex.exId), nx = pe && ex.cyc.date && cycleAt(pe, addDays(ex.cyc.date, 7));
    const next = nx ? ` Kolejny tydzień (${nx.wk.name}): ${cycleText(nx)}.` : "";
    if(ex.deload) return { kind:"hold", text:`Deload: lżejszy tydzień na odpoczynek.${next}` };
    return cycleGoalsMet(ex) ? { kind:"hold", text:`Plan na ten tydzień zrobiony.${next}` } : { kind:"hold-low", text:`Nie wszystko z planu się udało, więc maks po tym cyklu nie wzrośnie.${next}` };
  }
  const allTop = first.every(s => (s.r||0) >= ex.repMax);
  const allMin = first.every(s => (s.r||0) >= ex.repMin);
  const anyLow = !allMin;
  const lowRir = first.some(s => s.rir!=null && s.rir<=0);
  const rt = ex.rirTarget ?? S.settings.rirTarget ?? 2;
  const rirOk = allMin && first.every(s => s.rir!=null && s.rir >= rt + 1);
  const hit = method==="rir" ? (rirOk || allTop) : allTop;
  const nextReps = method==="keep" ? ex.repMax : ex.repMin;
  const baseSets = ex.baseSets || ex.targetSets, maxSets = ex.maxSets || (baseSets + (S.settings.maxSetsAdd ?? 2));
  const ps = ex.progSets ?? ex.targetSets, addSet = method==="sets" && hit && ps < maxSets;
  if(t==="band"){
    const b = Math.max(...first.map(s=>s.b==null?0:s.b));
    if(addSet) return { kind:"up", addSet:true, nextSets:ps+1, nextReps:ex.repMin, text:`Następnym razem: ${ps+1} × ${ex.repMin} z gumą ${bandName(b).toLowerCase()}.` };
    if(hit){
      if(b >= bands().length) return { kind:"done-free", text:"Robisz pełny zakres bez gumy. Zmień typ ćwiczenia na Ciężar i zacznij dokładać kg." };
      const ns = method==="sets" ? baseSets : ps;
      return { kind:"up", nextB:b+1, nextReps, nextSets:ns, lowRir, text:`Następnym razem: ${ns} × ${nextReps} z gumą ${bandName(b+1).toLowerCase()}.` };
    }
    const minR = Math.min(...first.map(s=>s.r||0));
    return anyLow ? { kind:"hold-low", text:`Część serii poniżej ${ex.repMin} powt. Zostań przy gumie ${bandName(b).toLowerCase()}.` }
                  : { kind:"hold", text:`Zostań przy gumie ${bandName(b).toLowerCase()}, celuj w ${Math.min(ex.repMax, minR+1)} powt. w każdej serii.` };
  }
  const w = Math.max(...first.map(s=>s.w||0));
  if(addSet) return { kind:"up", addSet:true, next:w, nextSets:ps+1, nextReps:ex.repMin, text:`Następnym razem: ${ps+1} × ${ex.repMin} przy ${fmtKg(w)} kg (dodatkowa seria).` };
  if(hit){
    const inc = incFor(ex, w), ns = method==="sets" ? baseSets : ps;
    return { kind:"up", next: w + inc, inc, nextReps, nextSets:ns, lowRir, text:`Następnym razem: ${ns} × ${nextReps} przy ${fmtKg(w + inc)} kg.` };
  }
  const minR = Math.min(...first.map(s=>s.r||0));
  if(method==="rir" && allMin) return { kind:"hold", text:`Zostań przy ${fmtKg(w)} kg. Więcej kg, gdy w każdej serii zostanie Ci co najmniej ${rt+1} powt. zapasu.` };
  if(anyLow) return { kind:"hold-low", text:`Część serii poniżej ${ex.repMin} powt. Zostań przy ${fmtKg(w)} kg, aż zrobisz pełny zakres.` };
  return { kind:"hold", text:`Zostań przy ${fmtKg(w)} kg, celuj w ${Math.min(ex.repMax, minR+1)} powt. w każdej serii.` };
}
/* Recent sessions of one exercise (newest first), for "N good sessions in a row" and stall detection. */
function recentEx(key, beforeDate, n){
  const ws = liveWorkouts().filter(w => w.date < beforeDate), out = [];
  for(let i=ws.length-1;i>=0 && out.length<n;i--){ const e = ws[i].exercises.find(x=>keyOf(x)===key && exStats(x).sets>0); if(e) out.push({ w:ws[i], ex:e }); }
  return out;
}
/* Periodization: a repeating cycle of weeks, each scaling the load (%) and adding or removing sets. */
const PERIOD_TEMPLATES = {
  up31:{ name:"Narastanie 3 + deload", weeks:[{name:"Tydzień 1",pct:100,sets:0},{name:"Tydzień 2",pct:102.5,sets:0},{name:"Tydzień 3",pct:105,sets:0},{name:"Deload",pct:60,sets:-1,deload:true}] },
  wave:{ name:"Fale: lekki, średni, ciężki", weeks:[{name:"Lekki",pct:90,sets:1},{name:"Średni",pct:95,sets:0},{name:"Ciężki",pct:102.5,sets:-1}] },
  block:{ name:"Bloki: objętość, siła, deload", weeks:[{name:"Objętość",pct:92.5,sets:1},{name:"Objętość",pct:95,sets:1},{name:"Siła",pct:102.5,sets:0},{name:"Siła",pct:105,sets:-1},{name:"Deload",pct:60,sets:-1,deload:true}] },
  dl6:{ name:"Deload co 6. tydzień", weeks:[...Array.from({length:5},(_,k)=>({name:`Tydzień ${k+1}`,pct:100,sets:0})),{name:"Deload",pct:60,sets:-1,deload:true}] }
};
const mondayOf = iso => { const d = new Date(iso+"T12:00:00"); d.setDate(d.getDate() - ((d.getDay()+6)%7)); return d.toISOString().slice(0,10); };
const weeksBetween = (a, b) => Math.round((new Date(mondayOf(b)+"T12:00:00") - new Date(mondayOf(a)+"T12:00:00")) / (7*864e5));
function periodWeek(date){
  const p = S.settings.period;
  if(!p || !p.on || !p.weeks || !p.weeks.length || !p.start) return null;
  const n = p.weeks.length, k = weeksBetween(p.start, date);
  const idx = ((k % n) + n) % n;
  return Object.assign({ idx, n }, p.weeks[idx]);
}
const weekLabel = wk => `${esc(wk.name)} · tydz. ${wk.idx+1}/${wk.n}${wk.pct!==100?` · ${fmtKg(wk.pct)}%`:""}${wk.sets?` · ${wk.sets>0?"+":""}${wk.sets} ${plural(Math.abs(wk.sets),"seria","serie","serii")}`:""}`;
/* ---------- pro periodization: a week-by-week prescription per exercise ----------
   pe.cycle = { unit:"%"|"kg", max, inc, start, weeks:[{ name, deload, g:[{ s:sets, r:reps, v:% of max or kg, rir, plus }] }] }
   Weeks follow the calendar from `start` and repeat. Every finished cycle whose planned reps were all done adds `inc` to the max. */
const grp = (s, r, v, rir, plus) => ({ s, r, v, rir:rir??null, plus:!!plus });
const CYCLES = {
  str:{ name:"Siła, 4 tyg.", weeks:[["Tydzień 1",[4,6,72.5,3]],["Tydzień 2",[4,5,77.5,2]],["Tydzień 3",[5,3,85,1]],["Deload",[2,5,60,4]]] },
  hyp:{ name:"Masa, 5 tyg.", weeks:[["Tydzień 1",[3,10,62.5,3]],["Tydzień 2",[4,10,65,2]],["Tydzień 3",[4,9,67.5,2]],["Tydzień 4",[5,8,70,1]],["Deload",[2,10,50,5]]] },
  block:{ name:"Bloki: masa, siła, szczyt, 9 tyg.", weeks:[["Masa 1",[4,8,67.5,3]],["Masa 2",[4,8,70,2]],["Masa 3",[5,7,72.5,2]],["Siła 1",[4,5,77.5,2]],["Siła 2",[5,4,82.5,2]],["Siła 3",[5,3,85,1]],["Szczyt 1",[4,2,90,1]],["Szczyt 2",[3,1,95,1]],["Deload",[2,5,60,4]]] },
  wave:{ name:"Falowa, 3 tyg.", weeks:[["Lekki",[3,8,67.5,3]],["Średni",[4,5,77.5,2]],["Ciężki",[5,3,85,1]]] },
  w531:{ name:"5/3/1, 4 tyg.", tm:.9, weeks:[["5+",[1,5,65],[1,5,75],[1,5,85,null,1]],["3+",[1,3,70],[1,3,80],[1,3,90,null,1]],["5/3/1+",[1,5,75],[1,3,85],[1,1,95,null,1]],["Deload",[1,5,40],[1,5,50],[1,5,60]]] }
};
const cycleWeeks = k => CYCLES[k].weeks.map(([name, ...g]) => ({ name, deload:name==="Deload", g:g.map(x=>grp(...x)) }));
const addDays = (iso, n) => { const d = new Date(iso+"T12:00:00"); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
/* Best estimated one-rep max of the last 90 days, or worked out from the planned weight when there is no history. */
function guessMax(pe){
  const since = addDays(today(), -90), k = keyOf(pe); let m = 0;
  for(const w of liveWorkouts()) if(w.date>=since) for(const e of w.exercises) if(keyOf(e)===k && typeOf(e)==="weight") m = Math.max(m, exStats(e).best);
  return roundLoad(m || e1rm(pe.weight||0, pe.repMax||1) || 0);
}
const newCycle = pe => ({ unit:"%", max:guessMax(pe), inc:pe.inc||2.5, start:mondayOf(today()), weeks:cycleWeeks("str") });
function cycleGoalsMet(ex){ const g = ex.sets.filter(s=>s.goal!=null); return g.length>0 && g.length >= (ex.targetSets||0) && g.every(s=>(s.r||0) >= s.goal && (s.w||0) >= (s.pw||0)); }
/* How many earlier cycles were done as planned; deload weeks don't count either way. */
function cyclesPassed(pe, before){
  const cy = pe.cycle, k = keyOf(pe), seen = {};
  for(const w of liveWorkouts()) for(const e of w.exercises) if(e.cyc && !e.deload && keyOf(e)===k && e.cyc.start===cy.start && e.cyc.no<before && exStats(e).sets) seen[e.cyc.no] = seen[e.cyc.no]!==false && cycleGoalsMet(e);
  return Object.values(seen).filter(Boolean).length;
}
function cycleAt(pe, date){
  const cy = pe && pe.cycle;
  if(!cy || !cy.weeks || !cy.weeks.length || typeOf(pe)!=="weight" || progOfEx(pe)!=="cycle") return null;
  const n = cy.weeks.length, k = Math.max(0, weeksBetween(cy.start, date)), idx = k % n, no = Math.floor(k/n), wk = cy.weeks[idx];
  const max = (cy.max||0) + (cy.unit==="kg" ? 0 : (cy.inc||0)*cyclesPassed(pe, no)), add = cy.unit==="kg" ? (cy.inc||0)*cyclesPassed(pe, no) : 0;
  const g = wk.g.map(x => Object.assign({}, x, { w: cy.unit==="kg" ? (x.v||0) + add : roundLoad(max*(x.v||0)/100) }));
  return { idx, no, n, wk, max, g, start:cy.start, before: weeksBetween(cy.start, date) < 0 };
}
const groupText = x => `${x.s} × ${x.r}${x.plus?"+":""} przy ${fmtKg(x.w)} kg${x.rir!=null?` (RIR ${x.rir})`:""}`;
const cycleText = c => c.g.map(groupText).join(", ");
function compare(ex, workout){
  const prev = previousEx(keyOf(ex), workout.date, workout.id);
  if(!prev) return null;
  const a = exStats(prev.ex), b = exStats(ex);
  return { prev, d:{ top:b.top-a.top, reps:b.reps-a.reps, sets:b.sets-a.sets, vol:b.vol-a.vol } };
}
function chip(val, unit, label){
  if(val==null) return "";
  const r = Math.round(val*100)/100;
  const cls = r>0?"up":r<0?"down":"same";
  const sign = r>0?"+":"";
  return `<span class="chip ${cls}">${label} ${sign}${r.toLocaleString("pl-PL")}${unit}</span>`;
}
function bandChip(d){ return `<span class="chip ${d>0?"up":d<0?"down":"same"}">Guma ${d>0?"słabsza":d<0?"mocniejsza":"ta sama"}</span>`; }

/* Achievements are derived from the log, so they stay correct after edits on any device. */
function achievements(workouts){
  const out = []; const best = {}; const first = {}; const gainHit = {};
  workouts.forEach((w, i) => {
    const n = i+1;
    if(n===1) out.push({ date:w.date, kind:"count", t:"Pierwszy trening zapisany", d:"Każdy progres zaczyna się od pierwszego wpisu." });
    if([5,10,25,50,100,200].includes(n)) out.push({ date:w.date, kind:"count", t:`${n} treningów`, d:"Regularność robi robotę." });
    for(const ex of w.exercises){
      const st = exStats(ex); if(!st.sets) continue;
      const k = keyOf(ex);
      const t = typeOf(ex);
      if(!(k in first)) first[k] = st.top;
      if(k in best && st.top > best[k] && st.top>0){
        if(t==="band") out.push({ date:w.date, kind:"pr", t:`Słabsza guma: ${ex.name}`, d:`Teraz ${fmtVal(ex, st.top).toLowerCase()}, wcześniej ${fmtVal(ex, best[k]).toLowerCase()}.` });
        else out.push({ date:w.date, kind:"pr", t:`Nowy rekord: ${ex.name} ${fmtVal(ex, st.top)}`, d:`Poprzednio najwięcej ${fmtVal(ex, best[k])}.` });
      }
      best[k] = Math.max(best[k]||0, st.top);
      const gain = st.top - first[k];
      const steps = t==="time" ? [10,20,30,60,90] : t==="weight" ? [5,10,20,30,50] : [];
      for(const g of steps){
        const key = k+":"+g;
        if(gain>=g && !gainHit[key]){ gainHit[key]=1; out.push({ date:w.date, kind:"gain", t:`+${g} ${t==="time"?"s":"kg"} na ${ex.name}`, d:`Od ${fmtVal(ex, first[k])} do ${fmtVal(ex, st.top)}.` }); }
      }
      const sg = suggestion(ex);
      if(sg && sg.kind==="up") out.push({ date:w.date, kind:"done", t:`Cel zrobiony: ${ex.name}`, d: sg.text });
    }
  });
  // Totals and habits across the whole log
  let tonnage = 0, sets = 0, firstVid = false, firstInsta = false; const tonHit = {}, setHit = {};
  const weekOf = iso => { const d = new Date(iso+"T12:00:00"); const day = (d.getDay()+6)%7; d.setDate(d.getDate()-day); return d.toISOString().slice(0,10); };
  const weeks = {};
  workouts.forEach(w => {
    weeks[weekOf(w.date)] = (weeks[weekOf(w.date)]||0) + 1;
    if(weeks[weekOf(w.date)]===3) out.push({ date:w.date, kind:"count", t:"3 treningi w jednym tygodniu", d:"Pełny tydzień roboty." });
    for(const ex of w.exercises){
      const st = exStats(ex); sets += st.sets; if(typeOf(ex)==="weight") tonnage += st.vol;
      for(const s of ex.sets){
        if(s.video && !firstVid){ firstVid = true; out.push({ date:w.date, kind:"done", t:"Pierwszy nagrany film", d:`${ex.name}. Technika pod kontrolą.` }); }
        if(s.video && s.insta && s.insta.ok && !firstInsta){ firstInsta = true; out.push({ date:w.date, kind:"pr", t:"🎥 Pierwszy film na Insta", d:`${ex.name} przeszło listę kontrolną.` }); }
      }
      if(typeOf(ex)==="band" && ex.sets.some(s=>setDone(ex,s) && s.b>=bands().length)) {
        const k = "free:"+keyOf(ex); if(!tonHit[k]){ tonHit[k]=1; out.push({ date:w.date, kind:"pr", t:`Bez gumy: ${ex.name}`, d:"Pełne powtórzenia bez odciążenia." }); }
      }
    }
    for(const t of [1000,5000,10000,25000,50000,100000]) if(tonnage>=t && !tonHit[t]){ tonHit[t]=1; out.push({ date:w.date, kind:"gain", t:`${fmtKg(t/1000)} t podniesione łącznie`, d:"Suma kg × powtórzeń ze wszystkich treningów." }); }
    for(const n of [100,500,1000]) if(sets>=n && !setHit[n]){ setHit[n]=1; out.push({ date:w.date, kind:"count", t:`${n} serii`, d:"Każda seria się liczy." }); }
  });
  // weeks in a row with at least one workout
  const ks = Object.keys(weeks).sort(); let run = 1, hit = {};
  for(let i=1;i<ks.length;i++){
    const prev = new Date(ks[i-1]+"T12:00:00"); prev.setDate(prev.getDate()+7);
    run = prev.toISOString().slice(0,10)===ks[i] ? run+1 : 1;
    for(const n of [4,8,12,26,52]) if(run===n && !hit[n]){ hit[n]=1; out.push({ date:ks[i], kind:"done", t:`${n} tygodni z rzędu`, d:"Bez przerwy, co tydzień przynajmniej jeden trening." }); }
  }
  out.sort((a,b)=> a.date<b.date?-1:a.date>b.date?1:0);
  return out.reverse();
}
function gains(workouts){
  const m = {};
  for(const w of workouts) for(const ex of w.exercises){
    const st = exStats(ex); if(!st.sets || !st.top || typeOf(ex)==="hs") continue;
    const k = keyOf(ex);
    if(!m[k]) m[k] = { ex, name:ex.name, from:st.top, best:st.top };
    m[k].best = Math.max(m[k].best, st.top); m[k].name = ex.name; m[k].ex = ex;
  }
  return Object.values(m).map(g => { const t = typeOf(g.ex);
    return { name:g.name, unit: t==="time"?"s":t==="band"?"guma":"kg", from:g.from, best:g.best, gain:g.best-g.from,
      label: t==="band" ? (g.best>g.from ? `${g.best-g.from} ${plural(g.best-g.from,"guma","gumy","gum")} mniej` : "ta sama guma") : `+${fmtKg(g.best-g.from)} ${t==="time"?"s":"kg"}`,
      range: `${fmtVal(g.ex,g.from)} → ${fmtVal(g.ex,g.best)}` }; });
}

function mySummary(){
  const ws = liveWorkouts();
  return { name: S.name || "Ja", workouts: ws.length, last: ws.length? ws[ws.length-1].date : null,
    gains: gains(ws), achievements: achievements(ws).slice(0, 25), updatedAt: Date.now() };
}

/* ---------- sync (Supabase) ---------- */
/* Local storage is the source of truth on each device; Supabase mirrors it so the
   iPhone, the computer and the brother's account see the same data. Newer updatedAt wins. */
const CFG = window.DP_CONFIG || {};
const Sync = { sb:null, user:null, uid:null, state:"off", athletes:{}, pending:new Map(), writing:new Set(), pulling:false, configured:false };
function setSync(state, text){
  Sync.state = state;
  $("#sync").innerHTML = `<span class="dot ${state}"></span><span>${esc(text)}</span>`;
}
async function initSync(){
  Sync.configured = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
  if(!Sync.configured){
    if(CFG.supabaseUrl && CFG.supabaseAnonKey) Sync.lastError = "Nie udało się wczytać modułu logowania. Dotknij ↻ u góry, żeby odświeżyć aplikację.";
    setSync("off","Tylko to urządzenie"); softRender(); return; }
  if(!/^https:\/\/.+\.supabase\.co\/?$/.test(CFG.supabaseUrl)){ Sync.configured = false; Sync.lastError = "W config.js pole supabaseUrl musi być adresem w stylu https://xxxx.supabase.co"; setSync("off","Błąd konfiguracji"); return; }
  try{
    Sync.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth:{ persistSession:true, autoRefreshToken:true } });
    const { data } = await Sync.sb.auth.getSession();
    onAuth(data.session);
  }catch(e){ Sync.configured = false; Sync.lastError = "Nie udało się połączyć z Supabase: " + ((e && e.message) || e); setSync("off","Błąd konfiguracji"); softRender(); return; }
  softRender();
  if(!Sync.uid) checkGoogle();
  Sync.sb.auth.onAuthStateChange((_e, session) => onAuth(session));
  document.addEventListener("visibilitychange", () => { if(document.visibilityState==="visible") pull(); });
  window.addEventListener("online", () => pull());
  setInterval(() => { if(document.visibilityState==="visible") pull(); }, 60000);
}
function onAuth(session){
  const id = session && session.user ? session.user.id : null;
  if(id === Sync.uid) return;
  Sync.user = session ? session.user : null; Sync.uid = id;
  if(!id){ Sync.athletes = {}; setSync("off","Niezalogowany"); softRender(); return; }
  Sync.pushedAll = false; pull();
}
async function pull(){
  if(!Sync.sb || !Sync.uid || Sync.pulling) return;
  if(!navigator.onLine){ setSync("off","Offline, zapisano lokalnie"); return; }
  Sync.pulling = true; setSync("busy","Synchronizacja…");
  try{
    const [ws, ps] = await Promise.all([
      Sync.sb.from("workouts").select("id,data,updated_at").eq("user_id", Sync.uid),
      Sync.sb.from("profiles").select("id,name,plan,settings,friends,friends_at,summary,updated_at"),
    ]);
    if(ws.error) throw ws.error; if(ps.error) throw ps.error;
    let changed = false; const remote = {};
    for(const row of ws.data){
      remote[row.id] = row.updated_at || 0;
      const local = S.workouts[row.id];
      if(!local || (row.updated_at||0) > (local.updatedAt||0)){ S.workouts[row.id] = row.data; changed = true; }
    }
    const a = {};
    for(const p of ps.data) a[p.id] = { name:p.name, summary:p.summary };
    Sync.athletes = a;
    const mine = ps.data.find(p => p.id===Sync.uid);
    if(mine){
      if(mine.plan && (mine.plan.updatedAt||0) > (S.plan.updatedAt||0)){ S.plan = mine.plan; S.samplePlan = false; changed = true; }
      if(mine.name && !S.name) S.name = mine.name;
      if(mine.settings && (mine.settings.updatedAt||0) > (S.settings.updatedAt||0)){ S.settings = Object.assign(SETTINGS_DEFAULTS(), mine.settings); applyTheme(); changed = true; }
      if(Array.isArray(mine.friends) && (mine.friends_at||0) > (S.friendsAt||0)){ S.friends = mine.friends; S.friendsAt = mine.friends_at; }
    }
    // push whatever this device has that the server lacks or has older
    for(const w of Object.values(S.workouts)) if(!w.sample && (!(w.id in remote) || remote[w.id] < (w.updatedAt||0))) queueWorkout(w.id);
    if(!mine || (mine.updated_at||0) < (S.profileAt||0) || !Sync.pushedAll) queueAthlete();
    Sync.pushedAll = true;
    saveLocal();
    Sync.lastError = null; Sync.lastOk = Date.now();
    setSync("ok","Zsynchronizowano");
    if(changed || UI.tab==="settings") softRender();
  }catch(e){ Sync.lastError = (e && (e.message || e.hint)) || String(e); setSync("off","Błąd synchronizacji, zapisano lokalnie"); if(UI.tab==="settings") softRender(); }
  finally{ Sync.pulling = false; }
}
function queueWorkout(id){
  const w = S.workouts[id];
  if(!Sync.sb || !Sync.uid || !w || w.sample) return;
  schedule("w:"+id, async () => { const cur = S.workouts[id]; const r = await Sync.sb.from("workouts").upsert({ user_id:Sync.uid, id, data:cur, updated_at:cur.updatedAt||Date.now() }); if(r.error) throw r.error; });
}
function queueAthlete(){
  S.profileAt = Date.now();
  if(!Sync.sb || !Sync.uid) return;
  schedule("a", async () => { const r = await Sync.sb.from("profiles").upsert({ id:Sync.uid, name:S.name||"", plan:S.plan, settings:S.settings, friends:S.friends, friends_at:S.friendsAt||0, summary:mySummary(), updated_at:Date.now() }); if(r.error) throw r.error; });
}
/* One write at a time per row, coalesced after a short pause. */
function schedule(key, fn){
  clearTimeout(Sync.pending.get(key));
  Sync.pending.set(key, setTimeout(async function run(){
    if(Sync.writing.has(key)){ Sync.pending.set(key, setTimeout(run, 600)); return; }
    Sync.pending.delete(key); Sync.writing.add(key); setSync("busy","Zapisywanie…");
    try{ await fn(); if(!Sync.pending.size) setSync("ok","Zsynchronizowano"); }
    catch(e){ Sync.lastError = (e && e.message) || String(e); setSync("off", navigator.onLine ? "Błąd zapisu, zapisano lokalnie" : "Offline, zapisano lokalnie"); }
    finally{ Sync.writing.delete(key); }
  }, 1200));
}
function touchWorkout(w){ w.updatedAt = Date.now(); saveLocal(); queueWorkout(w.id); queueAthlete(); }
function touchPlan(){ S.plan.updatedAt = Date.now(); S.samplePlan = false; saveLocal(); queueAthlete(); }
/* Google sign-in shows only once the provider is switched on in Supabase, so the button never leads to an error page. */
async function checkGoogle(){
  try{ const r = await fetch(CFG.supabaseUrl.replace(/\/$/,"") + "/auth/v1/settings", { headers:{ apikey:CFG.supabaseAnonKey } });
    const j = await r.json(); const on = !!(j.external && j.external.google);
    if(on !== !!Sync.google){ Sync.google = on; if(UI.tab==="settings" && !Sync.uid) softRender(); } }catch(e){ /* offline: keep the other sign-in options */ }
}
async function googleSignIn(){
  const r = await Sync.sb.auth.signInWithOAuth({ provider:"google", options:{ redirectTo: location.origin + location.pathname } });
  if(r.error) $("#auth-msg").textContent = r.error.message;
}
/* Passwordless: Supabase e-mails a one-time link; opening it signs in on that device. */
async function magicLink(){
  const email = $("#auth-email").value.trim(), msg = $("#auth-msg");
  if(!/^\S+@\S+\.\S+$/.test(email)){ msg.textContent = "Wpisz swój e-mail, a wyślę link do logowania."; $("#auth-email").focus(); return; }
  msg.textContent = "Wysyłam link…";
  const r = await Sync.sb.auth.signInWithOtp({ email, options:{ emailRedirectTo: location.origin + location.pathname } });
  msg.textContent = r.error ? (/rate|seconds/i.test(r.error.message) ? "Za dużo prób. Poczekaj minutę i spróbuj znowu." : r.error.message)
    : "Link wysłany. Zaloguje Cię w przeglądarce, w której go otworzysz. W aplikacji z ekranu początkowego iPhone’a zaloguj się hasłem.";
}
async function signIn(mode){
  const email = $("#auth-email").value.trim(), password = $("#auth-pass").value;
  const msg = $("#auth-msg");
  if(!email || password.length < 6){ msg.textContent = "Podaj e-mail i hasło (min. 6 znaków)."; return; }
  msg.textContent = mode==="up" ? "Zakładanie konta…" : "Logowanie…";
  const r = mode==="up" ? await Sync.sb.auth.signUp({ email, password }) : await Sync.sb.auth.signInWithPassword({ email, password });
  if(r.error){ msg.textContent = r.error.message.includes("Invalid login") ? "Zły e-mail albo hasło." : r.error.message; return; }
  if(mode==="up" && !r.data.session){ msg.textContent = "Konto założone. Potwierdź adres w mailu, potem się zaloguj."; return; }
  toast("Zalogowano"); render();
}
/* The clip itself stays in the phone's gallery. The log keeps only a small thumbnail, the file name, length and dates,
   so nothing is copied into the database or a second time onto the device. A web page cannot reopen a gallery item
   on its own, so after a reload the person picks it again. Clips added before this change still play from where they are. */
function readVideo(url){
  return new Promise(res => {
    const v = document.createElement("video"); let done = false;
    const end = o => { if(done) return; done = true; clearTimeout(tm); v.removeAttribute("src"); v.load(); res(o); };
    const dur = () => isFinite(v.duration) ? Math.round(v.duration) : null;
    const tm = setTimeout(() => end({ thumb:null, dur:dur() }), 6000);
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.setAttribute("playsinline","");
    v.onerror = () => end({ thumb:null, dur:null });
    v.onloadeddata = () => { v.currentTime = Math.min(0.5, (v.duration||1)/2); };
    v.onseeked = () => { let thumb = null; try{ const c = document.createElement("canvas"), k = 120/Math.max(v.videoWidth, v.videoHeight);
        c.width = Math.round(v.videoWidth*k); c.height = Math.round(v.videoHeight*k); c.getContext("2d").drawImage(v,0,0,c.width,c.height); thumb = c.toDataURL("image/jpeg", .6); }catch(e){}
      end({ thumb, dur:dur() }); };
    v.src = url; v.load();
  });
}
function linkFile(v, f){ if(VDB.urls[v.key]) URL.revokeObjectURL(VDB.urls[v.key]); VDB.files[v.key] = f; return (VDB.urls[v.key] = URL.createObjectURL(f)); }
const fmtStamp = ms => new Date(ms).toLocaleString("pl-PL", { day:"numeric", month:"long", year:"numeric", hour:"2-digit", minute:"2-digit" });
function videoInfo(v){
  const when = v.shot ? `Nagrany ${fmtStamp(v.shot)}` : v.at ? `Dodany ${fmtStamp(v.at)}` : "";
  return [when, v.dur!=null ? `${Math.floor(v.dur/60)}:${String(v.dur%60).padStart(2,"0")}` : "", v.name].filter(Boolean).map(esc).join(" · ");
}
function videoTools(s, id){
  const v = s.video;
  if(!v) return `<label class="btn sm">${ICON.cam} Dodaj film<input type="file" accept="video/*" data-video="${id}" hidden></label>`;
  const card = v.gallery ? `<div class="vid-card">${v.thumb ? `<img src="${esc(v.thumb)}" alt="Miniatura filmu">` : ""}<span class="small muted">${videoInfo(v)}</span></div>` : "";
  const fresh = VDB.files[v.key] ? `<button class="btn sm" data-savevid="${id}">Zapisz film w telefonie</button><span class="small muted">Tylko jeśli nagrałeś go przez aplikację. Film wybrany ze Zdjęć już tam jest.</span>` : "";
  return `${card}<button class="btn sm" data-sticker="${id}">${ICON.cam} Film i naklejka</button><button class="btn sm ghost danger" data-rmvid="${id}">${v.gallery ? "Odepnij film" : "Usuń film"}</button>${v.gallery ? fresh : `<span class="chip">${v.remote ? "w chmurze" : "w aplikacji"}</span>`}`;
}
function openFindVideo(i, j){
  const v = S.workouts[UI.activeId].exercises[i].sets[j].video;
  $("#modal-root").innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Film w galerii"><div class="sheet te">
    <div class="row between"><h2>Film jest w Zdjęciach</h2><button class="btn sm ghost" data-teclose aria-label="Zamknij">✕</button></div>
    <div class="vid-card big">${v.thumb ? `<img src="${esc(v.thumb)}" alt="Miniatura filmu">` : ""}<span>${videoInfo(v)}</span></div>
    <p class="small muted" style="margin:0">Dotknij przycisku i wskaż ten film. Poznasz go po miniaturze i dacie. W aplikacji Zdjęcia możesz też wyszukać datę nagrania.</p>
    <div class="row"><label class="btn primary">Wybierz z galerii<input type="file" accept="video/*" data-relink="${i}.${j}" hidden></label><button class="btn ghost" data-teclose>Anuluj</button></div>
  </div></div>`;
}
function removeVideo(v){ if(v){ if(VDB.urls[v.key]) URL.revokeObjectURL(VDB.urls[v.key]); delete VDB.urls[v.key]; delete VDB.files[v.key]; if(v.gallery) return; vdel(v.key); if(v.remote && Sync.sb) Sync.sb.storage.from("videos").remove([v.remote]); } }

/* ---------- local video store (IndexedDB) ---------- */
const VDB = { db:null, urls:{}, files:{} };
function vdb(){ return VDB.db || (VDB.db = new Promise((res, rej) => { try{ const r = indexedDB.open("dp-videos",1); r.onupgradeneeded=()=>r.result.createObjectStore("v"); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }catch(e){ rej(e); } })); }
async function vget(key){ try{ const db = await vdb(); return await new Promise((res)=>{ const r=db.transaction("v").objectStore("v").get(key); r.onsuccess=()=>res(r.result||null); r.onerror=()=>res(null); }); }catch(e){ return null; } }
async function vdel(key){ try{ const db = await vdb(); db.transaction("v","readwrite").objectStore("v").delete(key); }catch(e){} }
async function videoUrl(v){
  if(!v) return null;
  if(VDB.urls[v.key]) return VDB.urls[v.key];
  const b = await vget(v.key);
  if(b) return (VDB.urls[v.key] = URL.createObjectURL(b));
  if(v.remote && Sync.sb){ const r = await Sync.sb.storage.from("videos").createSignedUrl(v.remote, 3600); if(!r.error) return (VDB.urls[v.key] = r.data.signedUrl); }
  return null;
}

/* ---------- UI shell ---------- */
const TABS = [ ["train","Trening",ICON.train], ["cal","Kalendarz",ICON.cal], ["plan","Plan",ICON.plan], ["stats","Statystyki",ICON.stats], ["settings","Ustawienia",ICON.gear] ];
function renderTabs(){
  const html = TABS.map(([k,l,i]) => `<button data-tab="${k}" aria-current="${UI.tab===k}">${i}<span>${l}</span></button>`).join("");
  document.querySelectorAll("nav.tabs").forEach(n => n.innerHTML = html);
}
let toastT;
function toast(msg){ let t=$(".toast"); if(!t){ t=document.createElement("div"); t.className="toast"; t.setAttribute("role","status"); document.body.appendChild(t); } t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true, 2600); }
function render(){
  renderTabs();
  const app = $("#app");
  if(UI.tab==="settings") UI.tab = "settings";
  const v = { train: viewTrain, cal: viewCalendar, plan: viewPlan, stats: viewStats, settings: viewSettings }[UI.tab] || viewTrain;
  app.innerHTML = v();
  afterRender();
  saveLocal();
}
/* Re-render from a remote update, but never under the user's fingers. */
function softRender(){
  const a = document.activeElement;
  if(a && a.closest && a.closest("#app") && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { Sync.dirtyView = true; return; }
  if($("#modal-root").children.length) { Sync.dirtyView = true; return; }
  render();
}
document.addEventListener("focusout", () => setTimeout(() => { if(Sync.dirtyView && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))){ Sync.dirtyView=false; if(UI.tab!=="train" || !UI.activeId) render(); } }, 50));

/* ---------- view: train ---------- */
function viewTrain(){
  const w = UI.activeId && S.workouts[UI.activeId];
  if(w && !w.deleted) return viewWorkout(w);
  UI.activeId = null;
  const ws = liveWorkouts();
  const days = S.plan.days.map(d => {
    const last = [...ws].reverse().find(x => x.dayId===d.id);
    return `<button class="day-btn" data-start="${d.id}"><strong>${esc(d.name)}</strong><span class="small muted">${d.exercises.length} ${plural(d.exercises.length,"ćwiczenie","ćwiczenia","ćwiczeń")}</span><span class="small muted">${last ? "Ostatnio " + fmtDate(last.date) : "Jeszcze nie robiony"}</span></button>`;
  }).join("");
  const hist = ws.slice().reverse().slice(0, 40).map(histItem).join("");
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) && !(window.navigator.standalone || matchMedia("(display-mode: standalone)").matches);
  return `
  ${ios && !UI.hideInstall ? `<div class="banner info">${ICON.info}<span style="flex:1">Na iPhonie dotknij <strong>Udostępnij</strong>, potem <strong>Do ekranu początkowego</strong>. Aplikacja otworzy się jak zwykła apka, na pełnym ekranie.</span><button class="btn sm ghost" data-hideinstall aria-label="Ukryj">✕</button></div>` : ""}
  ${weekStrip(ws)}
  ${todayPlanned()}
  <section class="card">
    <div class="row between"><h2>Nowy trening</h2>${S.samplePlan?'<span class="sample-tag">Przykładowy plan</span>':""}</div>
    <div class="row"><label class="field" style="max-width:200px"><span class="label">Dzień</span><input type="date" id="start-date" value="${UI.startDate||today()}"></label>${periodWeek(UI.startDate||today()) ? `<span class="chip accent wk">${weekLabel(periodWeek(UI.startDate||today()))}</span>` : ""}</div>
    ${S.plan.days.length ? `<div class="days">${days}</div>` : `<div class="empty">Nie masz jeszcze planu. <button class="btn primary" data-tab="plan">Ułóż plan</button></div>`}
    <button class="btn te-cta" data-textentry><span class="te-ico">✍</span><span><strong>Wpisz trening z listy</strong><span class="small muted">Bez planu: „Wyciskanie 3x8 60kg”, linia po linii</span></span></button>
    ${S.samplePlan ? `<p class="small muted" style="margin:0">To przykładowy plan. Zmień go w zakładce Plan na swój.</p>`:""}
  </section>
  <section class="card">
    <div class="row between"><h2>Historia</h2><span class="small muted num">${ws.length} ${plural(ws.length,"trening","treningi","treningów")}</span></div>
    ${ws.length ? `<div class="hist">${hist}</div>` : `<div class="empty"><span>Tu pojawią się Twoje treningi z porównaniem do poprzednich.</span><span class="small">Wybierz dzień powyżej, żeby zapisać pierwszy.</span></div>`}
  </section>`;
}
/* ---------- calendar ----------
   S.plan.cal = { "2026-12-28": [dayId, …] } travels with the plan. A planned training counts as done
   once there is a workout of that plan day on that date. */
const planDay = id => S.plan.days.find(d=>d.id===id);
const calOn = date => ((S.plan.cal||{})[date]||[]).filter(planDay);
function calSet(date, ids){ const c = S.plan.cal || (S.plan.cal = {}); if(ids.length) c[date] = ids; else delete c[date]; }
function calDrop(date, id){ const l = calOn(date).slice(), k = l.indexOf(id); if(k>=0) l.splice(k, 1); calSet(date, l); }
function calMove(from, to, id){ if(from===to) return; calDrop(from, id); if(!calOn(to).includes(id)) calSet(to, calOn(to).concat(id)); }
/* Everything on one date: finished workouts plus planned ones not done yet. */
function calDay(date, ws){
  const done = ws.filter(w=>w.date===date && !w.sample), ids = done.map(w=>w.dayId);
  return { done, plan: calOn(date).filter(id=>!ids.includes(id)) };
}
const longDate = iso => new Date(iso+"T12:00:00").toLocaleDateString("pl-PL", { weekday:"long", day:"numeric", month:"long" });
function todayPlanned(){
  const t = today(), ws = liveWorkouts(), now = calDay(t, ws).plan;
  const card = (id, date, label) => `<button class="hist-item cal-next" ${date===t ? `data-calstart="${date}|${id}"` : `data-calgo="${date}"`}><div class="hist-main"><span class="label">${label}</span><br><strong>${esc(planDay(id).name)}</strong></div><span class="chip accent">${date===t ? "Zacznij" : "Zobacz"}</span></button>`;
  if(now.length) return `<section class="card">${now.map(id=>card(id, t, "Dziś w planie")).join("")}</section>`;
  const next = Object.keys(S.plan.cal||{}).filter(d=>d>t && calDay(d, ws).plan.length).sort()[0];
  return next ? `<section class="card">${card(calDay(next, ws).plan[0], next, `Następny trening: ${longDate(next)}`)}</section>` : "";
}
/* What the app would prescribe for a plan day on a date, from history and cycles as they stand now. */
function dayForecast(day, date){
  return slotGroups(day).map(g => { const e = buildEx(pickVariant(g), date), t = typeOf(e);
    const what = e.cyc ? e.cyc.text : t==="hs" ? `${e.targetSets} ${plural(e.targetSets,"seria","serie","serii")}` : t==="time" ? `${e.targetSets} × ${e.secGoal} s`
      : `${e.targetSets} × ${e.goalReps||e.repMax} ${t==="band" ? `(${bandName(e.sets[0].b).toLowerCase()})` : `przy ${fmtKg(e.sets[0].w)} kg`}`;
    return `<li><strong>${esc(e.name||"(bez nazwy)")}</strong> <span class="muted num">${esc(what)}</span></li>`; }).join("");
}
const WD = ["Pn","Wt","Śr","Cz","Pt","So","Nd"];
const WDL = ["Poniedziałek","Wtorek","Środa","Czwartek","Piątek","Sobota","Niedziela"];
let CAL_UNDO = null;
const calSnap = () => JSON.stringify({ cal:S.plan.cal||{}, week:S.plan.calWeek||null });
/* Which training belongs to which weekday (0 = Monday): a plan day id, "auto" (next in turn) or "" (rest). */
function calWeek(){
  const w = S.plan.calWeek, spread = { 1:[0], 2:[0,3], 3:[0,2,4], 4:[0,1,3,4], 5:[0,1,2,3,4], 6:[0,1,2,3,4,5] }[S.plan.days.length] || [0,1,2,3,4,5,6];
  return WD.map((_, k) => { const v = w ? w[k] : (S.plan.days[spread.indexOf(k)]||{}).id; return v==="auto" || planDay(v) ? v : ""; });
}
function viewCalendar(){
  if(!S.plan.days.length) return `<section class="card"><h2>Kalendarz</h2><div class="empty">Najpierw ułóż dni treningowe, a potem rozłożysz je w kalendarzu. <button class="btn primary" data-tab="plan">Ułóż plan</button></div></section>`;
  const t = today(), sel = UI.calSel || t, month = UI.calMonth || sel.slice(0,7), ws = liveWorkouts();
  const first = month+"-01", start = mondayOf(first), cells = [];
  for(let d = start; d.slice(0,7)<=month || cells.length%7; d = addDays(d, 1)) cells.push(d);
  const cell = d => { const x = calDay(d, ws), late = d<t;
    const did = w => w.exercises.some(e=>exStats(e).sets); // opened but with nothing logged is not done yet
    const items = x.done.map(w=>`<i class="${did(w)?"ok":late?"late":"todo"}">${esc(w.dayName)}</i>`).concat(x.plan.map(id=>`<i class="${late?"late":"todo"}">${esc(planDay(id).name)}</i>`));
    const say = [longDate(d)].concat(x.done.map(w=>`${w.dayName}, ${did(w)?"zrobiony":"zaczęty, bez serii"}`), x.plan.map(id=>`${planDay(id).name}, ${late?"nie zrobiony":"zaplanowany"}`)).join(", ");
    return `<button class="cal-d ${d.slice(0,7)!==month?"out":""} ${d===t?"today":""}" data-calsel="${d}" aria-pressed="${d===sel}" aria-label="${esc(say)}"><b>${+d.slice(8)}</b>${items.slice(0,2).join("")}${items.length>2?`<small>+${items.length-2}</small>`:""}</button>`; };
  const name = new Date(first+"T12:00:00").toLocaleDateString("pl-PL", { month:"long", year:"numeric" });
  const x = calDay(sel, ws), free = S.plan.days.filter(d=>!calOn(sel).includes(d.id));
  const week = calWeek(), weeks = UI.calWeeks || 8, from = UI.calFrom && UI.calFrom>=t ? UI.calFrom : t;
  return `
  <section class="card">
    <div class="row between cal-head"><button class="btn sm" data-calmon="-1" aria-label="Poprzedni miesiąc">‹</button><h2>${esc(name.charAt(0).toUpperCase()+name.slice(1))}</h2><button class="btn sm" data-calmon="1" aria-label="Następny miesiąc">›</button></div>
    <div class="cal">${WD.map(d=>`<span class="cal-w">${d}</span>`).join("")}${cells.map(cell).join("")}</div>
    <div class="row small muted cal-key"><span><i class="ok"></i>zrobiony</span><span><i class="todo"></i>zaplanowany</span><span><i class="late"></i>nie zrobiony</span>${month!==t.slice(0,7)||sel!==t?`<button class="btn sm ghost" data-calgo="${t}">Dziś</button>`:""}</div>
  </section>
  <section class="card" id="cal-day">
    <h2>${esc(longDate(sel).replace(/^./, c=>c.toUpperCase()))}</h2>
    ${x.done.map(histItem).join("")}
    ${x.plan.map(id=>{ const d = planDay(id), k = `${sel}|${id}`; return `<div class="cal-plan">
      <div class="row between"><strong>${esc(d.name)}</strong><span class="chip ${sel<t?"down":"accent"}">${sel<t?"nie zrobiony":"zaplanowany"}</span></div>
      <ul class="cal-ex">${dayForecast(d, sel<t?t:sel)}</ul>
      <div class="row"><button class="btn sm primary" data-calstart="${k}">${sel===t?"Zacznij trening":"Zrób dzisiaj"}</button><label class="row cal-mv"><span class="small muted">Przenieś na</span><input type="date" data-calmove="${k}" value="${sel}"></label><button class="btn sm ghost danger" data-calrm="${k}">Usuń</button></div></div>`; }).join("")}
    ${x.plan.length && sel>t ? `<p class="small muted" style="margin:0">Ciężary są liczone z tego, co masz zapisane dziś, więc po kolejnych treningach mogą się zmienić.</p>` : ""}
    ${!x.done.length && !x.plan.length ? `<p class="small muted" style="margin:0">Na ten dzień nic nie zaplanowano.</p>` : ""}
    ${free.length ? `<span class="label">Przypisz trening do tego dnia</span><div class="row">${free.map(d=>`<button class="btn sm" data-caladd="${sel}|${d.id}">+ ${esc(d.name)}</button>`).join("")}</div>` : ""}
  </section>
  <section class="card">
    <h2>Rozłóż treningi</h2>
    <p class="small muted" style="margin:0">Wybierz trening na każdy dzień tygodnia. „Po kolei” wstawia następny trening z planu.</p>
    <div class="cal-wd">${WDL.map((d,k)=>`<label class="${week[k]?"on":""}"><span>${d}</span><select data-calwd="${k}"><option value="">Wolne</option>${S.plan.days.map(o=>`<option value="${esc(o.id)}" ${week[k]===o.id?"selected":""}>${esc(o.name)}</option>`).join("")}<option value="auto" ${week[k]==="auto"?"selected":""}>Po kolei</option></select></label>`).join("")}</div>
    <div class="set-grid"><label class="field"><span class="label">Od dnia</span><input type="date" id="cal-from" min="${t}" value="${from}"></label><label class="field"><span class="label">Ile tygodni</span><input type="text" data-num inputmode="numeric" id="cal-weeks" value="${weeks}"></label></div>
    <div class="row"><button class="btn primary" data-calfill>Rozłóż w kalendarzu</button>${CAL_UNDO?`<button class="btn" data-calundo>Cofnij</button>`:""}<button class="btn ghost danger" data-calreset>Resetuj kalendarz</button></div>
    <p class="small muted" style="margin:0">Zastąpi to treningi już zaplanowane w tym okresie. Reset usuwa wszystkie zaplanowane treningi i układ tygodnia. Zrobione treningi zawsze zostają.</p>
  </section>`;
}
function calFill(){
  const week = calWeek(), t = today(), from = UI.calFrom && UI.calFrom>=t ? UI.calFrom : t, weeks = UI.calWeeks || 8;
  if(!week.some(Boolean)){ toast("Wybierz trening przynajmniej na jeden dzień tygodnia."); return; }
  CAL_UNDO = calSnap();
  const ws = liveWorkouts(), end = addDays(from, weeks*7); let k = 0;
  // carry on the rotation after the last training done or planned before the start
  const before = Object.keys(S.plan.cal||{}).filter(d=>d<from && d>=t).sort().pop(), lastW = ws.filter(w=>!w.sample && planDay(w.dayId) && w.date<=from).pop();
  const lastId = before ? calOn(before).slice(-1)[0] : lastW && lastW.dayId, at = S.plan.days.findIndex(d=>d.id===lastId);
  if(at>=0) k = at+1;
  let n = 0;
  for(let d = from; d<end; d = addDays(d, 1)){
    const what = week[(new Date(d+"T12:00:00").getDay()+6)%7], hit = what && !ws.some(w=>w.date===d && !w.sample);
    calSet(d, hit ? [what==="auto" ? S.plan.days[k++ % S.plan.days.length].id : what] : []); if(hit) n++;
  }
  UI.calSel = null; UI.calMonth = from.slice(0,7); touchPlan(); render(); window.scrollTo(0,0);
  toast(`Zaplanowano ${n} ${plural(n,"trening","treningi","treningów")}`);
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-calsel],[data-calmon],[data-calgo],[data-caladd],[data-calrm],[data-calstart],[data-calfill],[data-calundo],[data-calreset]"); if(!el) return;
  const d = el.dataset;
  if(d.calsel){ UI.calSel = d.calsel; UI.calMonth = d.calsel.slice(0,7); }
  else if(d.calmon){ const c = new Date((UI.calMonth || (UI.calSel||today()).slice(0,7))+"-15T12:00:00"); c.setMonth(c.getMonth() + +d.calmon); UI.calMonth = c.toISOString().slice(0,7); }
  else if(d.calgo){ UI.tab = "cal"; UI.calSel = d.calgo; UI.calMonth = null; }
  else if("calfill" in d){ calFill(); return; }
  else if("calreset" in d){ CAL_UNDO = calSnap(); S.plan.cal = {}; S.plan.calWeek = WD.map(()=>""); touchPlan(); toast("Kalendarz wyczyszczony. Możesz to cofnąć."); }
  else if("calundo" in d){ const o = JSON.parse(CAL_UNDO); S.plan.cal = o.cal; if(o.week) S.plan.calWeek = o.week; else delete S.plan.calWeek; CAL_UNDO = null; touchPlan(); toast("Przywrócono poprzedni kalendarz"); }
  else {
    const [date, id] = (d.caladd||d.calrm||d.calstart).split("|");
    if(d.caladd) calSet(date, calOn(date).concat(id));
    else if(d.calrm) calDrop(date, id);
    else { calMove(date, today(), id); touchPlan(); UI.startDate = null; UI.tab = "train"; startWorkout(id); return; }
    CAL_UNDO = null; touchPlan();
  }
  const keep = Object.entries(d)[0], y = window.scrollY; render(); window.scrollTo(0, d.calgo ? 0 : y);
  const back = keep && document.querySelector(`[data-${keep[0]}="${CSS.escape(keep[1])}"]`); if(back) back.focus({ preventScroll:true });
});
document.addEventListener("change", e => {
  const t = e.target;
  if(t.dataset.calwd){ const w = calWeek(); w[+t.dataset.calwd] = t.value; S.plan.calWeek = w; t.closest("label").classList.toggle("on", !!t.value); touchPlan(); }
  else if(t.id==="cal-from"){ UI.calFrom = t.value; saveLocal(); }
  else if(t.id==="cal-weeks"){ UI.calWeeks = Math.min(52, Math.max(1, Math.round(num(t.value)||8))); t.value = UI.calWeeks; saveLocal(); }
  else if(t.dataset.calmove && t.value){ const [date, id] = t.dataset.calmove.split("|"); if(t.value===date) return; calMove(date, t.value, id); CAL_UNDO = null; UI.calSel = t.value; UI.calMonth = null; touchPlan(); render(); toast(`Przeniesiono na ${fmtDate(t.value)}`); }
});
function weekStrip(ws){
  if(!ws.length) return "";
  const mon = mondayOf(today()), thisW = ws.filter(w=>w.date>=mon);
  const sets = thisW.reduce((a,w)=>a+w.exercises.reduce((b,e)=>b+exDone(e),0),0);
  let streak = 0; const weeks = new Set(ws.map(w=>mondayOf(w.date)));
  for(let d = new Date(mon+"T12:00:00"); ; d.setDate(d.getDate()-7)){ const k = d.toISOString().slice(0,10); if(weeks.has(k)) streak++; else if(k!==mon) break; if(streak>520) break; }
  const last = ws[ws.length-1];
  return `<div class="tiles wk-strip">
    <div class="tile"><span class="label">Ten tydzień</span><b>${thisW.length}</b><span class="small muted">${plural(thisW.length,"trening","treningi","treningów")}</span></div>
    <div class="tile"><span class="label">Serie</span><b>${sets}</b><span class="small muted">w tym tygodniu</span></div>
    <div class="tile"><span class="label">Tygodnie z rzędu</span><b>${streak}</b><span class="small muted">ostatni ${fmtDate(last.date)}</span></div>
  </div>`;
}
function histItem(w){
  let up=0, down=0;
  for(const ex of w.exercises){ const c = compare(ex, w); if(!c) continue; if(c.d.top>0 || (c.d.top===0 && c.d.reps>0)) up++; else if(c.d.top<0 || c.d.reps<0) down++; }
  const st = w.exercises.map(exStats); const vol = st.reduce((a,s)=>a+s.vol,0);
  const fats = st.filter(s=>s.fat!=null).map(s=>s.fat);
  return `<button class="hist-item" data-open="${w.id}">
    <div class="hist-date num">${fmtDate(w.date)}<span>${dow(w.date)}</span></div>
    <div class="hist-main"><strong>${esc(w.dayName)}</strong><div class="small muted num">${st.reduce((a,s)=>a+s.sets,0)} serii · ${fmtKg(vol)} kg objętości${fats.length?` · zmęczenie ${(fats.reduce((a,b)=>a+b,0)/fats.length).toFixed(1)}/10`:""}</div></div>
    <div class="cmp">${w.exercises.some(e=>e.sets.some(s=>s.video && s.insta && s.insta.ok))?'<span class="chip up" title="Film na Instagrama">🎥</span>':""}${up?`<span class="chip up">${up} w górę</span>`:""}${down?`<span class="chip down">${down} w dół</span>`:""}${w.sample?'<span class="sample-tag">przykład</span>':""}</div>
  </button>`;
}
/* Exercises sharing a slot label in one day (e.g. two "A1") are interchangeable variants:
   each workout takes the one done longest ago, so they alternate week to week. */
function slotGroups(day){
  const groups = [], bySlot = {};
  for(const pe of day.exercises){
    const k = (pe.slot||"").trim().toUpperCase();
    if(k && bySlot[k]){ bySlot[k].push(pe); continue; }
    const g = [pe]; groups.push(g); if(k) bySlot[k] = g;
  }
  return groups;
}
function lastDone(pe){ const k = keyOf(pe); const ws = liveWorkouts(); for(let i=ws.length-1;i>=0;i--) if(ws[i].exercises.some(e=>keyOf(e)===k && exStats(e).sets)) return ws[i].date; return ""; }
function pickVariant(group){ return group.reduce((best, pe) => lastDone(pe) < lastDone(best) ? pe : best, group[0]); }
/* Sets up today's exercise from the last session of the same name: progression method, the
   "good sessions in a row" rule, deload after a stall, then this week's periodization on top.
   `base` is the load before the week's % so cycles don't compound into the progression. */
function buildEx(pe, date, alts){
  const t = typeOf(pe), method = progOfEx(pe), st = S.settings, wk = periodWeek(date), key = keyOf(pe);
  const cyc = cycleAt(pe, date);
  if(cyc){
    const sets = cyc.g.flatMap(x => Array.from({ length:Math.max(1, x.s||1) }, () => ({ w:x.w, pw:x.w, goal:x.r, plus:x.plus||undefined, r:null, rir:null, rate:null, fat:null, note:"", video:null })));
    const reps = cyc.g.map(x=>x.r||1);
    return { exId:pe.id, name:pe.name, type:t, slot:(pe.slot||"").trim().toUpperCase(), alts: alts && alts.length>1 ? alts : undefined, targetSets:sets.length,
      repMin:Math.min(...reps), repMax:Math.max(...reps), inc:pe.inc, prog:"cycle", tempo:pe.tempo ?? st.tempo, goalReps:null, hint:null, deload:cyc.wk.deload||undefined,
      cyc:{ start:cyc.start, no:cyc.no, idx:cyc.idx, n:cyc.n, name:cyc.wk.name, text:cycleText(cyc), date }, sets };
  }
  const plan = { type:t, prog:pe.prog||"", repMin:pe.repMin, repMax:pe.repMax, inc:pe.inc, incUnit:pe.incUnit||"", incPct:pe.incPct, secInc:pe.secInc, rirTarget:pe.rirTarget, baseSets:pe.sets, maxSets:pe.maxSets };
  const baseOf = x => x.base!=null && x.pct && x.pct!==100 ? x.base : exStats(x).top;
  const judge = x => x.deload ? null : suggestion(Object.assign({}, x, plan, { targetSets:x.targetSets||pe.sets, progSets:x.progSets ?? x.targetSets }));
  let base = pe.weight, band = pe.band ?? 0, secGoal = pe.secGoal || 20, sets = pe.sets, goalReps = method==="keep" ? pe.repMax : pe.repMin;
  const hints = [];
  const prev = previousEx(key, date+"~", null);
  // A start value changed in the plan after the last workout beats what that workout would suggest.
  const edited = !!prev && (pe.startAt||0) > (prev.w.createdAt||0);
  if(prev){
    const pex = prev.ex, sg = edited || typeOf(pex)!==t ? null : judge(pex);
    if(method==="sets") sets = Math.max(pe.sets, pex.progSets ?? pex.targetSets ?? pe.sets);
    const same = !edited && typeOf(pex)===t;
    if(same && t==="weight") base = baseOf(pex);
    if(same && t==="band"){ const bs = pex.sets.filter(s=>setDone(pex,s)).map(s=>s.b??0); band = bs.length ? Math.max(...bs) : band; }
    if(same && t==="time") secGoal = Math.max(pex.secGoal||0, secGoal);
    const minR = Math.min(...pex.sets.filter(s=>setDone(pex,s)).map(s=>s.r||0));
    goalReps = t==="time"||t==="hs" ? null : !same ? goalReps : Math.min(pe.repMax, Math.max(pe.repMin, (isFinite(minR)?minR:pe.repMin-1)+1));
    let up = sg && sg.kind==="up";
    const need = Math.max(1, st.needOk||1);
    if(up && need>1 && !sg.addSet){
      const rec = recentEx(key, date+"~", need);
      let ok = 0; for(const r of rec){ const g = judge(r.ex); if(!g || g.kind!=="up" || (t==="weight" && baseOf(r.ex)!==base)) break; ok++; }
      if(ok < need){ up = false; hints.push(`cel zrobiony ${ok} z ${need} razy z rzędu, zostajesz przy tym obciążeniu`); }
    }
    if(up){
      if(sg.nextSets) sets = sg.nextSets;
      if(sg.addSet){ goalReps = sg.nextReps; hints.push(`+1 seria (${sets}), bo ostatnio zrobiłeś komplet`); }
      else if(t==="weight"){ const inc = incFor(plan, base); base += inc; goalReps = sg.nextReps; hints.push(`+${fmtKg(inc)} kg i cel ${sg.nextReps} powt., bo ostatnio zrobiłeś komplet`); }
      else if(t==="band"){ band = sg.nextB; goalReps = sg.nextReps; hints.push(`słabsza guma (${bandName(sg.nextB).toLowerCase()}) i cel ${sg.nextReps} powt., bo ostatnio zrobiłeś komplet`); }
      else if(t==="time"){ secGoal = sg.nextSec; hints.push(`cel ${sg.nextSec} s, bo ostatnio wszystkie serie trwały ${pex.secGoal||secGoal} s lub dłużej`); }
    } else if(t==="weight" && st.deloadAfter>0 && sg){
      const rec = recentEx(key, date+"~", st.deloadAfter);
      const stalled = rec.length===st.deloadAfter && rec.every(r => !r.ex.deload && baseOf(r.ex)===base && (judge(r.ex)||{}).kind!=="up")
        && exStats(rec[0].ex).reps <= exStats(rec[rec.length-1].ex).reps;
      if(stalled){ const nb = roundLoad(base * (1 - (st.deloadPct||10)/100)); hints.push(`${st.deloadAfter} ${plural(st.deloadAfter,"trening","treningi","treningów")} bez postępu, więc zjazd o ${fmtKg(st.deloadPct||10)}% (${fmtKg(base)} → ${fmtKg(nb)} kg)`); base = nb; goalReps = pe.repMin; if(method==="sets") sets = pe.sets; }
    }
  }
  const progSets = sets;
  const weight = t==="weight" && wk ? roundLoad(base * wk.pct / 100) : base;
  if(wk){ sets = Math.max(1, sets + (wk.sets||0)); if(wk.deload) hints.push(`tydzień deload: ${fmtKg(wk.pct)}% ciężaru, nie walcz o rekordy`); else if(wk.pct!==100 && t==="weight") hints.push(`${wk.name}: ${fmtKg(wk.pct)}% ciężaru bazowego ${fmtKg(base)} kg`); }
  return { exId:pe.id, name:pe.name, type:t, slot:(pe.slot||"").trim().toUpperCase(), alts: alts && alts.length>1 ? alts : undefined,
    targetSets:sets, progSets, baseSets:pe.sets, maxSets:pe.maxSets, repMin:pe.repMin, repMax:pe.repMax, inc:pe.inc, incUnit:pe.incUnit||"", incPct:pe.incPct, rirTarget:pe.rirTarget,
    prog:pe.prog||"", tempo: t==="time"||t==="hs" ? undefined : (pe.tempo ?? st.tempo),
    base: t==="weight" ? base : undefined, pct: wk ? wk.pct : 100, deload: wk && wk.deload ? true : undefined, week: wk ? wk.name : undefined,
    secGoal: t==="time" ? secGoal : undefined, secInc: pe.secInc, goalReps, hint: hints.join("; ") || null,
    sets: Array.from({length:sets}, () => t==="hs" ? { ok:false, note:"", video:null } : t==="time" ? { sec:null, rate:null, fat:null, note:"", video:null }
      : t==="band" ? { b:band, r:null, rir:null, rate:null, fat:null, note:"", video:null }
      : { w:weight, r:null, rir:null, rate:null, fat:null, note:"", video:null }) };
}

/* Plan changes reach the workout in progress too, as long as nothing has been logged for that exercise. */
function planToWorkout(pe){
  const w = UI.activeId && S.workouts[UI.activeId]; if(!w || w.deleted) return;
  let hit = false;
  w.exercises.forEach((x, i) => {
    if(x.exId!==pe.id || keyOf(x)!==keyOf(pe) || x.sets.some(s=>setDone(x, s) || s.video || s.note)) return;
    w.exercises[i] = buildEx(pe, w.date, x.alts); hit = true;
  });
  if(hit) touchWorkout(w);
}

/* ---------- typing a workout as a list ----------
   One exercise per line, e.g. "Wyciskanie leżąc 3x8 60kg", "Przysiad 100kg 5, 5, 4",
   "Wiosłowanie 60kg×10, 65kg×8", "Podciąganie 3x10", "Plank 3x45s", "Stanie na rękach 4 serie".
   Names are matched to the history (ignoring case and Polish letters), so progress keeps counting. */
const fold = t => String(t||"").trim().toLowerCase().replace(/\s+/g," ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
function knownNames(){
  const m = new Map();
  for(const d of S.plan.days) for(const e of d.exercises) if(e.name && !m.has(fold(e.name))) m.set(fold(e.name), { name:e.name, type:typeOf(e), pe:e });
  for(const w of liveWorkouts()) for(const e of w.exercises) if(e.name && !m.has(fold(e.name))) m.set(fold(e.name), { name:e.name, type:typeOf(e) });
  return m;
}
function matchName(name, known){
  const k = fold(name); if(!k) return null;
  if(known.has(k)) return Object.assign({ how:"exact" }, known.get(k));
  const c = [...known.entries()].filter(([kk]) => kk.startsWith(k + " ") || kk.startsWith(k));
  return c.length===1 ? Object.assign({ how:"prefix" }, c[0][1]) : null;
}
function parseSpec(spec){
  const out = { sets:[], rir:null, count:null, w:null, band:null };
  let x = " " + spec.toLowerCase().replace(/×/g,"x").replace(/(\d+),(\d+)\s*kg/g,"$1.$2kg") + " ";
  if(/bez gumy/.test(x)){ out.band = bands().length; x = x.replace(/bez gumy/g," "); }
  bands().forEach((b,k)=>{ const n = fold(b.name); if(n && fold(x).includes(n)){ out.band = k; } });
  x = x.replace(/guma\s+\S+/g," ");
  x = x.replace(/rir\s*(\d+)/g, (_,a)=>{ out.rir = +a; return " "; });
  x = x.replace(/(\d+)\s*seri\w*/g, (_,a)=>{ out.count = +a; return " "; });
  x = x.replace(/(\d+)\s*x\s*(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*(?:kg)?/g, (_,a,b,c)=>{ for(let k=0;k<+a;k++) out.sets.push({ w:+c, r:+b }); return " "; });
  x = x.replace(/(\d+(?:\.\d+)?)\s*kg\s*x\s*(\d+)/g, (_,a,b)=>{ out.sets.push({ w:+a, r:+b }); return " "; });
  x = x.replace(/(\d+)\s*x\s*(\d+)\s*(?:s|sek|sec|sekund\w*)(?=[\s,;]|$)/g, (_,a,b)=>{ for(let k=0;k<+a;k++) out.sets.push({ sec:+b }); return " "; });
  const pairs = []; x = x.replace(/(\d+(?:\.\d+)?)\s*x\s*(\d+)/g, (_,a,b)=>{ pairs.push([+a,+b]); return " "; });
  x = x.replace(/@\s*(\d+(?:\.\d+)?)\s*(?:kg)?|(\d+(?:\.\d+)?)\s*kg/g, (_,a,b)=>{ out.w = +(a||b); return " "; });
  const secs = []; x = x.replace(/(\d+)\s*(?:s|sek|sec|sekund\w*)(?=[\s,;]|$)/g, (_,a)=>{ secs.push(+a); return " "; });
  const nums = (x.match(/\d+/g)||[]).map(Number);
  if(pairs.length){
    const setsReps = out.w!=null || (pairs.length===1 && pairs[0][0]<=10 && Number.isInteger(pairs[0][0]));
    pairs.forEach(([a,b]) => { if(setsReps) for(let k=0;k<a;k++) out.sets.push({ w:out.w, r:b }); else out.sets.push({ w:a, r:b }); });
  }
  secs.forEach(v => out.sets.push({ sec:v }));
  if(!out.sets.length && nums.length){
    if(out.count && nums.length===1) for(let k=0;k<out.count;k++) out.sets.push({ w:out.w, r:nums[0] });
    else nums.forEach(r => out.sets.push({ w:out.w, r }));
  }
  out.sets.forEach(st => { if(st.w==null && out.w!=null) st.w = out.w; if(out.rir!=null && st.r!=null) st.rir = out.rir; });
  return out;
}
function parseList(text){
  const known = knownNames();
  return text.split(/\n/).map(raw => {
    let line = raw.replace(/^\s*(?:(?:[-•*·–]|\d+[.)])\s+)+/, "").trim();
    if(!line || !/[a-ząćęłńóśźż]/i.test(line) || /^\S+\s+\d{4}-\d{2}-\d{2}$/.test(line)) return null;
    const m = /(^|[\s:;–-])(?=@?\d)/.exec(line);
    const name = (m ? line.slice(0, m.index) : line).replace(/[\s:;–-]+$/,"").trim();
    const spec = m ? line.slice(m.index) : "";
    if(!name) return { raw:line, bad:true };
    const hit = matchName(name, known), ps = parseSpec(spec);
    let type = hit ? hit.type : "weight";
    if(ps.sets.some(st=>st.sec!=null)) type = "time";
    else if(!ps.sets.length && ps.count && (!hit || hit.type==="hs" || hit.type==="time")) type = hit && hit.type==="time" ? "time" : "hs";
    else if(type==="time" || type==="hs") type = ps.sets.length ? "weight" : type;
    if(ps.band!=null && type==="weight") type = "band";
    return { raw:line, name: hit ? hit.name : name.charAt(0).toUpperCase() + name.slice(1), typed:name, hit, type, ps };
  }).filter(Boolean);
}
function itemSummary(it){
  const p = it.ps, n = p.sets.length;
  if(it.type==="hs") return `${p.count || n || 1} ${plural(p.count || n || 1,"seria","serie","serii")}`;
  if(!n) return p.count ? `${p.count} ${plural(p.count,"seria","serie","serii")} do uzupełnienia` : "serie do uzupełnienia na treningu";
  if(it.type==="time") return p.sets.map(st=>`${st.sec} s`).join(", ");
  if(it.type==="band") return p.sets.map(st=>st.r).join(", ") + ` powt. · ${bandName(p.band ?? 0).toLowerCase()}`;
  return p.sets.map(st=>`${st.w!=null?fmtKg(st.w)+" kg × ":""}${st.r}`).join(", ");
}
function itemToEx(it, date){
  const ty = it.type, p = it.ps, pe = it.hit && it.hit.pe && typeOf(it.hit.pe)===ty ? it.hit.pe : null;
  const prev = previousEx(keyOf({ name:it.name }), date+"~", null);
  const blank = () => ty==="hs" ? { ok:false, note:"", video:null } : ty==="time" ? { sec:null, rate:null, fat:null, note:"", video:null }
    : ty==="band" ? { b:p.band ?? (prev && prev.ex.sets[0] ? prev.ex.sets[0].b : 0) ?? 0, r:null, rir:null, rate:null, fat:null, note:"", video:null }
    : { w: p.w ?? (prev ? exStats(prev.ex).top : null), r:null, rir:null, rate:null, fat:null, note:"", video:null };
  let sets;
  if(ty==="hs") sets = Array.from({ length: p.count || p.sets.length || 1 }, () => ({ ok:true, note:"", video:null }));
  else if(p.sets.length) sets = p.sets.map(st => ty==="time" ? { sec:st.sec, rate:null, fat:null, note:"", video:null }
    : ty==="band" ? { b:p.band ?? 0, r:st.r, rir:st.rir??null, rate:null, fat:null, note:"", video:null }
    : { w:st.w ?? 0, r:st.r, rir:st.rir??null, rate:null, fat:null, note:"", video:null });
  else sets = Array.from({ length: p.count || (pe ? pe.sets : 3) }, blank);
  const reps = p.sets.map(st=>st.r).filter(v=>v!=null);
  const base = pe ? buildEx(pe, date) : { exId:"x-"+uid(), name:it.name, type:ty, targetSets:sets.length,
    repMin: reps.length ? Math.min(...reps) : (prev ? prev.ex.repMin : 8), repMax: reps.length ? Math.max(...reps) : (prev ? prev.ex.repMax : 12),
    inc: prev ? prev.ex.inc : 2.5, prog:"", tempo: ty==="weight"||ty==="band" ? S.settings.tempo : undefined,
    secGoal: ty==="time" ? Math.max(...p.sets.map(st=>st.sec||0), prev ? prev.ex.secGoal||0 : 0, 0) || 20 : undefined, goalReps:null, hint:null };
  base.name = it.name;
  if(base.cyc){
    // keep the cycle's goals, so a workout typed as a list still counts towards finishing the cycle
    const typed = p.sets.length || p.count ? sets : base.sets;
    typed.forEach((x, i) => { const pl = base.sets[i]; if(!pl || typed===base.sets) return; x.goal = pl.goal; x.pw = pl.pw; x.plus = pl.plus; if(p.sets[i] ? p.sets[i].w==null : p.w==null) x.w = pl.w; });
    base.sets = typed;
  } else base.sets = sets; if(pe && p.sets.length) base.hint = null;
  return base;
}
function teDraftPreview(){
  const box = $("#te-prev"), ta = $("#te-text"); if(!box || !ta) return;
  UI.teDraft = ta.value; saveLocal();
  const items = parseList(ta.value);
  box.innerHTML = items.length ? items.map(it => it.bad ? `<div class="te-item bad"><span>Nie rozumiem: ${esc(it.raw)}</span></div>`
    : `<div class="te-item"><div><strong>${esc(it.name)}</strong> ${it.hit ? `<span class="chip up">${it.hit.how==="exact" ? "z historii" : "dopasowane"}</span>` : `<span class="chip">nowe</span>`} <span class="chip">${esc(TYPES[it.type].replace(/ \(.*\)/,""))}</span></div><div class="small muted num">${esc(itemSummary(it))}</div></div>`).join("")
    : `<p class="small muted" style="margin:0">Podgląd pojawi się, gdy zaczniesz pisać.</p>`;
  const btn = $("[data-teadd]"); const ok = items.filter(it=>!it.bad).length;
  if(btn){ btn.disabled = !ok; btn.textContent = ok ? `Dodaj ${ok} ${plural(ok,"ćwiczenie","ćwiczenia","ćwiczeń")}` : "Dodaj"; }
}
function openTextEntry(){
  const inWorkout = !!(UI.activeId && S.workouts[UI.activeId]);
  $("#modal-root").innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Wpisz z listy"><div class="sheet te">
    <div class="row between"><h2>${inWorkout ? "Dodaj ćwiczenia z listy" : "Wpisz trening z listy"}</h2><button class="btn sm ghost" data-teclose aria-label="Zamknij">✕</button></div>
    ${inWorkout ? "" : `<div class="row"><label class="field" style="flex:1 1 160px"><span class="label">Nazwa treningu</span><input type="text" id="te-name" value="${esc(UI.teName || "Trening")}"></label><label class="field" style="max-width:170px"><span class="label">Data</span><input type="date" id="te-date" value="${UI.startDate || today()}"></label></div>`}
    <label class="field"><span class="label">Jedno ćwiczenie w linii</span><textarea id="te-text" rows="7" autocapitalize="sentences" placeholder="Wyciskanie leżąc 3x8 60kg&#10;Przysiad 100kg 5, 5, 4&#10;Wiosłowanie 60kg×10, 65kg×8&#10;Podciąganie 3x10&#10;Plank 3x45s&#10;Stanie na rękach 4 serie">${esc(UI.teDraft || "")}</textarea></label>
    <details class="small muted"><summary>Jak pisać</summary><p style="margin:6px 0 0">„3x8 60kg” to 3 serie po 8 przy 60 kg. „60kg×10, 65kg×8” to każda seria osobno. „100kg 5, 5, 4” to powtórzenia w kolejnych seriach. „3x45s” to serie na czas. Dopisz „rir 2”, nazwę gumy albo „bez gumy”. Sama nazwa ćwiczenia doda je z pustymi seriami do uzupełnienia.</p></details>
    <div id="te-prev" class="te-prev"></div>
    <div class="row"><button class="btn primary" data-teadd disabled>Dodaj</button><button class="btn ghost" data-teclose>Anuluj</button></div>
  </div></div>`;
  teDraftPreview(); const ta = $("#te-text"); ta.focus(); const n = ta.value.length; try{ ta.setSelectionRange(n,n); }catch(e){}
}
function commitTextEntry(){
  const items = parseList(($("#te-text")||{}).value || "").filter(it=>!it.bad); if(!items.length) return;
  let w = UI.activeId && S.workouts[UI.activeId];
  if(!w){ const date = ($("#te-date") && $("#te-date").value) || today(), name = (($("#te-name") && $("#te-name").value) || "Trening").trim() || "Trening";
    UI.teName = name; w = { id:uid(), date, dayId:null, dayName:name, createdAt:Date.now(), note:"", exercises:[] }; S.workouts[w.id] = w; UI.activeId = w.id; UI.tab = "train"; }
  items.forEach(it => w.exercises.push(itemToEx(it, w.date)));
  UI.teDraft = ""; $("#modal-root").innerHTML = ""; touchWorkout(w); render();
  toast(`Dodano ${items.length} ${plural(items.length,"ćwiczenie","ćwiczenia","ćwiczeń")}`);
}
function workoutText(w){
  const lines = [`${w.dayName} ${w.date}`];
  for(const ex of w.exercises){ const t = typeOf(ex), done = ex.sets.filter(s=>setDone(ex,s)); if(!done.length) continue;
    const spec = t==="hs" ? `${done.length} ${plural(done.length,"seria","serie","serii")}` : t==="time" ? done.map(s=>`${fmtKg(s.sec)}s`).join(", ")
      : t==="band" ? done.map(s=>s.r).join(", ") + " " + (done[0].b >= bands().length ? "bez gumy" : "guma " + bandName(done[0].b))
      : done.map(s=>`${fmtKg(s.w)}kg×${s.r}`).join(", ");
    lines.push(`${ex.name} ${spec}`); }
  return lines.join("\n");
}
function startWorkout(dayId){
  const day = S.plan.days.find(d=>d.id===dayId); if(!day) return;
  const date = ($("#start-date") && $("#start-date").value) || today();
  const w = { id:uid(), date, dayId, dayName:day.name, createdAt:Date.now(), note:"",
    exercises: slotGroups(day).map(g => buildEx(pickVariant(g), date, g.map(pe=>pe.id))) };
  S.workouts[w.id] = w; UI.activeId = w.id; touchWorkout(w); render(); window.scrollTo(0,0);
}
function swapVariant(i){
  const w = S.workouts[UI.activeId], ex = w.exercises[i];
  if(!ex.alts) return;
  if(exStats(ex).sets){ toast("Masz już wpisane serie. Usuń je, żeby zamienić wariant."); return; }
  const all = S.plan.days.flatMap(d=>d.exercises);
  const opts = ex.alts.map(id=>all.find(pe=>pe.id===id)).filter(Boolean);
  if(opts.length<2) return;
  const cur = opts.findIndex(pe=>pe.id===ex.exId), next = opts[(cur+1) % opts.length];
  w.exercises[i] = buildEx(next, w.date, ex.alts); touchWorkout(w); rerenderEx(i);
}

function viewWorkout(w){
  const { d, n } = workoutProgress(w);
  return `
  <div class="wbar" id="wbar">
    <button class="btn sm ghost" data-close aria-label="Wróć">←</button>
    <div class="wbar-mid"><div class="row between"><strong>${esc(w.dayName)}</strong><span class="small num"><span class="wbar-n">${d}/${n}</span> serii</span></div><div class="wbar-track"><i class="wbar-fill" style="width:${n?Math.round(d/n*100):0}%"></i></div></div>
    <button class="btn sm primary" data-close>Zakończ</button>
  </div>
  <section class="card">
    <div class="row between">
      <button class="btn ghost sm" data-close>← Wróć</button>
      <span class="small muted">${Sync.state==="ok"?"Zapisuje się na bieżąco":"Zapisuje się na tym urządzeniu"}</span>
    </div>
    <div class="row between">
      <h2>${esc(w.dayName)}</h2>
      <label class="field" style="max-width:170px"><span class="label">Data</span><input type="date" data-wf="date" value="${w.date}"></label>
    </div>
    ${periodWeek(w.date) ? `<div class="row"><span class="chip accent wk">${weekLabel(periodWeek(w.date))}</span></div>` : ""}
    <div class="row between">
      ${!S.settings.details ? "" : `<div class="seg" role="group" aria-label="Widok">${[["list","☰ Lista"],["detail","Szczegóły"]].map(([k,l])=>`<button data-wview="${k}" aria-pressed="${(UI.wview||"list")===k}">${l}</button>`).join("")}</div>`}
      <button class="btn sm" data-textentry>✍ Dodaj z listy</button>
    </div>
    ${!detailView() ? `<p class="small muted" style="margin:0">Dotknij ✓, gdy zrobisz serię: puste powtórzenia uzupełnią się celem. ${S.settings.details ? "Numer serii otwiera ocenę, zmęczenie, uwagi i film." : "Kamera przy numerze serii dodaje film."}</p>` : ""}
    ${w.sample?'<div class="banner warn">To przykładowy trening. Usuń przykłady w zakładce Statystyki.</div>':""}
  </section>
  ${w.exercises.map((ex,i)=>exCard(w,ex,i)).join("")}
  <section class="card">
    <label class="field"><span class="label">Notatka do treningu</span><textarea data-wf="note" placeholder="Samopoczucie, sen, co poprawić następnym razem">${esc(w.note)}</textarea></label>
    <div class="row"><button class="btn sm" data-textentry>✍ Dodaj ćwiczenia z listy</button><button class="btn sm ghost" data-copytext>Kopiuj jako tekst</button></div>
    <div class="row between">
      <button class="btn primary" data-close>Zakończ trening</button>
      <button class="btn danger" data-del="${w.id}">${UI.confirmDel===w.id?"Na pewno usunąć?":"Usuń trening"}</button>
    </div>
  </section>`;
}
function goalText(ex){
  const t = typeOf(ex);
  if(t==="hs") return `Cel: ${ex.targetSets} ${plural(ex.targetSets,"seria","serie","serii")}`;
  if(t==="time") return `Cel: ${ex.targetSets} × ${ex.secGoal||"?"} s`;
  if(ex.cyc) return `${esc(ex.cyc.name)} · tydz. ${ex.cyc.idx+1}/${ex.cyc.n} · ${esc(ex.cyc.text)}${ex.tempo ? ` · tempo ${esc(ex.tempo)}` : ""}`;
  const g = ex.goalReps ? ` · dziś celuj w ${ex.goalReps}` : "";
  return `Cel: ${ex.targetSets} × ${ex.repMin}–${ex.repMax} powt.${g}${ex.tempo ? ` · tempo ${esc(ex.tempo)}` : ""}`;
}
/* Renaming during a workout changes this workout only, unless "also in the plan" is ticked.
   Progress follows the name, so with no sets logged yet the exercise is rebuilt from the new name's history. */
function nameEditor(ex, i){
  const inPlan = !!findPlanEx(ex.exId);
  return `<div class="name-edit" data-nameedit="${i}">
    <label class="field"><span class="label">Nazwa ćwiczenia</span><input type="text" id="ex-name-${i}" value="${esc(ex.name)}" list="ex-names"></label>
    <datalist id="ex-names">${[...new Set(liveWorkouts().flatMap(w=>w.exercises.map(e=>e.name)).concat(S.plan.days.flatMap(d=>d.exercises.map(e=>e.name))))].filter(Boolean).map(n=>`<option value="${esc(n)}">`).join("")}</datalist>
    ${inPlan ? `<label class="row switch small"><input type="checkbox" id="ex-name-plan-${i}"><span>Zmień też w planie</span></label>` : ""}
    <div class="row"><button class="btn sm primary" data-savename="${i}">Zapisz</button><button class="btn sm ghost" data-cancelname>Anuluj</button></div>
    <p class="small muted" style="margin:0">Progres liczy się po nazwie. Wpisz nazwę, której używasz w historii, żeby porównanie i podpowiedzi działały dalej.</p>
  </div>`;
}
document.addEventListener("keydown", e => { const m = e.target.id && /^ex-name-(\d+)$/.exec(e.target.id); if(m && e.key==="Enter"){ e.preventDefault(); renameEx(+m[1]); } });
function renameEx(i){
  const w = S.workouts[UI.activeId], ex = w.exercises[i];
  const name = ($(`#ex-name-${i}`).value || "").trim(); if(!name){ toast("Nazwa nie może być pusta."); return; }
  const alsoPlan = $(`#ex-name-plan-${i}`) && $(`#ex-name-plan-${i}`).checked;
  const pe = findPlanEx(ex.exId);
  if(alsoPlan && pe){ pe.name = name; touchPlan(); }
  if(!exStats(ex).sets && pe){ const keep = { slot:ex.slot }; w.exercises[i] = Object.assign(buildEx(Object.assign({}, pe, { name }), w.date, ex.alts), keep); }
  else ex.name = name;
  UI.editName = null; touchWorkout(w); rerenderEx(i); toast(alsoPlan ? "Nazwa zmieniona w treningu i w planie" : "Nazwa zmieniona w tym treningu");
}
function exCard(w, ex, i){
  const prev = previousEx(keyOf(ex), w.date, w.id);
  const prevTxt = prev ? `Ostatnio (${fmtDate(prev.w.date)}): ${prev.ex.sets.filter(s=>setDone(prev.ex,s)).map(s=>fmtSet(prev.ex,s)).join(", ")}` : "Pierwszy raz to ćwiczenie";
  return `<section class="card excard ${detailView()?"":"compact"}" data-ex="${i}">
    <div class="ex-head">
      <div style="flex:1 1 220px;min-width:0">${UI.editName===i ? nameEditor(ex, i) : `<div class="row" style="gap:8px">${ex.slot?`<span class="chip accent">${esc(ex.slot)}</span>`:""}<h3>${esc(ex.name)}</h3><span class="chip exn ${exDone(ex)>=ex.sets.length&&ex.sets.length?"up":""}" data-exn="${i}">${exDone(ex)}/${ex.sets.length}</span><button class="btn sm ghost" data-editname="${i}" aria-label="Zmień nazwę ćwiczenia" title="Zmień nazwę">✎</button></div>`}<div class="small muted num">${goalText(ex)}</div>
        ${ex.alts ? `<button class="btn sm" style="margin-top:6px" data-swap="${i}">⇄ Zamień wariant</button>`:""}</div>
      <div class="lasttime num">${esc(prevTxt)}</div>
    </div>
    ${ex.hint?`<div class="banner info">${ICON.info}<span>Ustawione z progresją: ${esc(ex.hint)}.</span></div>`:""}
    ${detailView() ? `<div class="sets">${ex.sets.map((s,j)=>setRow(ex,s,i,j)).join("")}</div>` : `<div class="lsets">${listHead(ex)}${ex.sets.map((s,j)=>listRow(ex,s,i,j)).join("")}</div>`}
    <div class="row"><button class="btn sm" data-addset="${i}">+ Seria</button>${ex.sets.length>1?`<button class="btn sm ghost" data-rmset="${i}">− Usuń ostatnią</button>`:""}</div>
    <div data-sum="${i}">${exSummary(w, ex)}</div>
  </section>`;
}
function bandSelect(attr, val){ return `<select ${attr}>${bands().map((b,k)=>`<option value="${k}" ${val===k?"selected":""}>${esc(b.name)}</option>`).join("")}<option value="${bands().length}" ${val===bands().length?"selected":""}>Bez gumy</option></select>`; }
function setRow(ex, s, i, j){
  const t = typeOf(ex);
  const done = setDone(ex, s);
  if(t==="hs") return `<div class="set hs ${done?"done":""}" data-set="${i}.${j}">
    <div class="no num">${j+1}</div>
    <button class="btn hs-done ${done?"on":""}" data-hsdone="${i}.${j}" aria-pressed="${done}">${done?"✓ Seria zrobiona":"Zaznacz serię"}</button>
    <div class="full set-tools">
      ${videoTools(s, `${i}.${j}`)}
      ${s.video && s.insta && s.insta.ok ? '<span class="chip up">🎥 Na Insta</span>' : ""}
    </div>
  </div>`;
  const main = t==="time"
    ? `<label class="field" style="grid-column:span 3"><span class="label">Sekundy</span><input type="text" data-num inputmode="numeric" data-sf="sec" value="${s.sec??""}" placeholder="cel ${ex.secGoal||""} s"></label>`
    : `${t==="band" ? `<label class="field"><span class="label">Guma</span>${bandSelect('data-sf="b"', s.b)}</label>`
                    : `<label class="field"><span class="label">kg</span><input type="text" data-num inputmode="decimal" step="0.25" data-sf="w" value="${s.w??""}"></label>`}
       <label class="field"><span class="label">Powt.</span><input type="text" data-num inputmode="numeric" data-sf="r" value="${s.r??""}" placeholder="${s.goal!=null ? s.goal+(s.plus?"+":"") : ex.goalReps || (ex.repMin+"–"+ex.repMax)}"></label>
       <label class="field"><span class="label">RIR</span><input type="text" data-num inputmode="numeric" min="0" max="10" data-sf="rir" value="${s.rir??""}" placeholder="0–5"></label>`;
  return `<div class="set ${t} ${done?"done":""}" data-set="${i}.${j}">
    <div class="no num">${j+1}</div>
    ${main}
    ${setExtras(ex, s, i, j)}
  </div>`;
}
function setExtras(ex, s, i, j){
  const t = typeOf(ex);
  if(t==="hs" || !S.settings.details) return `<div class="full set-tools">
      ${videoTools(s, `${i}.${j}`)}
      ${s.video && s.insta && s.insta.ok ? '<span class="chip up">🎥 Na Insta</span>' : ""}</div>`;
  return `
    <div class="full set-extra">
      <div class="field"><span class="label">${t==="time"?"Technika (1–5)":"Jak poszło (1–5)"}</span><div class="rate">${[1,2,3,4,5].map(n=>`<button data-rate="${n}" class="${s.rate===n?"on":""}" aria-label="Ocena ${n}">${n}</button>`).join("")}</div></div>
      <label class="field"><span class="label">${t==="time"?"Ciężkość (1–10)":"Zmęczenie po serii"}</span><span class="fat"><input type="range" min="1" max="10" step="1" data-sf="fat" value="${s.fat??5}"><output class="num">${s.fat==null?"–":s.fat+"/10"}</output></span></label>
    </div>
    <div class="full set-tools">
      ${videoTools(s, `${i}.${j}`)}
      ${s.video && s.insta && s.insta.ok ? '<span class="chip up" title="Film nadaje się na Instagrama">🎥 Na Insta</span>' : ""}
      <button class="btn sm ghost" data-note="${i}.${j}">${s.note?"Uwagi ✎":"+ Uwagi techniczne"}</button>
    </div>
    ${(s.note || UI.noteOpen===`${i}.${j}`) ? `<label class="field full"><span class="label">Uwagi techniczne</span><textarea data-sf="note" placeholder="${t==="time"?"np. łokcie ugięte, za mocno wygięte plecy":"np. kolana uciekały do środka w 3. powtórzeniu"}">${esc(s.note)}</textarea></label>`:""}`;
}
/* ---------- compact list view: one line per set, steppers, one-tap ✓ ---------- */
function stepper(i, j, f, val, mode, ph){
  return `<div class="stp"><button type="button" class="stp-b" data-step="${i}.${j}.${f}.-1" aria-label="Mniej">−</button><input type="text" data-num inputmode="${mode}" step="any" data-sf="${f}" value="${val??""}" placeholder="${esc(ph??"")}"><button type="button" class="stp-b" data-step="${i}.${j}.${f}.1" aria-label="Więcej">+</button></div>`;
}
function listHead(ex){
  const t = typeOf(ex);
  if(t==="hs") return "";
  const a = t==="time" ? "Sekundy" : t==="band" ? "Guma" : "kg";
  return `<div class="lrow lhead"><span>#</span>${t==="time" ? `<span class="lspan">${a}</span>` : `<span>${a}</span><span>Powt.</span>`}<span>${t==="time"?"":"RIR"}</span><span>✓</span></div>`;
}
function listRow(ex, s, i, j){
  const t = typeOf(ex), done = setDone(ex, s), id = `${i}.${j}`, open = UI.openSet===id;
  const marks = (s.note?"✎":"") + (s.video?"🎥":"") + (s.rate?"★":"");
  const no = !S.settings.details && !s.video
    ? `<label class="lno vid" aria-label="Dodaj film do serii ${j+1}" title="Dodaj film"><b class="num">${j+1}</b>${ICON.cam}<input type="file" accept="video/*" data-video="${id}" hidden></label>`
    : `<button type="button" class="lno ${open?"on":""}" data-more="${id}" aria-label="Szczegóły serii ${j+1}" aria-expanded="${open}"><b class="num">${j+1}</b><small>${(S.settings.details ? marks : "🎥") || "⋯"}</small></button>`;
  let cells;
  if(t==="hs") cells = `<button class="btn hs-done ${done?"on":""} lwide" data-hsdone="${id}" aria-pressed="${done}">${done?"✓ Seria zrobiona":"Zaznacz serię"}</button>`;
  else {
    const a = t==="time" ? `<div class="lspan">${stepper(i,j,"sec",s.sec,"numeric",`${ex.secGoal||""} s`)}</div>`
      : (t==="band" ? bandSelect('data-sf="b"', s.b) : stepper(i,j,"w",s.w,"decimal","kg")) + stepper(i,j,"r",s.r,"numeric", s.goal!=null ? s.goal+(s.plus?"+":"") : ex.goalReps || (ex.repMin+"–"+ex.repMax));
    const rir = t==="time" ? "<span></span>" : `<input class="lrir" type="text" data-num inputmode="numeric" data-sf="rir" value="${s.rir??""}" placeholder="RIR" aria-label="RIR">`;
    cells = a + rir + `<button type="button" class="chk ${done?"on":""}" data-check="${id}" aria-pressed="${done}" aria-label="${done?"Cofnij serię":"Seria zrobiona"}">✓</button>`;
  }
  return `<div class="lrow ${t} ${done?"done":""}" data-set="${id}">${no}${cells}${open ? `<div class="ldet">${setExtras(ex, s, i, j)}</div>` : ""}</div>`;
}
/* Rating, fatigue, notes and the card view are optional extras, off unless switched on in settings. */
function detailView(){ return !!S.settings.details && UI.wview==="detail"; }
function exDone(ex){ return ex.sets.filter(s=>setDone(ex,s)).length; }
function workoutProgress(w){ let d=0, n=0; for(const ex of w.exercises){ n += ex.sets.length; d += exDone(ex); } return { d, n }; }
function updateProgress(){
  const w = UI.activeId && S.workouts[UI.activeId], el = $("#wbar"); if(!w || !el) return;
  const { d, n } = workoutProgress(w);
  el.querySelector(".wbar-n").textContent = `${d}/${n}`;
  el.querySelector(".wbar-fill").style.width = (n ? Math.round(d/n*100) : 0) + "%";
  w.exercises.forEach((ex,i) => { const c = document.querySelector(`[data-exn="${i}"]`); if(c){ c.textContent = `${exDone(ex)}/${ex.sets.length}`; c.classList.toggle("up", exDone(ex)>=ex.sets.length && ex.sets.length>0); } });
}
/* A new weight or band on one set carries to the later sets that are not done yet. */
function carryForward(i, j, f){
  const { ex, s } = setAt(`${i}.${j}`);
  for(let k=j+1;k<ex.sets.length;k++){ const o = ex.sets[k]; if(setDone(ex,o) || (f==="w" && o.pw !== s.pw)) continue; o[f] = s[f];
    const inp = document.querySelector(`[data-set="${i}.${k}"] [data-sf="${f}"]`); if(inp) inp.value = s[f] ?? ""; }
}
function exSummary(w, ex){
  const t = typeOf(ex);
  const sg = suggestion(ex);
  const c = exStats(ex).sets ? compare(ex, w) : null;
  let html = "";
  if(c){
    if(t==="hs") html += `<div class="cmp">${chip(c.d.sets,"","Serie")}</div>`;
    else if(t==="time") html += `<div class="cmp">${chip(c.d.top," s","Najdłużej")}${chip(c.d.reps," s","Łącznie")}${chip(c.d.sets,"","Serie")}</div>`;
    else if(t==="band") html += `<div class="cmp">${bandChip(c.d.top)}${chip(c.d.reps,"","Powt.")}${chip(c.d.sets,"","Serie")}</div>`;
    else html += `<div class="cmp">${chip(c.d.top," kg","Ciężar")}${chip(c.d.reps,"","Powt.")}${chip(c.d.sets,"","Serie")}${chip(c.d.vol," kg","Objętość")}</div>`;
  }
  if(ex.deload && sg && sg.kind==="up") html += `<div class="banner info" style="margin-top:10px">${ICON.info}<span>Tydzień deload. Cel zrobiony, ale ciężar rośnie dopiero po deloadzie.</span></div>`;
  else if(sg && sg.kind==="up"){
    const head = sg.addSet ? "Dodaj serię." : t==="time" ? "Wydłuż czas." : t==="band" ? "Weź słabszą gumę." : "Zwiększ ciężar.";
    html += `<div class="banner go" style="margin-top:10px">${ICON.up}<span><strong>${head}</strong> Cel zrobiony we wszystkich ${ex.targetSets} seriach.${(S.settings.needOk||1)>1 && !sg.addSet ? ` Ciężar wzrośnie po ${S.settings.needOk} takich treningach z rzędu.` : ""} ${esc(sg.text)}${sg.lowRir?" Część serii była do upadku (RIR 0), więc zacznij ostrożnie.":""}</span></div>`;
  } else if(sg && sg.kind==="done-free") html += `<div class="banner go" style="margin-top:10px">${ICON.up}<span>${esc(sg.text)}</span></div>`;
  else if(sg && sg.text) html += `<div class="banner ${sg.kind==="hold-low"?"warn":"info"}" style="margin-top:10px">${ICON.info}<span>${esc(sg.text)}</span></div>`;
  return html;
}

/* ---------- view: plan ---------- */
function planExRow(e, di, ei){
  const t = typeOf(e);
  const f = (k, label, v, mode="numeric") => `<label class="field"><span class="label">${label}</span><input type="text" data-num inputmode="${mode}" data-pe="${k}" value="${v??""}"></label>`;
  let fields;
  if(t==="hs") fields = f("sets","Serie",e.sets);
  else if(t==="time") fields = f("sets","Serie",e.sets) + f("secGoal","Cel (s)",e.secGoal) + f("secInc","Krok (s)",e.secInc);
  else fields = f("sets","Serie",e.sets) + f("repMin","Powt. min",e.repMin) + f("repMax","Cel powt.",e.repMax)
    + `<label class="field"><span class="label">Tempo</span><input type="text" inputmode="numeric" maxlength="7" data-pe="tempo" value="${esc(e.tempo ?? S.settings.tempo)}"></label>`
    + (t==="band" ? `<label class="field wide"><span class="label">Guma na start</span>${bandSelect('data-pe="band"', e.band??0)}</label>`
                  : f("weight","Start kg",e.weight,"decimal") + ((e.incUnit||S.settings.incUnit)==="%" ? f("incPct","Krok %",e.incPct ?? S.settings.incPct,"decimal") : f("inc","Krok kg",e.inc,"decimal")));
  const m = progOfEx(e);
  if(t==="hs") fields += `<span class="small muted" style="grid-column:1/-1">Tu liczą się tylko serie. Pozostałe ustawienia są zapamiętane i wrócą po zmianie rodzaju. Żeby mierzyć czas, wybierz „Sekundy”.</span>`;
  if(t!=="time" && t!=="hs" && m==="sets") fields += f("maxSets","Max serii",e.maxSets ?? (e.sets + (S.settings.maxSetsAdd ?? 2)));
  if(t!=="time" && t!=="hs" && m==="rir") fields += f("rirTarget","RIR cel",e.rirTarget ?? S.settings.rirTarget);
  const progSel = t==="time"||t==="hs" ? "" : `<label class="field prog"><span class="label">Progresja</span><select data-pe="prog">
      <option value="" ${!e.prog?"selected":""}>Jak w ustawieniach (${esc(PROG[S.settings.prog]||"")})</option>
      ${Object.entries(PROG).map(([k,v])=>`<option value="${k}" ${e.prog===k?"selected":""}>${v}</option>`).join("")}${t==="weight" ? `<option value="cycle" ${e.prog==="cycle"?"selected":""}>Cykl pro (tydzień po tygodniu)</option>` : ""}</select></label>`
    + (t==="weight" ? `<label class="field"><span class="label">Krok w</span><select data-pe="incUnit"><option value="" ${!e.incUnit?"selected":""}>Auto</option><option value="kg" ${e.incUnit==="kg"?"selected":""}>kg</option><option value="%" ${e.incUnit==="%"?"selected":""}>%</option></select></label>` : "");
  const cyc = cycleAt(e, today());
  if(cyc) fields = `<label class="field"><span class="label">Tempo</span><input type="text" inputmode="numeric" maxlength="7" data-pe="tempo" value="${esc(e.tempo ?? S.settings.tempo)}"></label>`;
  const cycBox = cyc ? `<div class="cyc-box"><div><strong>${cyc.before ? `Start ${fmtDate(cyc.start)}` : `${esc(cyc.wk.name)} · tydz. ${cyc.idx+1}/${cyc.n}`}</strong><div class="small muted num">${esc(cycleText(cyc))}</div></div><button class="btn sm" data-cyc="${di}.${ei}">Edytuj cykl</button></div>` : "";
  const slot = (e.slot||"").trim().toUpperCase();
  const mates = slot ? S.plan.days[di].exercises.filter(o => o!==e && (o.slot||"").trim().toUpperCase()===slot) : [];
  return `<div class="plan-ex ${mates.length?"variant":""}" data-pex="${di}.${ei}">
    <div class="plan-top">
      <label class="field slot"><span class="label">Pozycja</span><input type="text" data-pe="slot" value="${esc(e.slot||"")}" placeholder="${String.fromCharCode(65 + Math.min(25, ei))}" maxlength="4" autocapitalize="characters"></label>
      <label class="field nm"><span class="label">Ćwiczenie</span><input type="text" data-pe="name" value="${esc(e.name)}" placeholder="np. Wyciskanie leżąc"></label>
      <label class="field tp"><span class="label">Rodzaj</span><select data-pe="type">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}" ${t===k?"selected":""}>${v}</option>`).join("")}</select></label>
      <button class="btn sm ghost" data-rmex="${di}.${ei}" aria-label="Usuń ćwiczenie">✕</button>
    </div>
    <div class="plan-fields">${fields}${cyc ? progSel.replace(/<label class="field"><span class="label">Krok w[\s\S]*$/, "") : progSel}</div>${cycBox}
    <div class="row between">
      <span class="small muted">${mates.length ? `🔁 Wymienne z: ${esc(mates.map(m=>m.name||"(bez nazwy)").join(", "))}. Co trening na zmianę.` : ""}</span>
      <div class="row"><button class="btn sm" data-addvar="${di}.${ei}">+ Wariant wymienny</button><button class="btn sm primary" data-saveex="${di}.${ei}">Zapisz ćwiczenie</button></div>
    </div>
  </div>`;
}
const ACCENTS = [["Niebieski","#1f5fd1"],["Czerwony","#d43a2f"],["Zielony","#178a4c"],["Pomarańczowy","#ee7a12"],["Złoty","#d9a400"],["Fioletowy","#7a4fd6"],["Różowy","#d63f86"],["Turkus","#0f9ba3"],["Grafit","#3a4352"]];
const BGS = [["Jak w telefonie",""],["Jasne","#eceff4"],["Kremowe","#f4efe6"],["Granat","#0e131b"],["Czarne","#000000"],["Grafit","#1b1d22"],["Butelkowa zieleń","#0f1a16"],["Śliwka","#17121f"]];
function periodSection(st){
  const p = st.period, wk = periodWeek(today());
  return `<h3>Periodyzacja</h3>
    <label class="row switch"><input type="checkbox" id="period-on" ${p.on?"checked":""}><span>Cykl tygodni (fale, deload)</span></label>
    <p class="small muted" style="margin:0">Każdy tydzień cyklu zmienia ciężar o procent ciężaru bazowego i może dodać lub odjąć serie. Progresja liczy się od ciężaru bazowego, a tydzień deload nie wpływa na podpowiedzi.</p>
    ${p.on ? `
    <div class="row">${Object.entries(PERIOD_TEMPLATES).map(([k,v])=>`<button class="btn sm" data-ptpl="${k}">${esc(v.name)}</button>`).join("")}</div>
    <div class="set-grid">
      <label class="field"><span class="label">Początek cyklu</span><input type="date" id="period-start" value="${esc(p.start)}"></label>
      <div class="field"><span class="label">Teraz</span><div>${wk ? `<span class="chip accent wk">${weekLabel(wk)}</span>` : "–"}</div></div>
    </div>
    <div class="weeks">${p.weeks.map((w,k)=>`<div class="week ${w.deload?"deload":""} ${wk && wk.idx===k?"now":""}" data-week="${k}">
      <span class="no num">${k+1}</span>
      <label class="field nm"><span class="label">Nazwa</span><input type="text" data-pw="name" value="${esc(w.name)}"></label>
      <label class="field"><span class="label">Ciężar %</span><input type="text" data-num inputmode="decimal" data-pw="pct" value="${w.pct}"></label>
      <label class="field"><span class="label">Serie ±</span><input type="text" data-num inputmode="numeric" data-pw="sets" value="${w.sets||0}"></label>
      <label class="row dl"><input type="checkbox" data-pw="deload" ${w.deload?"checked":""}><span class="small">Deload</span></label>
      <button class="btn sm ghost" data-rmweek="${k}" aria-label="Usuń tydzień">✕</button>
    </div>`).join("")}</div>
    <div class="row"><button class="btn sm" data-addweek>+ Tydzień</button><button class="btn sm ghost" data-pnow>Zacznij cykl od tego tygodnia</button></div>` : ""}`;
}
/* The coming weeks of every exercise on a cycle, day by day. */
function cycleSchedule(){
  const days = S.plan.days.map(d => ({ name:d.name, ex:d.exercises.filter(e=>cycleAt(e, today())) })).filter(d=>d.ex.length);
  if(!days.length) return `<section class="card"><h2>Periodyzacja pro</h2><p class="small muted" style="margin:0">Rozpisz ćwiczenie tydzień po tygodniu: serie, powtórzenia, % maksa i RIR. W polu „Progresja” przy ćwiczeniu wybierz „Cykl pro”. Aplikacja wyliczy kilogramy na każdy trening.</p></section>`;
  const n = Math.min(12, Math.max(4, ...days.flatMap(d=>d.ex.map(e=>e.cycle.weeks.length)))), mon = mondayOf(today()), cols = Array.from({ length:n }, (_,k)=>addDays(mon, k*7));
  return `<section class="card"><h2>Rozpiska cyklu</h2><p class="small muted" style="margin:0">Najbliższe tygodnie. Kolejny cykl liczy się tak, jakby bieżący się udał, jeśli dotąd robisz plan.</p>
    ${days.map(d=>`<h3>${esc(d.name)}</h3><div class="tbl-wrap"><table class="cyc-tbl"><thead><tr><th>Ćwiczenie</th>${cols.map((c,k)=>`<th>${k?`od ${fmtDate(c)}`:"Ten tydzień"}</th>`).join("")}</tr></thead><tbody>
      ${d.ex.map(e=>`<tr><th>${esc(e.name||"(bez nazwy)")}</th>${cols.map(c=>{ const x = cycleAt(e, addDays(c, 6)); return x.before ? "<td>–</td>" : `<td class="${x.wk.deload?"dl":""}"><span class="small muted">${esc(x.wk.name)}</span>${x.g.map(q=>`<div class="num"><strong>${q.s}×${q.r}${q.plus?"+":""}</strong> ${fmtKg(q.w)} kg</div>`).join("")}</td>`; }).join("")}</tr>`).join("")}
    </tbody></table></div>`).join("")}</section>`;
}
/* ---------- cycle editor ---------- */
let CYC = null;
const cycEx = () => CYC && S.plan.days[CYC.di] && S.plan.days[CYC.di].exercises[CYC.ei];
function openCycle(di, ei){ CYC = { di, ei }; const pe = cycEx(); if(!pe.cycle){ pe.cycle = newCycle(pe); touchPlan(); } drawCycle(); }
function drawCycle(){
  const pe = cycEx(); if(!pe) return;
  const cy = pe.cycle, now = cycleAt(pe, today()), old = $("#modal-root .sheet"), top = old ? old.scrollTop : 0, pct = cy.unit!=="kg";
  const inp = (k, label, v, mode="decimal", extra="") => `<label class="field"><span class="label">${label}</span><input type="text" data-num step="any" inputmode="${mode}" data-cg="${k}" value="${v??""}" ${extra}></label>`;
  $("#modal-root").innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Cykl"><div class="sheet te">
    <div class="row between"><h2>${esc(pe.name||"Cykl")}</h2><button class="btn sm primary" data-cycclose>Gotowe</button></div>
    <div class="field"><span class="label">Szablon (zastępuje tygodnie)</span><div class="row">${Object.entries(CYCLES).map(([k,v])=>`<button class="btn sm" data-cyctpl="${k}">${esc(v.name)}</button>`).join("")}</div></div>
    <div class="set-grid">
      ${pct ? `<label class="field"><span class="label">Maks do wyliczeń (kg)</span><input type="text" data-num step="any" inputmode="decimal" data-cy="max" value="${now.max}"></label>` : ""}
      <label class="field"><span class="label">Po udanym cyklu + kg</span><input type="text" data-num step="any" inputmode="decimal" data-cy="inc" value="${cy.inc??0}"></label>
      <label class="field"><span class="label">Początek cyklu</span><input type="date" data-cy="start" value="${esc(cy.start)}"></label>
      <label class="field"><span class="label">Ciężar w</span><select data-cy="unit"><option value="%" ${pct?"selected":""}>% maksa</option><option value="kg" ${pct?"":"selected"}>kg</option></select></label>
    </div>
    <div class="row">${pct ? `<button class="btn sm" data-cycmax>Weź maks z treningów (${fmtKg(guessMax(pe))} kg)</button>` : ""}<button class="btn sm" data-cycnow>Zacznij od tego tygodnia</button></div>
    <p class="small muted" style="margin:0">Maks to szacowany ciężar na 1 powtórzenie. Rośnie po każdym cyklu, w którym zrobisz wszystkie zaplanowane powtórzenia. „+” przy powtórzeniach oznacza „ile dasz radę”.</p>
    <div class="weeks">${cy.weeks.map((w,k)=>`<div class="cweek ${w.deload?"deload":""} ${!now.before && now.idx===k?"now":""}" data-cw="${k}">
      <div class="row between"><input type="text" data-cwn value="${esc(w.name)}" aria-label="Nazwa tygodnia ${k+1}"><label class="row dl"><input type="checkbox" data-cwd ${w.deload?"checked":""}><span class="small">Deload</span></label><button class="btn sm ghost" data-cwrm="${k}" aria-label="Usuń tydzień">✕</button></div>
      ${w.g.map((x,q)=>`<div class="cgrp" data-cgi="${q}">${inp("s","Serie",x.s,"numeric")}${inp("r","Powt.",x.r,"numeric")}${inp("v",pct?"% maksa":"kg",x.v)}${inp("rir","RIR",x.rir,"numeric")}<label class="field plus"><span class="label">+</span><input type="checkbox" data-cgp ${x.plus?"checked":""} aria-label="Ile dasz radę"></label><div class="small muted num cgt"><span data-cgt="${k}.${q}"></span>${w.g.length>1?`<button class="btn sm ghost" data-cgrm="${k}.${q}">Usuń</button>`:""}</div></div>`).join("")}
      <div class="row"><button class="btn sm ghost" data-cgadd="${k}">+ Inne serie w tym tygodniu</button></div></div>`).join("")}</div>
    <div class="row"><button class="btn sm" data-cwadd>+ Tydzień</button><button class="btn sm" data-cyccopy>Użyj tych tygodni w reszcie dnia</button></div>
  </div></div>`;
  $("#modal-root .sheet").scrollTop = top; cyclePreview();
}
function cyclePreview(){
  const pe = cycEx(), cy = pe.cycle, now = cycleAt(pe, today());
  cy.weeks.forEach((w,k) => w.g.forEach((x,q) => { const el = $(`[data-cgt="${k}.${q}"]`); if(el) el.textContent = `= ${x.s||0} × ${x.r||0}${x.plus?"+":""} przy ${fmtKg(cy.unit==="kg" ? x.v||0 : roundLoad(now.max*(x.v||0)/100))} kg`; }));
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-cyc],[data-cycclose],[data-cyctpl],[data-cycmax],[data-cycnow],[data-cwrm],[data-cwadd],[data-cgadd],[data-cgrm],[data-cyccopy]"); if(!el) return;
  const d = el.dataset;
  if(d.cyc){ openCycle(...d.cyc.split(".").map(Number)); return; }
  if("cycclose" in d){ CYC = null; $("#modal-root").innerHTML = ""; render(); return; }
  const pe = cycEx(); if(!pe) return; const cy = pe.cycle;
  if(d.cyctpl){ const c = CYCLES[d.cyctpl]; cy.weeks = cycleWeeks(d.cyctpl); cy.unit = "%"; cy.start = mondayOf(today()); cy.max = roundLoad(guessMax(pe)*(c.tm||1)); if(c.tm) toast("5/3/1 liczy od 90% maksa, więc tak go ustawiłem"); }
  else if("cycmax" in d) setCycleMax(pe, guessMax(pe));
  else if("cycnow" in d){ cy.max = cycleAt(pe, today()).max; cy.start = mondayOf(today()); }
  else if(d.cwrm){ if(cy.weeks.length<2){ toast("Cykl musi mieć co najmniej jeden tydzień."); return; } cy.weeks.splice(+d.cwrm, 1); }
  else if("cwadd" in d){ const l = cy.weeks[cy.weeks.length-1]; cy.weeks.push({ name:`Tydzień ${cy.weeks.length+1}`, deload:false, g:l.g.map(x=>({...x})) }); }
  else if(d.cgadd){ const g = cy.weeks[+d.cgadd].g; g.push({ ...g[g.length-1] }); }
  else if(d.cgrm){ const [k,q] = d.cgrm.split(".").map(Number); cy.weeks[k].g.splice(q, 1); }
  else if("cyccopy" in d){
    if(cy.unit==="kg"){ toast("Kopiowanie działa dla cykli w % maksa."); return; }
    let n = 0; for(const o of S.plan.days[CYC.di].exercises) if(o!==pe && typeOf(o)==="weight" && o.prog!=="cycle"){ o.prog = "cycle"; o.cycle = Object.assign(newCycle(o), { start:cy.start, weeks:JSON.parse(JSON.stringify(cy.weeks)) }); n++; }
    toast(n ? `Cykl dodany do ${n} ${plural(n,"ćwiczenia","ćwiczeń","ćwiczeń")}` : "Pozostałe ćwiczenia mają już swój cykl albo nie używają kg.");
  }
  touchPlan(); drawCycle();
});
/* The field shows today's max, which may already include raises from finished cycles. */
function setCycleMax(pe, v){ const now = cycleAt(pe, today()); pe.cycle.max = (pe.cycle.max||0) + v - now.max; }
document.addEventListener("input", e => {
  const t = e.target, pe = CYC && cycEx(); if(!pe || !t.closest("#modal-root")) return;
  const cy = pe.cycle, d = t.dataset, wEl = t.closest("[data-cw]"), w = wEl && cy.weeks[+wEl.dataset.cw], gEl = t.closest("[data-cgi]"), g = gEl && w.g[+gEl.dataset.cgi];
  if(d.cy==="max") setCycleMax(pe, num(t.value) ?? 0);
  else if(d.cy==="inc"){ const m = cycleAt(pe, today()).max; cy.inc = num(t.value) ?? 0; if(cy.unit!=="kg") setCycleMax(pe, m); }
  else if(d.cy==="start"){ if(!t.value) return; cy.start = mondayOf(t.value); }
  else if(d.cy==="unit"){ const m = cycleAt(pe, today()).max; cy.weeks.forEach(k=>k.g.forEach(x=>{ x.v = t.value==="kg" ? roundLoad(m*(x.v||0)/100) : m ? Math.round((x.v||0)/m*200)/2 : 0; })); cy.max = m; cy.unit = t.value; cy.start = mondayOf(today()); touchPlan(); drawCycle(); return; }
  else if("cwn" in d) w.name = t.value;
  else if("cwd" in d){ w.deload = t.checked; wEl.classList.toggle("deload", t.checked); }
  else if("cgp" in d) g.plus = t.checked;
  else if(d.cg) g[d.cg] = d.cg==="rir" ? num(t.value) : Math.max(0, num(t.value) ?? 0);
  else return;
  touchPlan(); cyclePreview();
});
function viewPlan(){
  const st = S.settings;
  return `
  <section class="card">
    <div class="row between"><h2>Twój plan</h2>${S.samplePlan?'<span class="sample-tag">Przykład</span>':""}</div>
    <p class="small muted" style="margin:0">Ustaw serie i zakres powtórzeń. Gdy zrobisz wszystkie serie na „cel powt.”, aplikacja podpowie więcej kg albo słabszą gumę. Ćwiczenia na czas, np. stanie na rękach, liczą sekundy, technikę i ciężkość.</p>
    <p class="small muted" style="margin:0">Dwa ćwiczenia z tą samą pozycją (np. A: wyciskanie i A: OHP) są wymienne. Aplikacja na zmianę wybiera to, które robiłeś dawniej, a na treningu możesz je zamienić ręcznie. Progres liczy się po nazwie ćwiczenia, więc ćwiczenie o tej samej nazwie ma wspólną historię we wszystkich planach.</p>
  </section>
  ${cycleSchedule()}
  ${S.plan.days.map((d,di)=>`
  <section class="card" data-day="${di}">
    <div class="row between"><label class="field" style="flex:1;max-width:320px"><span class="label">Nazwa dnia</span><input type="text" data-pd="name" value="${esc(d.name)}"></label>
      <button class="btn sm ghost danger" data-rmday="${di}">${UI.confirmDay===di?"Na pewno?":"Usuń dzień"}</button></div>
    <div class="plan-list">${d.exercises.map((e,ei)=>planExRow(e,di,ei)).join("")}</div>
    <div class="row"><button class="btn sm" data-addex="${di}">+ Ćwiczenie</button></div>
  </section>`).join("")}
  <div class="row"><button class="btn primary" data-addday>+ Dodaj dzień treningowy</button></div>
  <p class="small muted" style="margin:0">Progresję, tempo, kolory i gumy ustawisz w zakładce Ustawienia.</p>`;
}
function viewSettings(){
  const st = S.settings;
  return `
  ${accountCard()}
  <section class="card">
    <h2>Ustawienia</h2>
    <label class="field" style="max-width:240px"><span class="label">Twoje imię</span><input type="text" id="my-name" value="${esc(S.name)}" placeholder="np. Oz"></label>
    <label class="row switch"><input type="checkbox" id="set-details" ${st.details?"checked":""}><span>Szczegóły serii</span></label>
    <p class="small muted" style="margin:0">Ocena, zmęczenie, uwagi techniczne i widok „Szczegóły” na treningu. Wyłączenie tylko je chowa, wpisane dane zostają.</p>
    <h3>Progresja i przeciążenie</h3>
    <label class="field"><span class="label">System progresji</span>
      <select data-st="prog">${Object.entries(PROG).map(([k,v])=>`<option value="${k}" ${st.prog===k?"selected":""}>${v}</option>`).join("")}</select></label>
    <p class="small muted" style="margin:0">${esc(PROG_HELP[st.prog]||"")} Każde ćwiczenie może mieć własny system w polu „Progresja”.</p>
    <div class="set-grid">
      <label class="field"><span class="label">Krok ciężaru w</span><select data-st="incUnit"><option value="kg" ${st.incUnit==="kg"?"selected":""}>kg (z planu)</option><option value="%" ${st.incUnit==="%"?"selected":""}>% ciężaru</option></select></label>
      ${st.incUnit==="%" ? `<label class="field"><span class="label">Krok %</span><input type="text" data-num inputmode="decimal" data-st="incPct" value="${st.incPct}"></label>` : ""}
      <label class="field"><span class="label">Zaokrąglaj do kg</span><input type="text" data-num inputmode="decimal" data-st="round" value="${st.round}"></label>
      <label class="field"><span class="label">Udane treningi przed +kg</span><select data-st="needOk">${[1,2,3].map(n=>`<option value="${n}" ${st.needOk===n?"selected":""}>${n}</option>`).join("")}</select></label>
      <label class="field"><span class="label">Deload po zastoju</span><select data-st="deloadAfter">${[[0,"Wyłączony"],[2,"Po 2 treningach"],[3,"Po 3 treningach"],[4,"Po 4 treningach"]].map(([n,l])=>`<option value="${n}" ${st.deloadAfter===n?"selected":""}>${l}</option>`).join("")}</select></label>
      ${st.deloadAfter ? `<label class="field"><span class="label">Zjazd o %</span><input type="text" data-num inputmode="decimal" data-st="deloadPct" value="${st.deloadPct}"></label>` : ""}
      <label class="field"><span class="label">Docelowy RIR</span><input type="text" data-num inputmode="numeric" data-st="rirTarget" value="${st.rirTarget}"></label>
      <label class="field"><span class="label">Serii ponad plan (objętość)</span><input type="text" data-num inputmode="numeric" data-st="maxSetsAdd" value="${st.maxSetsAdd}"></label>
    </div>
    <p class="small muted" style="margin:0">„Udane treningi przed +kg”: ile razy z rzędu musisz zrobić cel, zanim aplikacja doda ciężar. „Deload po zastoju”: gdy tyle treningów z rzędu nie przynosi postępu, ciężar spada o podany procent i budujesz od nowa.</p>
    ${periodSection(st)}
    <label class="field" style="max-width:200px"><span class="label">Domyślne tempo</span><input type="text" id="set-tempo" value="${esc(st.tempo)}" inputmode="numeric" maxlength="7" placeholder="2010"></label>
    <p class="small muted" style="margin:0">Tempo 2010: 2 s opuszczanie, 0 s pauza na dole, 1 s w górę, 0 s pauza na górze. Nowe ćwiczenia dostają to tempo, a w planie możesz je zmienić dla każdego ćwiczenia.</p>
    <h3>Kolory aplikacji</h3>
    <div class="field"><span class="label">Motyw</span><div class="seg" id="set-mode">${[["auto","Jak w telefonie"],["light","Jasny"],["dark","Ciemny"]].map(([k,n])=>`<button aria-pressed="${st.theme.mode===k}" data-mode="${k}">${n}</button>`).join("")}</div></div>
    <div class="field"><span class="label">Gotowe kolory przycisków</span><div class="swatches">${ACCENTS.map(([n,c])=>`<button class="sw" data-swatch="accent:${c}" style="--c:${c}" aria-label="${n}" title="${n}" aria-pressed="${st.theme.accent===c}"></button>`).join("")}</div></div>
    <div class="field"><span class="label">Gotowe tła</span><div class="swatches">${BGS.map(([n,c])=>`<button class="sw bg" data-swatch="bg:${c}" style="--c:${c||"linear-gradient(135deg,#eceff4 50%,#0e131b 50%)"}" aria-label="${n}" title="${n}" aria-pressed="${(st.theme.bg||"")===c}"></button>`).join("")}</div></div>
    <div class="row">
      <label class="row color-pick"><input type="color" id="set-accent" value="${esc(st.theme.accent || "#1f5fd1")}"><span>Przyciski</span></label>
      <label class="row color-pick"><input type="color" id="set-bg" value="${esc(st.theme.bg || (document.documentElement.dataset.theme==="dark" || matchMedia("(prefers-color-scheme: dark)").matches ? "#0e131b" : "#eceff4"))}"><span>Tło</span></label>
      <button class="btn sm ghost" data-resettheme>Przywróć domyślne</button>
    </div>
    <h3>Twoje gumy</h3>
    <p class="small muted" style="margin:0">Od najmocniejszej (najwięcej pomaga) do najsłabszej. Progres to przejście na gumę niżej na liście.</p>
    <div class="bands">${st.bands.map((b,k)=>`<div class="row band-row" data-band="${k}">
      <input type="color" data-bf="color" value="${esc(b.color)}" aria-label="Kolor gumy">
      <input type="text" data-bf="name" value="${esc(b.name)}" style="flex:1 1 120px;min-width:0;max-width:260px" aria-label="Nazwa gumy">
      ${k===st.bands.length-1 && st.bands.length>1 ? `<button class="btn sm ghost danger" data-rmband="${k}" aria-label="Usuń gumę">✕</button>`:""}</div>`).join("")}</div>
    <p class="small muted" style="margin:0">Nową gumę dodajesz na koniec listy jako najsłabszą, bo zapisane serie pamiętają pozycję gumy.</p>
    <div class="row"><button class="btn sm" data-addband>+ Guma</button></div>
  </section>
  <section class="card">
    <p class="small muted" style="margin:0">Wersja aplikacji: ${VERSION}</p>
    <h3>Kopia zapasowa</h3>
    <p class="small muted" style="margin:0">Treningi zapisują się na tym urządzeniu${Sync.uid?" i na Twoim koncie, więc są też na iPhonie i komputerze":""}. Filmy zostają w Zdjęciach na telefonie. Aplikacja pamięta tylko miniaturę i datę, więc nie zajmują miejsca w bazie.</p>
    <div class="row"><button class="btn" data-export>Pobierz kopię (JSON)</button><label class="btn">Wczytaj kopię<input type="file" accept="application/json,.json" id="import" hidden></label></div>
  </section>`;
}

/* ---------- view: stats ---------- */
function lineChart(series, opts={}){
  const W=640, H=opts.h||220, L=opts.fmt?78:44, R=14, T=14, B=28;
  const pts = series.flatMap(s=>s.data); if(!pts.length) return "";
  const n = Math.max(...series.map(s=>s.data.length));
  let lo = Math.min(...pts.map(p=>p.y)), hi = Math.max(...pts.map(p=>p.y));
  if(opts.zero) lo = 0;
  if(hi===lo){ hi += 1; lo = Math.max(0, lo-1); }
  const raw = (hi-lo)/4, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = Math.max(opts.fmt?1:0, [1,2,2.5,5,10].map(m=>m*mag).find(v=>v>=raw));
  lo = Math.max(0, Math.floor(lo/step)*step); hi = Math.ceil(hi/step)*step; if(hi===lo) hi = lo+step;
  const x = i => n<=1 ? (L+(W-L-R)/2) : L + i*(W-L-R)/(n-1);
  const y = v => T + (H-T-B)*(1-(v-lo)/(hi-lo));
  let g = "";
  for(let v=lo; v<=hi+1e-9; v+=step){ g += `<line class="grid" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${esc(opts.fmt ? opts.fmt(v) : (Math.round(v*100)/100).toLocaleString("pl-PL"))}</text>`; }
  const labels = series[0].data; const every = Math.ceil(labels.length/6);
  labels.forEach((p,i)=>{ if(i%every===0 || i===labels.length-1) g += `<text x="${x(i)}" y="${H-8}" text-anchor="middle">${esc(p.label)}</text>`; });
  let marks = "";
  series.forEach(s => {
    const d = s.data.map((p,i)=>`${i?"L":"M"}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join("");
    if(s.area && s.data.length>1) marks += `<path d="${d}L${x(s.data.length-1)},${y(lo)}L${x(0)},${y(lo)}Z" fill="${s.color}" opacity=".12"/>`;
    marks += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" ${s.dash?'stroke-dasharray="5 4"':""}/>`;
    const lp = s.data[s.data.length-1];
    s.data.forEach((p,i)=>{ marks += `<circle cx="${x(i)}" cy="${y(p.y)}" r="${i===s.data.length-1?4.5:2.5}" fill="${s.color}"><title>${esc(p.label)}: ${p.y}</title></circle>`; });
    if(lp) marks += `<text x="${Math.min(x(s.data.length-1), W-R-4)}" y="${y(lp.y)-9}" text-anchor="end" style="fill:${s.color};font-weight:700">${esc(opts.fmt ? opts.fmt(lp.y) : Math.round(lp.y*10)/10)}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label||"Wykres")}">${g}${marks}</svg>`;
}
function viewStats(){
  const ws = liveWorkouts();
  const hasSample = ws.some(w=>w.sample);
  if(!ws.length) return `
  <section class="card"><h2>Statystyki</h2>
    <div class="empty"><span>Po pierwszych treningach zobaczysz tu wykresy ciężaru, szacowanego maksa, objętości i zmęczenia.</span>
    <button class="btn" data-sample>Pokaż na przykładowych danych</button><span class="small">Przykłady są oznaczone i możesz je usunąć jednym kliknięciem.</span></div>
  </section>`;
  const exMap = allExercises();
  const used = [...new Set(ws.flatMap(w=>w.exercises.filter(e=>exStats(e).sets).map(keyOf)))];
  const names = {}; ws.forEach(w=>w.exercises.forEach(e=>{ names[keyOf(e)] = e.name; }));
  if(!UI.statEx || !used.includes(UI.statEx)) UI.statEx = used[0];
  const since = new Date(); since.setDate(since.getDate()-30); const sinceIso = since.toISOString().slice(0,10);
  const last30 = ws.filter(w=>w.date>=sinceIso).length;
  const g = gains(ws); const totalGain = g.filter(x=>x.unit==="kg").reduce((a,x)=>a+Math.max(0,x.gain),0);
  const fatSeries = ws.map(w => { const f = w.exercises.flatMap(e=>e.sets).filter(s=>s.fat!=null && (s.r || s.sec)).map(s=>s.fat); return f.length ? { label:fmtDate(w.date), y: Math.round(f.reduce((a,b)=>a+b,0)/f.length*10)/10 } : null; }).filter(Boolean);
  const rateSeries = ws.map(w => { const f = w.exercises.flatMap(e=>e.sets).filter(s=>s.rate && (s.r || s.sec)).map(s=>s.rate); return f.length ? { label:fmtDate(w.date), y: Math.round(f.reduce((a,b)=>a+b,0)/f.length*10)/10 } : null; }).filter(Boolean);
  const avgFat = fatSeries.length ? (fatSeries.slice(-5).reduce((a,p)=>a+p.y,0)/Math.min(5,fatSeries.length)) : null;

  const rows = ws.map(w => { const e = w.exercises.find(x=>keyOf(x)===UI.statEx); return e && exStats(e).sets ? { w, e, st:exStats(e) } : null; }).filter(Boolean);
  const topS = rows.map(r=>({ label:fmtDate(r.w.date), y:r.st.top }));
  const rmS = rows.map(r=>({ label:fmtDate(r.w.date), y:Math.round(r.st.best*10)/10 }));
  const volS = rows.map(r=>({ label:fmtDate(r.w.date), y:r.st.vol }));
  const fatigueLabel = avgFat==null ? "–" : avgFat.toFixed(1);
  const sx = rows.length ? rows[rows.length-1].e : { type:"weight" }, tt = typeOf(sx);
  const bandFmt = v => Number.isInteger(v) && v>0 ? bandName(v-1) : "";
  const mainChart = tt==="hs"
    ? `<div class="legend"><span><i style="background:var(--accent)"></i>Zrobione serie</span></div>${lineChart([{data:rows.map(r=>({ label:fmtDate(r.w.date), y:r.st.sets })),color:"var(--accent)",area:true}], {label:"Serie w czasie", zero:true})}`
    : tt==="time"
    ? `<div class="legend"><span><i style="background:var(--accent)"></i>Najdłuższa seria (s)</span></div>${lineChart([{data:topS,color:"var(--accent)",area:true}], {label:"Czas w czasie", zero:true})}<div class="label">Łączny czas w serii (s)</div>${lineChart([{data:volS,color:"var(--green)",area:true}], {h:150, zero:true, label:"Łączny czas"})}`
    : tt==="band"
    ? `<div class="legend"><span><i style="background:var(--accent)"></i>Guma (wyżej = mniej pomocy)</span></div>${lineChart([{data:topS,color:"var(--accent)",area:true}], {label:"Guma w czasie", fmt:bandFmt})}<div class="label">Powtórzenia łącznie</div>${lineChart([{data:volS,color:"var(--green)",area:true}], {h:150, zero:true, label:"Powtórzenia"})}`
    : `<div class="legend"><span><i style="background:var(--accent)"></i>Najwyższy ciężar (kg)</span><span><i style="background:var(--red)"></i>Szacowany max 1 powt. (kg)</span></div>${lineChart([{data:rmS,color:"var(--red)",dash:true},{data:topS,color:"var(--accent)",area:true}], {label:"Ciężar w czasie"})}<div class="label">Objętość (kg × powt.)</div>${lineChart([{data:volS,color:"var(--green)",area:true}], {h:150, zero:true, label:"Objętość"})}`;
  return `
  ${hasSample?`<div class="banner warn">${ICON.info}<span style="flex:1">Widzisz przykładowe dane.</span><button class="btn sm" data-clearsample>Usuń przykłady</button></div>`:""}
  <div class="tiles">
    <div class="tile"><span class="label">Treningi</span><b>${ws.length}</b><span class="small muted">${last30} w ostatnich 30 dniach</span></div>
    <div class="tile"><span class="label">Dołożone kg</span><b>+${fmtKg(totalGain)}</b><span class="small muted">suma po ćwiczeniach</span></div>
    <div class="tile"><span class="label">Zmęczenie</span><b>${fatigueLabel}<span class="small muted">/10</span></b><span class="small muted">średnio, 5 ostatnich</span></div>
    <div class="tile"><span class="label">Rekordy</span><b>${achievements(ws).filter(a=>a.kind==="pr").length}</b><span class="small muted">nowych rekordów i słabszych gum</span></div>
  </div>
  <section class="card">
    <div class="row between"><h2>Ćwiczenie</h2>
      <select id="stat-ex" style="max-width:260px">${used.map(id=>`<option value="${esc(id)}" ${id===UI.statEx?"selected":""}>${esc(names[id]||id)}</option>`).join("")}</select></div>
    ${mainChart}
    <div class="tbl-wrap"><table><thead><tr><th>Data</th><th>Serie</th><th class="n">Najlepsza</th><th class="n">${tt==="time"?"Łącznie s":"Powt."}</th><th class="n">${tt==="weight"?"Objętość":"RIR śr."}</th><th class="n">${tt==="time"?"Technika":"Ocena"}</th><th class="n">${tt==="time"?"Ciężkość":"Zmęcz."}</th></tr></thead><tbody>
      ${rows.slice().reverse().map(r=>{ const rirs=r.e.sets.filter(s=>s.rir!=null&&s.r).map(s=>s.rir); return `<tr><td>${fmtDate(r.w.date)}</td><td class="num">${r.e.sets.filter(s=>setDone(r.e,s)).map(s=>fmtSet(r.e,s)).join(", ")}</td><td class="n">${esc(fmtVal(r.e, r.st.top))}</td><td class="n">${fmtKg(r.st.reps)}</td><td class="n">${typeOf(r.e)==="weight" ? fmtKg(r.st.vol) : (rirs.length?(rirs.reduce((a,b)=>a+b,0)/rirs.length).toFixed(1):"–")}</td><td class="n">${r.st.rate?r.st.rate.toFixed(1):"–"}</td><td class="n">${r.st.fat!=null?r.st.fat.toFixed(1):"–"}</td></tr>`; }).join("")}
    </tbody></table></div>
  </section>
  ${trainingCard(ws)}
  <div class="grid2">
    <section class="card"><h3>Zmęczenie po seriach</h3><span class="small muted">Średnia z treningu, 1 = lekko, 10 = na maksa (przy ćwiczeniach na czas to ciężkość)</span>
      ${fatSeries.length ? lineChart([{data:fatSeries,color:"var(--red)",area:true}],{h:170,label:"Zmęczenie"}) : '<p class="small muted">Ustaw suwak zmęczenia przy seriach, a zobaczysz trend.</p>'}</section>
    <section class="card"><h3>Jak szło</h3><span class="small muted">Średnia ocena serii 1–5</span>
      ${rateSeries.length ? lineChart([{data:rateSeries,color:"var(--yellow)",area:true}],{h:170,label:"Ocena"}) : '<p class="small muted">Oceniaj serie od 1 do 5, a zobaczysz trend.</p>'}</section>
  </div>
  ${achCard(achievements(ws))}
`;
}
function achCard(ach){
  return `<section class="card"><div class="row between"><h2>Osiągnięcia</h2><span class="small muted num">${ach.length}</span></div>
    <div>${ach.slice(0, UI.allAch ? 200 : 8).map(a=>`<div class="ach"><div class="medal ${a.kind}">${{pr:"PR",gain:"+",count:"#",done:"✓"}[a.kind]||"★"}</div><div><strong>${esc(a.t)}</strong><div class="small muted">${fmtDate(a.date)} · ${esc(a.d)}</div></div></div>`).join("") || '<p class="small muted">Pierwsze osiągnięcie pojawi się po pierwszym treningu.</p>'}</div>
    ${ach.length>8 ? `<button class="btn sm ghost" data-allach>${UI.allAch ? "Pokaż mniej" : `Pokaż wszystkie (${ach.length})`}</button>` : ""}</section>`;
}
/* Progress of a whole training day: total volume, sets and fatigue per session. */
function trainingCard(ws){
  const days = [...new Set(ws.map(w=>w.dayName))];
  if(!days.length) return "";
  if(!UI.statDay || !days.includes(UI.statDay)) UI.statDay = days[0];
  const rows = ws.filter(w=>w.dayName===UI.statDay).map(w=>{ const st = w.exercises.map(exStats);
    const fats = w.exercises.flatMap(e=>e.sets).filter(s=>s.fat!=null && (s.r||s.sec)).map(s=>s.fat);
    return { w, sets: st.reduce((a,x)=>a+x.sets,0), vol: w.exercises.reduce((a,e)=>a+(typeOf(e)==="weight"?exStats(e).vol:0),0),
      fat: fats.length ? fats.reduce((a,b)=>a+b,0)/fats.length : null }; }).filter(r=>r.sets);
  const volS = rows.map(r=>({ label:fmtDate(r.w.date), y:r.vol }));
  return `<section class="card">
    <div class="row between"><h2>Trening</h2>
      <select id="stat-day" style="max-width:220px">${days.map(d=>`<option value="${esc(d)}" ${d===UI.statDay?"selected":""}>${esc(d)}</option>`).join("")}</select></div>
    <div class="label">Objętość całego treningu (kg × powt.)</div>
    ${rows.length ? lineChart([{data:volS,color:"var(--accent)",area:true}], {h:160, zero:true, label:"Objętość treningu"}) : '<p class="small muted">Brak zapisanych serii dla tego dnia.</p>'}
    <div class="tbl-wrap"><table><thead><tr><th>Data</th><th class="n">Serie</th><th class="n">Objętość</th><th class="n">Zmiana</th><th class="n">Zmęcz.</th></tr></thead><tbody>
      ${rows.map((r,k)=>{ const d = k ? r.vol - rows[k-1].vol : null; return `<tr><td>${fmtDate(r.w.date)}</td><td class="n">${r.sets}</td><td class="n">${fmtKg(r.vol)}</td><td class="n">${d==null?"–":`<span style="color:${d>0?"var(--green)":d<0?"var(--red)":"var(--muted)"}">${d>0?"+":""}${fmtKg(d)}</span>`}</td><td class="n">${r.fat!=null?r.fat.toFixed(1):"–"}</td></tr>`; }).reverse().join("")}
    </tbody></table></div>
  </section>`;
}
function loadSample(){
  const plan = S.plan; let d = new Date(); d.setDate(d.getDate()-7*6);
  const pick = plan.days.length ? plan.days : SAMPLE_PLAN().days;
  for(let k=0;k<12;k++){
    const day = pick[k%pick.length];
    const iso = new Date(d.getTime() + k*3.5*864e5).toISOString().slice(0,10);
    const w = { id:uid(), sample:true, date:iso, dayId:day.id, dayName:day.name, createdAt:Date.now()+k, note:"", exercises: day.exercises.map(pe=>{
      const t = typeOf(pe), step = Math.floor(k/pick.length), top = step%2===1;
      const base = { exId:pe.id, name:pe.name, type:t, targetSets:pe.sets, repMin:pe.repMin, repMax:pe.repMax, inc:pe.inc, prog:pe.prog||"", secInc:pe.secInc };
      const extra = j => ({ rate: 3+((k+j)%3), fat: Math.min(10,5+j+(k%3)), note:"", video:null });
      if(t==="time"){ base.secGoal = (pe.secGoal||20) + Math.floor(step/2)*(pe.secInc||5);
        base.sets = Array.from({length:pe.sets},(_,j)=>Object.assign({ sec: top ? base.secGoal + 2 - j : base.secGoal - 4 - j*2 }, extra(j))); return base; }
      const r = j => top ? pe.repMax : Math.max(pe.repMin, pe.repMax - 1 - (j>1?1:0));
      if(t==="band"){ base.sets = Array.from({length:pe.sets},(_,j)=>Object.assign({ b:Math.min((pe.band||0)+Math.floor(step/2), S.settings.bands.length), r:r(j), rir:Math.max(0,2-j) }, extra(j))); return base; }
      base.sets = Array.from({length:pe.sets},(_,j)=>Object.assign({ w:(pe.weight||0) + Math.floor(step/2)*(pe.inc||2.5), r:r(j), rir:Math.max(0,2-j) }, extra(j)));
      return base;
    })};
    S.workouts[w.id] = w;
  }
  saveLocal(); render();
}

/* ---------- account ---------- */
function accountCard(){
  if(!Sync.configured) return `<div class="banner warn">${ICON.info}<span>${esc(Sync.lastError || "Synchronizacja nie jest jeszcze skonfigurowana. Dane zapisują się tylko na tym urządzeniu.")}</span></div>`;
  const status = Sync.lastError ? `<div class="banner warn">${ICON.info}<span>Problem z bazą: ${esc(Sync.lastError)}${/relation|schema cache|does not exist/i.test(Sync.lastError)?" Uruchom plik supabase/schema.sql w SQL Editor.":""}</span></div>`
    : Sync.lastOk ? `<div class="banner go">${ICON.up}<span>Połączenie z bazą działa. Ostatnia synchronizacja ${new Date(Sync.lastOk).toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"})}.</span></div>` : "";
  if(Sync.uid) return `<section class="card"><div class="row between"><div><h3>Konto</h3><div class="small muted">${esc(Sync.user && Sync.user.email)}</div></div><button class="btn sm" data-signout>Wyloguj</button></div>${status}</section>`;
  return `<section class="card"><h3>Zaloguj się, żeby synchronizować</h3>
    <p class="small muted" style="margin:0">To samo konto na iPhonie i komputerze. Brat zakłada swoje własne.</p>
    ${Sync.google ? `<button class="btn primary" type="button" data-google style="justify-content:center">Zaloguj przez Google (Gmail)</button>` : ""}
    <form id="auth-form" class="row" style="align-items:end">
      <label class="field" style="flex:1 1 200px"><span class="label">E-mail</span><input type="email" id="auth-email" autocomplete="email" style="background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:8px 10px;width:100%"></label>
      <label class="field" style="flex:1 1 160px"><span class="label">Hasło</span><input type="password" id="auth-pass" autocomplete="current-password" style="background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:8px 10px;width:100%"></label>
      <button class="btn primary" type="submit">Zaloguj</button><button class="btn" type="button" data-signup>Załóż konto</button>
    </form>
    <div class="row"><button class="btn" type="button" data-magic>✉ Wyślij link logowania na e-mail</button><span class="small muted">Bez hasła: wpisz tylko e-mail.</span></div><div class="small muted" id="auth-msg" role="status"></div></section>`;
}
function encodeCode(){ const s = mySummary(); return "DP1:" + btoa(unescape(encodeURIComponent(JSON.stringify({ name:s.name, workouts:s.workouts, last:s.last, gains:s.gains, achievements:s.achievements.slice(0,15) })))); }
function decodeCode(t){ t = t.trim(); if(!t.startsWith("DP1:")) throw 0; const o = JSON.parse(decodeURIComponent(escape(atob(t.slice(4))))); if(!o || typeof o.name!=="string" || !Array.isArray(o.gains)) throw 0;
  return { name:o.name.slice(0,40), workouts:+o.workouts||0, last:typeof o.last==="string"?o.last.slice(0,10):null,
    gains:o.gains.slice(0,60).map(g=>({ name:String(g.name).slice(0,60), from:+g.from||0, best:+g.best||0, gain:+g.gain||0, unit:["kg","s","guma"].includes(g.unit)?g.unit:"kg", label:g.label?String(g.label).slice(0,40):undefined, range:g.range?String(g.range).slice(0,60):undefined })),
    achievements:(o.achievements||[]).slice(0,15).map(a=>({ date:String(a.date).slice(0,10), kind:["pr","gain","count","done"].includes(a.kind)?a.kind:"count", t:String(a.t).slice(0,90), d:String(a.d).slice(0,140) })), addedAt:Date.now() }; }

/* ---------- sticker + Instagram check ---------- */
const STICK = { styles:["Tablica","Taśma","Minimal"], pos:["Dół","Góra"] };
async function openSticker(i, j){
  const w = S.workouts[UI.activeId]; const ex = w.exercises[i]; const s = ex.sets[j];
  const url = await videoUrl(s.video);
  if(!url){ if(s.video.gallery) openFindVideo(i, j); else toast("Tego filmu nie ma na tym urządzeniu."); return; }
  const prevBest = Math.max(0, ...liveWorkouts().filter(x=>x.id!==w.id && x.date<=w.date).flatMap(x=>x.exercises.filter(e=>keyOf(e)===keyOf(ex))).map(e=>exStats(e).top));
  const isPR = setValue(ex, s) > prevBest && prevBest>0;
  const tt = typeOf(ex), mainTxt = tt==="hs" ? `Seria ${j+1}` : tt==="time" ? `${fmtKg(s.sec)} s` : tt==="band" ? `${bandName(s.b)} guma × ${s.r??"?"}` : `${fmtKg(s.w)} kg × ${s.r??"?"}`;
  const st = Object.assign({ style:0, pos:0, show:{ date:true, rir:true, pr:true, name:true }, checks:{} }, s.insta||{});
  const root = $("#modal-root");
  root.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="Film i naklejka"><div class="sheet">
    <div class="row between"><h2>Naklejka na film</h2><button class="btn ghost sm" data-mclose>Zamknij</button></div>
    <div class="stage"><canvas id="stk-canvas" width="720" height="1280"></canvas></div>
    <div class="row"><button class="btn sm" id="stk-play">▶ Odtwórz</button><span class="small muted">${esc(ex.name)} · seria ${j+1}: ${esc(mainTxt)}</span></div>
    <div class="field"><span class="label">Styl naklejki</span><div class="seg" id="stk-style">${STICK.styles.map((n,k)=>`<button aria-pressed="${st.style===k}" data-k="${k}">${n}</button>`).join("")}</div></div>
    <div class="field"><span class="label">Położenie</span><div class="seg" id="stk-pos">${STICK.pos.map((n,k)=>`<button aria-pressed="${st.pos===k}" data-k="${k}">${n}</button>`).join("")}</div></div>
    <div class="field"><span class="label">Pokaż</span><div class="seg" id="stk-show">${[["name","Ćwiczenie"],["date","Datę"],["rir","RIR"],["pr","Rekord"]].map(([k,n])=>`<button aria-pressed="${!!st.show[k]}" data-k="${k}">${n}</button>`).join("")}</div></div>
    <div class="row"><button class="btn primary" id="stk-frame">Zapisz kadr z naklejką</button><button class="btn" id="stk-rec">Nagraj film z naklejką</button></div>
    <h3>Czy to na Instagrama?</h3>
    <div id="insta"></div>
  </div></div>`;
  const cv = $("#stk-canvas"), ctx = cv.getContext("2d");
  const vid = document.createElement("video"); vid.src = url; vid.playsInline = true; vid.muted = true; vid.preload = "auto"; vid.crossOrigin = "anonymous";
  vid.setAttribute("playsinline","");
  let raf = 0;
  const label = { name:ex.name, kg:mainTxt, date:`${fmtDate(w.date)} ${w.date.slice(0,4)}`, rir: s.rir!=null?`RIR ${s.rir}`:null, pr:isPR };
  function drawSticker(){
    const W = cv.width, H = cv.height, u = W/360;
    const lines = [];
    const h = 64*u, pad = 14*u, y = st.pos===0 ? H - h - 28*u : 28*u + (st.pos===1?0:0);
    ctx.save();
    if(st.style===0){
      ctx.fillStyle = "rgba(15,20,30,.82)"; roundRect(ctx, pad, y, W-2*pad, h, 12*u); ctx.fill();
      ctx.fillStyle = "#c9372b"; roundRect(ctx, pad, y, 8*u, h, 4*u); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = `700 ${26*u}px "Barlow Condensed", sans-serif`; ctx.textBaseline = "top";
      ctx.fillText(label.kg, pad+20*u, y+10*u);
      ctx.font = `500 ${13*u}px Barlow, sans-serif`; ctx.fillStyle = "rgba(255,255,255,.8)";
      const sub = [st.show.name?label.name:null, st.show.date?label.date:null, st.show.rir?label.rir:null].filter(Boolean).join("  ·  ");
      ctx.fillText(sub, pad+20*u, y+40*u);
    } else if(st.style===1){
      ctx.translate(W/2, y + h/2); ctx.rotate(-0.04);
      ctx.fillStyle = "#e8b100"; ctx.fillRect(-W/2+pad, -h/2+6*u, W-2*pad, h-12*u);
      ctx.fillStyle = "#141c2b"; ctx.font = `700 ${28*u}px "Barlow Condensed", sans-serif`; ctx.textAlign="center"; ctx.textBaseline="middle";
      ctx.fillText(([st.show.name?label.name.toUpperCase():null, label.kg.toUpperCase()].filter(Boolean)).join("  /  "), 0, 0, W-4*pad);
    } else {
      ctx.fillStyle = "#fff"; ctx.shadowColor="rgba(0,0,0,.6)"; ctx.shadowBlur=8*u; ctx.textBaseline="top";
      ctx.font = `700 ${34*u}px "Barlow Condensed", sans-serif`; ctx.fillText(label.kg, pad+4*u, y+4*u);
      ctx.font = `500 ${14*u}px Barlow, sans-serif`;
      ctx.fillText([st.show.name?label.name:null, st.show.date?label.date:null, st.show.rir?label.rir:null].filter(Boolean).join("  ·  "), pad+6*u, y+42*u);
    }
    ctx.restore();
    if(st.show.pr && label.pr){
      const r = 30*u, cx = W - pad - r, cy = st.pos===0 ? y - r - 6*u : y + h + r + 6*u;
      ctx.save(); ctx.fillStyle="#c9372b"; ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fill();
      ctx.fillStyle="#fff"; ctx.font=`700 ${20*u}px "Barlow Condensed", sans-serif`; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("REKORD", cx, cy); ctx.restore();
    }
  }
  function frame(){
    if(vid.videoWidth){ if(cv.width!==vid.videoWidth){ cv.width = vid.videoWidth; cv.height = vid.videoHeight; } ctx.drawImage(vid,0,0,cv.width,cv.height); }
    else { ctx.fillStyle="#222"; ctx.fillRect(0,0,cv.width,cv.height); }
    drawSticker();
  }
  function loop(){ frame(); if(!vid.paused && !vid.ended) raf = requestAnimationFrame(loop); }
  vid.addEventListener("loadeddata", ()=>{ try{ vid.currentTime = Math.min(0.5, (vid.duration||1)/2); }catch(e){} frame(); });
  vid.addEventListener("seeked", frame);
  vid.addEventListener("play", ()=>{ $("#stk-play").textContent="❚❚ Pauza"; loop(); });
  vid.addEventListener("pause", ()=>{ $("#stk-play").textContent="▶ Odtwórz"; });
  vid.addEventListener("ended", ()=>{ $("#stk-play").textContent="▶ Odtwórz"; });
  const persist = () => { s.insta = { style:st.style, pos:st.pos, show:st.show, checks:st.checks, ok:!!st.ok, score:st.score }; touchWorkout(w); };
  const segs = (id, fn) => $(id).addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; fn(b.dataset.k); $(id).querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed", id==="#stk-show" ? String(!!st.show[x.dataset.k]) : String(x===b))); frame(); persist(); });
  segs("#stk-style", k=>st.style=+k); segs("#stk-pos", k=>st.pos=+k); segs("#stk-show", k=>st.show[k]=!st.show[k]);
  $("#stk-play").onclick = () => vid.paused ? vid.play().catch(()=>{}) : vid.pause();
  $("#stk-frame").onclick = () => { frame(); cv.toBlob(b => saveFile(`${slug(ex.name)}-${w.date}-seria${j+1}.png`, b), "image/png"); };
  $("#stk-rec").onclick = () => recordWithSticker(vid, cv, loop, `${slug(ex.name)}-${w.date}-seria${j+1}`);
  // Instagram check: automatic signals from the log + things only you can judge on the clip.
  const auto = [
    ...(S.settings.details ? [["Technika oceniona na 4–5", (s.rate||0)>=4]] : []),
    tt==="hs" ? ["Seria zaznaczona jako zrobiona", !!s.ok] : tt==="time" ? ["Wytrzymany cel czasu", (s.sec||0) >= (ex.secGoal||0)] : ["Seria zrobiona w pełnym zakresie (≥ dolny cel powt.)", (s.r||0)>=ex.repMin],
    [tt==="time"?"Czas co najmniej taki jak ostatnio":tt==="band"?"Guma nie mocniejsza niż ostatnio":"Ciężar co najmniej taki jak ostatnio", setValue(ex,s) >= (previousEx(keyOf(ex), w.date, w.id) ? exStats(previousEx(keyOf(ex), w.date, w.id).ex).top : 0)],
  ];
  const manual = [["light","Dobre światło, widać sylwetkę"],["frame","Całe ciało i sztanga w kadrze"],["stable","Telefon stabilny, bez przypadkowych osób"],["clean","Bez nieudanego powtórzenia na końcu"]];
  function renderInsta(){
    const score = auto.filter(a=>a[1]).length + manual.filter(([k])=>st.checks[k]).length + (label.pr?1:0);
    const max = auto.length + manual.length + 1;
    const cls = score>=max-1?"good":score>=max-3?"mid":"bad";
    const was = st.ok; st.ok = cls==="good"; st.score = `${score}/${max}`; if(was !== st.ok) persist();
    const txt = cls==="good"?"🎥 Wrzucaj!":cls==="mid"?"Prawie. Popraw zaznaczone niżej.":"Lepiej zostaw do analizy techniki.";
    $("#insta").innerHTML = `<div class="verdict ${cls}"><b class="num">${score}/${max}</b><span><strong>${txt}</strong>${label.pr?'<br><span class="small">To rekord, więc jest się czym pochwalić.</span>':""}</span></div>
      ${auto.map(([t,ok])=>`<div class="check"><input type="checkbox" disabled ${ok?"checked":""}><span>${esc(t)} <span class="small muted">(z dziennika)</span></span></div>`).join("")}
      ${manual.map(([k,t])=>`<label class="check"><input type="checkbox" data-ck="${k}" ${st.checks[k]?"checked":""}><span>${esc(t)}</span></label>`).join("")}`;
  }
  $("#insta").addEventListener("change", e => { const k = e.target.dataset.ck; if(k){ st.checks[k] = e.target.checked; persist(); renderInsta(); } });
  renderInsta();
  root.querySelector(".modal").addEventListener("click", e => { if(e.target.classList.contains("modal") || e.target.closest("[data-mclose]")){ cancelAnimationFrame(raf); vid.pause(); vid.removeAttribute("src"); root.innerHTML=""; if(Sync.dirtyView){ Sync.dirtyView=false; } render(); } });
}
function roundRect(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
const slug = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/ł/g,"l").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
async function recordWithSticker(vid, cv, loop, name){
  if(!cv.captureStream || !window.MediaRecorder){ toast("Ta przeglądarka nie nagra filmu. Zapisz kadr."); return; }
  const types = ["video/mp4;codecs=avc1","video/mp4","video/webm;codecs=vp9","video/webm"];
  const type = types.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
  let rec; try{ rec = new MediaRecorder(cv.captureStream(30), type?{mimeType:type, videoBitsPerSecond:6e6}:{}); }catch(e){ toast("Nie udało się uruchomić nagrywania."); return; }
  const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = () => { const b = new Blob(chunks, { type: rec.mimeType || "video/webm" }); saveFile(`${name}.${(rec.mimeType||"").includes("mp4")?"mp4":"webm"}`, b); };
  const btn = $("#stk-rec"); btn.disabled = true; btn.textContent = "Nagrywanie…";
  vid.currentTime = 0; await new Promise(r => vid.addEventListener("seeked", r, { once:true }));
  rec.start(250); vid.play().catch(()=>{});
  vid.addEventListener("ended", () => { rec.stop(); btn.disabled=false; btn.textContent="Nagraj film z naklejką"; }, { once:true });
}
async function saveFile(filename, data){
  if(!data) return;
  const blob = data instanceof Blob ? data : new Blob([data]);
  // On iPhone the share sheet lets you save straight to Photos or post to Instagram.
  try{ const f = new File([blob], filename, { type: blob.type }); if(navigator.canShare && navigator.canShare({ files:[f] })){ await navigator.share({ files:[f] }); return; } }catch(e){ if(e && e.name==="AbortError") return; }
  try{ const a = document.createElement("a"); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); }catch(e){ toast("Nie można zapisać pliku w tym widoku."); }
}

/* ---------- events ---------- */
function setAt(path){ const [i,j] = path.split(".").map(Number); const w = S.workouts[UI.activeId]; return { w, i, j, ex:w.exercises[i], s: j!=null ? w.exercises[i].sets[j] : null }; }
function refreshEx(i){ const w=S.workouts[UI.activeId]; const el = document.querySelector(`[data-sum="${i}"]`); if(el) el.innerHTML = exSummary(w, w.exercises[i]); }
function rerenderEx(i){ const w=S.workouts[UI.activeId]; const el = document.querySelector(`[data-ex="${i}"]`); if(el) el.outerHTML = exCard(w, w.exercises[i], i); }

document.addEventListener("click", async e => {
  const t = e.target.closest("button,[data-open]"); if(!t) return;
  const d = t.dataset;
  if(d.tab){ UI.tab = d.tab; UI.confirmDel = null; render(); window.scrollTo(0,0); return; }
  if(d.start){ startWorkout(d.start); return; }
  if(d.open){ UI.activeId = d.open; render(); window.scrollTo(0,0); return; }
  if("close" in d){ const w = S.workouts[UI.activeId]; if(w) touchWorkout(w); UI.activeId = null; UI.confirmDel=null; render(); toast("Trening zapisany"); return; }
  if(d.del){ if(UI.confirmDel!==d.del){ UI.confirmDel=d.del; t.textContent="Na pewno usunąć?"; return; }
    const w = S.workouts[d.del]; w.deleted = true; w.exercises.forEach(ex=>ex.sets.forEach(s=>s.video && removeVideo(s.video))); touchWorkout(w); UI.activeId=null; UI.confirmDel=null; render(); toast("Trening usunięty"); return; }
  if(d.swap){ swapVariant(+d.swap); return; }
  if(d.editname){ const prev = UI.editName; UI.editName = +d.editname; if(prev!=null && prev!==UI.editName) rerenderEx(prev); rerenderEx(UI.editName); focusEnd(`#ex-name-${d.editname}`); return; }
  if(d.savename){ renameEx(+d.savename); return; }
  if("cancelname" in d){ const k = UI.editName; UI.editName = null; if(k!=null) rerenderEx(k); return; }
  if(d.addset){ const { w, ex } = setAt(d.addset); const last = ex.sets[ex.sets.length-1] || {}, ty = typeOf(ex);
    ex.sets.push(ty==="hs" ? { ok:false, note:"", video:null } : ty==="time" ? { sec:null, rate:null, fat:null, note:"", video:null }
      : ty==="band" ? { b:last.b??0, r:null, rir:null, rate:null, fat:null, note:"", video:null } : { w:last.w??null, r:null, rir:null, rate:null, fat:null, note:"", video:null });
    touchWorkout(w); rerenderEx(+d.addset); updateProgress(); return; }
  if(d.rmset){ const { w, ex } = setAt(d.rmset); const s = ex.sets.pop(); if(s && s.video) removeVideo(s.video); touchWorkout(w); rerenderEx(+d.rmset); updateProgress(); return; }
  if(d.wview){ UI.wview = d.wview; UI.openSet = null; render(); return; }
  if(d.more){ UI.openSet = UI.openSet===d.more ? null : d.more; rerenderEx(+d.more.split(".")[0]); return; }
  if(d.step){ const [i,j,f,dir] = d.step.split("."); const { w, ex, s } = setAt(`${i}.${j}`);
    const inc = f==="w" ? (ex.inc||2.5) : f==="sec" ? 5 : 1;
    if(s[f]==null) s[f] = f==="r" ? (s.goal||ex.goalReps||ex.repMax||8) : f==="sec" ? (ex.secGoal||20) : 0;
    else s[f] = Math.max(0, Math.round((s[f] + (+dir)*inc)*100)/100);
    const row = t.closest("[data-set]"); row.querySelector(`[data-sf="${f}"]`).value = s[f];
    if(f==="w") carryForward(+i, +j, "w");
    const dn = setDone(ex, s); row.classList.toggle("done", dn); const c = row.querySelector(".chk"); if(c) c.classList.toggle("on", dn);
    touchWorkout(w); refreshEx(+i); updateProgress(); return; }
  if(d.check){ const { w, ex, s, i } = setAt(d.check); const ty = typeOf(ex);
    if(setDone(ex, s)){ if(ty==="time") s.sec = null; else s.r = null; }
    else if(ty==="time") s.sec = s.sec || ex.secGoal || 1;
    else s.r = s.r || s.goal || ex.goalReps || ex.repMax || 1;
    touchWorkout(w); rerenderEx(i); updateProgress(); return; }
  if("textentry" in d){ openTextEntry(); return; }
  if("teclose" in d){ $("#modal-root").innerHTML = ""; return; }
  if("teadd" in d){ commitTextEntry(); return; }
  if("copytext" in d){ const txt = workoutText(S.workouts[UI.activeId]); try{ await navigator.clipboard.writeText(txt); toast("Trening skopiowany jako tekst"); }catch(err){ toast("Nie udało się skopiować."); } return; }
  if(d.hsdone){ const { w, s, i } = setAt(d.hsdone); s.ok = !s.ok; touchWorkout(w); rerenderEx(i); updateProgress(); return; }
  if(d.rate){ const p = t.closest("[data-set]").dataset.set; const { w, s, i } = setAt(p); s.rate = s.rate===+d.rate ? null : +d.rate; touchWorkout(w); t.parentNode.querySelectorAll("button").forEach(b=>b.classList.toggle("on", +b.dataset.rate===s.rate)); refreshEx(i); return; }
  if(d.note){ UI.noteOpen = d.note; rerenderEx(+d.note.split(".")[0]); const ta = document.querySelector(`[data-set="${d.note}"] textarea`); if(ta) ta.focus(); return; }
  if(d.rmvid){ const { w, s, i } = setAt(d.rmvid); if(s.video){ const g = s.video.gallery; removeVideo(s.video); s.video = null; s.insta = null; if(g) toast("Film odpięty. W Zdjęciach nic się nie zmieniło."); } touchWorkout(w); rerenderEx(i); return; }
  if(d.savevid){ const { s } = setAt(d.savevid), f = VDB.files[s.video.key]; if(f) saveFile(f.name || "film.mov", f); return; }
  if(d.sticker){ const [i,j] = d.sticker.split(".").map(Number); openSticker(i,j); return; }
  // plan
  if(d.addday != null && "addday" in d){ S.plan.days.push({ id:"d-"+uid(), name:"Nowy dzień", exercises:[] }); touchPlan(); render(); return; }
  if(d.rmday){ const di=+d.rmday; if(UI.confirmDay!==di){ UI.confirmDay=di; t.textContent="Na pewno?"; return; } S.plan.days.splice(di,1); UI.confirmDay=null; touchPlan(); render(); return; }
  if("addband" in d){ S.settings.bands.push({ name:"Nowa guma", color:"#888888" }); S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); render(); return; }
  if(d.rmband){ S.settings.bands.pop(); S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); render(); return; }
  if(d.addex){ const di = +d.addex, list = S.plan.days[di].exercises; list.push({ id:"e-"+uid(), name:"", sets:3, repMin:8, repMax:12, weight:20, inc:2.5, tempo:S.settings.tempo }); touchPlan(); render(); focusEnd(`[data-pex="${di}.${list.length-1}"] [data-pe="name"]`); return; }
  if(d.addvar){ const [di,ei] = d.addvar.split(".").map(Number); const list = S.plan.days[di].exercises, e = list[ei];
    if(!(e.slot||"").trim()){ let n = 1, used = new Set(list.map(o=>(o.slot||"").trim().toUpperCase())); let lbl; do { lbl = String.fromCharCode(64 + Math.min(26, ei+n)); n++; } while(used.has(lbl) && n < 30); e.slot = lbl; }
    const copy = Object.assign({}, e, { id:"e-"+uid(), name:"" });
    let at = ei+1; while(at < list.length && (list[at].slot||"").trim().toUpperCase()===(e.slot||"").trim().toUpperCase()) at++;
    list.splice(at, 0, copy); touchPlan(); render();
    focusEnd(`[data-pex="${di}.${at}"] [data-pe="name"]`); return; }
  if(d.rmex){ const [di,ei] = d.rmex.split(".").map(Number); S.plan.days[di].exercises.splice(ei,1); touchPlan(); render(); return; }
  // stats
  if("sample" in d){ loadSample(); return; }
  if("clearsample" in d){ for(const w of Object.values(S.workouts)) if(w.sample) delete S.workouts[w.id]; saveLocal(); render(); toast("Przykłady usunięte"); return; }
  // team
  if("copycode" in d){ const code = encodeCode(); const ta = $("#mycode"); ta.value = code; ta.hidden = false;
    try{ await navigator.clipboard.writeText(code); toast("Kod skopiowany. Wyślij go bratu."); }catch(err){ ta.focus(); ta.select(); toast("Zaznaczyłem kod, skopiuj go ręcznie."); } return; }
  if("addfriend" in d){ try{ const f = decodeCode($("#friendcode").value); const k = S.friends.findIndex(x=>x.name===f.name); if(k>=0) S.friends[k]=f; else S.friends.push(f); S.friendsAt = Date.now(); saveLocal(); queueAthlete(); render(); toast(`Dodano: ${f.name}`); }catch(err){ toast("To nie wygląda na kod osiągnięć. Powinien zaczynać się od DP1:"); } return; }
  if(d.rmfriend){ S.friends.splice(+d.rmfriend,1); S.friendsAt = Date.now(); saveLocal(); queueAthlete(); render(); return; }
  if("allach" in d){ UI.allAch = !UI.allAch; render(); return; }
  if("hideinstall" in d){ UI.hideInstall = true; render(); return; }
  if("signup" in d){ signIn("up"); return; }
  if("google" in d){ googleSignIn(); return; }
  if("magic" in d){ magicLink(); return; }
  if("signout" in d){ await Sync.sb.auth.signOut(); render(); return; }
  if("export" in d){ saveFile(`dziennik-progresu-${today()}.json`, new Blob([JSON.stringify(S,null,1)],{type:"application/json"})); return; }
});

document.addEventListener("input", e => {
  const t = e.target; const d = t.dataset;
  if(d.sf){
    const p = t.closest("[data-set]").dataset.set; const { w, s, i } = setAt(p);
    if(d.sf==="note") s.note = t.value;
    else if(d.sf==="fat"){ s.fat = +t.value; t.removeAttribute("data-unset"); t.nextElementSibling.textContent = s.fat+"/10"; }
    else s[d.sf] = num(t.value);
    const row = t.closest("[data-set]"), dn = setDone(w.exercises[i], s); row.classList.toggle("done", dn);
    const c = row.querySelector(".chk"); if(c) c.classList.toggle("on", dn);
    if(d.sf==="w" || d.sf==="b") carryForward(i, +p.split(".")[1], d.sf);
    w.updatedAt = Date.now(); saveLocal(); queueWorkout(w.id); queueAthlete(); refreshEx(i); updateProgress(); return;
  }
  if(d.wf){ const w = S.workouts[UI.activeId]; w[d.wf] = t.value; touchWorkout(w); if(d.wf==="date"){ w.exercises.forEach((_,i)=>refreshEx(i)); } return; }
  if(d.pd){ const di = +t.closest("[data-day]").dataset.day; S.plan.days[di].name = t.value; touchPlan(); return; }
  if(d.pe){ const [di,ei] = t.closest("[data-pex]").dataset.pex.split(".").map(Number); const ex = S.plan.days[di].exercises[ei];
    const refocus = k => focusEnd(`[data-pex="${di}.${ei}"] [data-pe="${k}"]`);
    if("num" in d){
      // "30s" typed as the reps goal means the exercise is held for time
      const m = (d.pe==="repMin"||d.pe==="repMax") && /^\s*(\d+)\s*s$/i.exec(t.value);
      if(m){ ex.type = "time"; ex.secGoal = +m[1]; ex.secInc = ex.secInc||5; ex.startAt = Date.now(); touchPlan(); planToWorkout(ex); render(); refocus("secGoal"); toast("Zmieniłem rodzaj na sekundy"); return; }
      const v = num(t.value); if(v==null) return; // empty or not a number: keep the last value
      ex[d.pe] = v;
    } else ex[d.pe] = t.value;
    if(d.pe==="prog"||d.pe==="incUnit"){ const fresh = t.value==="cycle" && !ex.cycle; if(fresh) ex.cycle = newCycle(ex); touchPlan(); render(); if(fresh) openCycle(di, ei); return; }
    if(d.pe==="type"){ if(t.value==="time"){ ex.secGoal = ex.secGoal || (ex.repMax && ex.repMax!==12 ? ex.repMax : 20); ex.secInc = ex.secInc||5; } if(t.value==="band" && ex.band==null) ex.band = 0; touchPlan(); planToWorkout(ex); render(); refocus("type"); return; }
    if(d.pe==="weight"||d.pe==="band"||d.pe==="secGoal") ex.startAt = Date.now();
    touchPlan(); if(d.pe!=="name" && d.pe!=="slot") planToWorkout(ex); return; }
  if(d.bf){ const k = +t.closest("[data-band]").dataset.band; S.settings.bands[k][d.bf] = t.value; S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); return; }
  if(d.st){ const k = d.st; S.settings[k] = (k==="prog"||k==="incUnit") ? t.value : (num(t.value) ?? 0); S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete();
    if(t.tagName==="SELECT") render(); return; }
  if(d.pw){ const [k, f] = [+t.closest("[data-week]").dataset.week, d.pw]; const wk = S.settings.period.weeks[k]; wk[f] = f==="name" ? t.value : f==="deload" ? t.checked : (num(t.value) ?? 0);
    S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); if(f==="deload") render(); return; }
  if(t.id==="set-details"){ S.settings.details = t.checked; UI.openSet = null; S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); return; }
  if(t.id==="period-on"){ const p = S.settings.period; p.on = t.checked; if(p.on && !p.weeks.length) p.weeks = PERIOD_TEMPLATES.up31.weeks.map(w=>({...w})); if(p.on && !p.start) p.start = mondayOf(today()); S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); render(); return; }
  if(t.id==="period-start"){ S.settings.period.start = t.value; S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); render(); return; }
  if(t.id==="te-text"){ teDraftPreview(); return; }
  if(t.id==="te-name"){ UI.teName = t.value; return; }
  if(t.id==="my-name"){ S.name = t.value.slice(0,40); saveLocal(); queueAthlete(); return; }
  if(t.id==="start-date"){ UI.startDate = t.value; saveLocal(); return; }
});
document.addEventListener("change", async e => {
  const t = e.target;
  if("num" in t.dataset){ // show what was actually saved
    const px = t.dataset.pe && t.closest("[data-pex]");
    if(px){ const [di,ei] = px.dataset.pex.split(".").map(Number), v = S.plan.days[di].exercises[ei][t.dataset.pe]; if(v!=null) t.value = v; }
    else { const v = num(t.value); t.value = v==null ? "" : v; }
  }
  if(t.id==="stat-ex"){ UI.statEx = t.value; render(); return; }
  if(t.id==="stat-day"){ UI.statDay = t.value; render(); return; }
  if(t.dataset.video){
    const f = t.files && t.files[0]; if(!f) return;
    const { w, s, i } = setAt(t.dataset.video), id = t.dataset.video, now = Date.now();
    const v = { key:"v-"+uid(), gallery:true, name:f.name, size:f.size, type:f.type, at:now };
    // iOS may stamp a picked file with the current time, so only an older date counts as when it was shot.
    if(f.lastModified && now - f.lastModified > 120000) v.shot = f.lastModified;
    const url = linkFile(v, f);
    s.video = v; UI.openSet = id; touchWorkout(w); rerenderEx(i); toast("Film podpięty do serii");
    Object.assign(v, await readVideo(url));
    if(s.video===v){ touchWorkout(w); if(UI.activeId===w.id && UI.tab==="train" && !document.activeElement.matches("input,textarea")) rerenderEx(i); }
    return;
  }
  if(t.dataset.relink){
    const f = t.files && t.files[0]; if(!f) return;
    const { s, i, j } = setAt(t.dataset.relink); linkFile(s.video, f); $("#modal-root").innerHTML = ""; rerenderEx(i); openSticker(i, j); return;
  }
  if(t.id==="import"){
    const f = t.files && t.files[0]; if(!f) return;
    try{ const o = JSON.parse(await f.text()); if(!o || !o.plan || !o.workouts) throw 0;
      S.plan = o.plan; S.plan.updatedAt = Date.now(); S.name = o.name || S.name; S.friends = o.friends || S.friends;
      for(const [id,w] of Object.entries(o.workouts)){ if(!S.workouts[id] || (w.updatedAt||0) > (S.workouts[id].updatedAt||0)){ S.workouts[id] = w; queueWorkout(id); } }
      S.samplePlan = false; saveLocal(); queueAthlete(); render(); toast("Kopia wczytana");
    }catch(err){ toast("Ten plik nie jest kopią Dziennika Progresu."); }
  }
});

function afterRender(){}
/* Put the caret after the text, so typing continues the name instead of starting before it. */
function focusEnd(sel){ const el = document.querySelector(sel); if(!el) return; el.focus(); const n = el.value.length; try{ el.setSelectionRange(n, n); }catch(e){} el.scrollIntoView({ block:"center" }); }
document.addEventListener("focusin", e => { const t = e.target; if(t.matches && t.matches('input[type=text]')) setTimeout(() => { try{ const n = t.value.length; if(t.selectionStart===0 && t.selectionEnd===0 && n) t.setSelectionRange(n, n); }catch(err){} }, 0); });
/* App colours: accent for buttons, custom background; text colours follow the background's brightness. */
function hexLum(hex){ const m = /^#?([0-9a-f]{6})$/i.exec(hex||""); if(!m) return null; const v = parseInt(m[1],16), c = [v>>16, v>>8&255, v&255].map(x=>{ x/=255; return x<=0.03928 ? x/12.92 : Math.pow((x+0.055)/1.055, 2.4); }); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; }
function applyTheme(){
  const th = S.settings.theme || {}, root = document.documentElement;
  let mode = th.mode && th.mode!=="auto" ? th.mode : null;
  const bgL = hexLum(th.bg);
  if(bgL!=null) mode = bgL < 0.2 ? "dark" : "light";
  if(mode) root.dataset.theme = mode; else delete root.dataset.theme;
  ["--accent","--accent-soft","--accent-ink","--bg","--surface","--surface-2","--line"].forEach(v=>root.style.removeProperty(v));
  if(th.accent){ root.style.setProperty("--accent", th.accent); root.style.setProperty("--accent-soft", `color-mix(in srgb, ${th.accent} 18%, transparent)`); root.style.setProperty("--accent-ink", hexLum(th.accent) > 0.4 ? "#141c2b" : "#ffffff"); }
  if(th.bg){ const dark = bgL < 0.2, mix = dark ? "#ffffff" : "#000000";
    root.style.setProperty("--bg", th.bg);
    root.style.setProperty("--surface", `color-mix(in srgb, ${th.bg} ${dark?90:35}%, #ffffff)`);
    root.style.setProperty("--surface-2", `color-mix(in srgb, ${th.bg} ${dark?84:70}%, #ffffff)`);
    root.style.setProperty("--line", `color-mix(in srgb, ${th.bg} ${dark?78:85}%, ${mix})`); }
  const meta = document.querySelector('meta[name=theme-color]'); if(meta) meta.setAttribute("content", th.bg || th.accent || "#1f5fd1");
}
function saveTheme(){ S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); applyTheme(); }
document.addEventListener("click", e => {
  const p = S.settings.period, el = e.target.closest("[data-ptpl],[data-addweek],[data-rmweek],[data-pnow],[data-swatch]"); if(!el) return;
  const d = el.dataset;
  if(d.ptpl){ p.weeks = PERIOD_TEMPLATES[d.ptpl].weeks.map(w=>({...w})); if(!p.start) p.start = mondayOf(today()); }
  else if("addweek" in d) p.weeks.push({ name:`Tydzień ${p.weeks.length+1}`, pct:100, sets:0 });
  else if(d.rmweek) p.weeks.splice(+d.rmweek, 1);
  else if("pnow" in d) p.start = mondayOf(today());
  else if(d.swatch){ const [k, v] = d.swatch.split(":"); S.settings.theme[k] = v; if(k==="bg" && !v) S.settings.theme.mode = "auto"; saveTheme(); render(); return; }
  S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); render();
});
document.addEventListener("click", e => {
  const m = e.target.closest("[data-mode]"); if(m){ S.settings.theme.mode = m.dataset.mode; S.settings.theme.bg = ""; saveTheme(); render(); return; }
  if(e.target.closest("[data-resettheme]")){ S.settings.theme = { mode:"auto", accent:"", bg:"" }; saveTheme(); render(); }
});
document.addEventListener("input", e => {
  const t = e.target;
  if(t.id==="set-accent"){ S.settings.theme.accent = t.value; saveTheme(); }
  if(t.id==="set-bg"){ S.settings.theme.bg = t.value; saveTheme(); }
  if(t.id==="set-tempo"){ S.settings.tempo = t.value.replace(/[^0-9xX-]/g,"").slice(0,7); S.settings.updatedAt = Date.now(); saveLocal(); queueAthlete(); }
});
applyTheme();
document.addEventListener("submit", e => { if(e.target.id==="auth-form"){ e.preventDefault(); signIn("in"); } });
/* Fields save as you type; this button confirms it: stores the plan now, waits for the account and says where it landed. */
async function savePlanEx(btn){
  const [di, ei] = btn.dataset.saveex.split(".").map(Number), ex = S.plan.days[di].exercises[ei];
  if(!(ex.name||"").trim()){ toast("Wpisz nazwę ćwiczenia, żeby je zapisać."); focusEnd(`[data-pex="${di}.${ei}"] [data-pe="name"]`); return; }
  btn.disabled = true; btn.textContent = "Zapisuję…"; Sync.lastError = null;
  touchPlan();
  const local = saveLocal(), account = !!(Sync.sb && Sync.uid);
  if(account){ const until = Date.now() + 8000; while((Sync.pending.has("a") || Sync.writing.has("a")) && Date.now() < until) await new Promise(r=>setTimeout(r,150)); }
  const cloud = account && !Sync.lastError && !Sync.pending.has("a") && !Sync.writing.has("a");
  toast(cloud ? `Zapisano na koncie: ${ex.name}` : !local ? "Nie udało się zapisać: brak miejsca w przeglądarce albo tryb prywatny." : account ? "Zapisano na tym urządzeniu. Na konto zapiszę, gdy wróci połączenie." : `Zapisano na tym urządzeniu: ${ex.name}`);
  btn.disabled = false; btn.textContent = local || cloud ? "✓ Zapisano" : "Zapisz ćwiczenie";
  setTimeout(() => { btn.textContent = "Zapisz ćwiczenie"; }, 2500);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-saveex]"); if(b) savePlanEx(b); });
/* The app open in a second tab: take over what is newer there, so this tab never writes an old plan back. */
window.addEventListener("storage", e => {
  if(e.key!=="dp.state" || !e.newValue) return;
  let o; try{ o = JSON.parse(e.newValue); }catch(err){ return; }
  let changed = false;
  if(o.plan && (o.plan.updatedAt||0) > (S.plan.updatedAt||0)){ S.plan = o.plan; S.samplePlan = o.samplePlan; changed = true; }
  if(o.settings && (o.settings.updatedAt||0) > (S.settings.updatedAt||0)){ S.settings = o.settings; applyTheme(); changed = true; }
  for(const w of Object.values(o.workouts||{})) if(!S.workouts[w.id] || (w.updatedAt||0) > (S.workouts[w.id].updatedAt||0)){ S.workouts[w.id] = w; changed = true; }
  if(changed) softRender();
});
/* Refresh: finish pending saves, fetch a newer app version if there is one, reload. */
async function refreshAll(){
  const btn = $("#refresh"); if(btn) btn.classList.add("spin");
  const until = Date.now() + 5000;
  while((Sync.pending.size || Sync.writing.size) && Date.now() < until) await new Promise(r=>setTimeout(r,200));
  try{ const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if(reg) await reg.update(); }catch(e){}
  try{ await Promise.all(["./", "app.js", "config.js"].map(u => fetch(u, { cache:"reload" }))); }catch(e){}
  location.reload();
}
document.addEventListener("click", e => { if(e.target.closest("#refresh")){ refreshAll(); return; } });
document.addEventListener("click", e => { if(e.target.closest("#sync")){ UI.tab="settings"; render(); window.scrollTo(0,0); } });

render();
initSync();
})();
