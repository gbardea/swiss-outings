/* Swiss Outings — places, stamps, season card, photos and friends' scores.
   Tables: stamps, stamp_photos, outing_prompts, saved_places, photo_reports, household_blocks (20261228_passport.sql).
   Every stamp keeps its own name, date and canton, because events are deleted once they are over. */
(function(){
"use strict";
const A = window.__app, S = A.S, esc = A.esc, icon = A.icon, G = window.SO_geo;
const $ = (s, r=document) => r.querySelector(s);
const db = () => window.sb;

/* ---------- stamp icons: 48x48, one colour ---------- */
const ln = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const IC = {
sled:`<path d="M8 32h26c5 0 7-3 7-7M12 32v-8M30 32v-8M8 24h26M14 18h14" ${ln}/>`,
fog:`<circle cx="33" cy="14" r="5" fill="currentColor"/><path d="M6 31 19 13l8 11 4-5 9 12z" fill="currentColor"/><path d="M6 36h30M13 41h28" ${ln}/>`,
shoe:`<path d="M17 7c6 0 8 6 8 12s-3 10-4 16c0 4-1 6-3 6s-3-2-4-6c-1-6-5-10-5-16s2-12 8-12z" ${ln}/><path d="M10 18h15M11 25h12M17 18v7" stroke="currentColor" stroke-width="2.4"/><path d="M33 12v26M29 34h8" ${ln}/>`,
fire:`<path d="M9 21h26l-3 12c-1 3-3 4-6 4h-8c-3 0-5-1-6-4z" fill="currentColor"/><path d="M35 24h7M22 18 34 6M17 41h10" ${ln}/><path d="M15 15c-3-3 2-4 0-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
mask:`<path d="M10 17c0-6 6-9 14-9s14 3 14 9c0 13-6 24-14 24S10 30 10 17z" ${ln}/><path d="m14 19 7 3M34 19l-7 3M24 22v6M17 32c4 4 10 4 14 0M11 12 6 5M37 12l5-7" ${ln}/>`,
ice:`<path d="M14 7h10v14l11 4c3 1 4 3 4 7H14z" fill="currentColor"/><path d="M18 32v5M34 32v5M10 39h29c2 0 3-1 3-3" ${ln}/>`,
match:`<path d="m13 7 14 27h9M35 7 21 34h-9" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="24" cy="41" rx="6" ry="2.4" fill="currentColor"/>`,
show:`<path d="M18 34V11l18-4v22" ${ln}/><ellipse cx="13.5" cy="34" rx="5" ry="4" fill="currentColor"/><ellipse cx="31.5" cy="30" rx="5" ry="4" fill="currentColor"/>`,
train:`<path d="M8 33V20h15v-7h14v20z" fill="currentColor"/><path d="M13 20v-8M10 12h6" ${ln}/><circle cx="15" cy="36" r="4" fill="currentColor"/><circle cx="31" cy="36" r="4" fill="currentColor"/><path d="M5 42h37" stroke="currentColor" stroke-width="2.4"/>`,
museum:`<path d="M7 18 24 7l17 11z" fill="currentColor"/><path d="M12 21v14M20 21v14M28 21v14M36 21v14M7 39h34" ${ln}/>`,
free:`<path d="m24 5 10 14h-5l8 11H11l8-11h-5z" fill="currentColor"/><path d="M24 30v11M14 41h20" ${ln}/>`,
canton:`<path d="M10 8h28v15c0 9-6 15-14 19C16 38 10 32 10 23z" ${ln}/><path d="M24 15v15M16.5 22.5h15" stroke="currentColor" stroke-width="5"/>`,
blossom:`<circle cx="24" cy="13" r="6" fill="currentColor"/><circle cx="14" cy="21" r="6" fill="currentColor"/><circle cx="34" cy="21" r="6" fill="currentColor"/><circle cx="18" cy="31" r="6" fill="currentColor"/><circle cx="30" cy="31" r="6" fill="currentColor"/><path d="M24 34v9" ${ln}/>`,
fall:`<path d="M8 10h10M30 10h10M18 10v24M24 14v22M30 10v24" ${ln}/><path d="M9 41c3-4 6-4 9 0 3-4 7-4 10 0 3-4 7-4 10 0" ${ln}/>`,
farm:`<path d="M12 18 6 13M36 18l6-5" ${ln}/><path d="M12 16h24v12c0 8-5 13-12 13S12 36 12 28z" ${ln}/><path d="M16 31h16" ${ln}/><circle cx="19" cy="23" r="2.2" fill="currentColor"/><circle cx="29" cy="23" r="2.2" fill="currentColor"/>`,
castle:`<path d="M9 41V12h6v5h5v-5h8v5h5v-5h6v29H29v-8a5 5 0 0 0-10 0v8z" fill="currentColor"/>`,
market:`<path d="M8 9h32l3 11H5z" fill="currentColor"/><path d="M10 24v16h28V24M10 32h28" ${ln}/>`,
bike:`<circle cx="13" cy="31" r="8" ${ln}/><circle cx="36" cy="31" r="8" ${ln}/><path d="m13 31 7-14h11l5 14M20 17l8 14H13M17 12h6M31 17l-1-5h5" ${ln}/>`,
boat:`<path d="M6 31h36l-5 9H11z" fill="currentColor"/><path d="M23 27V6l14 21zM19 27H9l10-14z" fill="currentColor"/>`,
picnic:`<path d="M7 20h34l-4 20H11z" fill="currentColor"/><path d="M14 20C14 4 34 4 34 20" ${ln}/>`,
swim:`<circle cx="33" cy="15" r="5" fill="currentColor"/><path d="m9 26 11-11 10 11" ${ln}/><path d="M6 33c4-4 8-4 12 0s8 4 12 0 8-4 12 0M6 41c4-4 8-4 12 0s8 4 12 0 8-4 12 0" ${ln}/>`,
summit:`<path d="M4 41 21 15l8 12 4-5 11 19z" fill="currentColor"/><path d="M21 15V5l10 4-10 4" ${ln}/>`,
tent:`<path d="M24 9 5 40h12l7-13 7 13h12z" fill="currentColor"/><path d="m24 9-3-4M24 9l3-4" ${ln}/>`,
works:`<path d="M24 24V8M24 24v14M24 24l12-11M24 24 12 13M24 24h16M24 24H8M24 24l11 11M24 24 13 35" ${ln}/>`,
alp:`<path d="M5 30 33 12c5 0 9 6 9 12v6z" fill="currentColor"/><path d="M5 30h37v9H5z" ${ln}/><circle cx="16" cy="35" r="1.8" fill="currentColor"/><circle cx="31" cy="34" r="2.4" fill="currentColor"/>`,
cows:`<path d="M24 6v5" ${ln}/><path d="M12 34c3-4 3-23 12-23s9 19 12 23z" fill="currentColor"/><circle cx="24" cy="39" r="3.6" fill="currentColor"/>`,
leaf:`<path d="M39 8C18 8 9 17 9 27c0 7 5 10 10 10C30 37 39 27 39 8z" fill="currentColor"/><path d="M7 42c5-9 11-15 20-21" ${ln}/>`,
grape:`<path d="M24 5v8M24 9c4-5 9-4 12-2-2 4-7 6-12 2z" ${ln}/><circle cx="15" cy="19" r="5" fill="currentColor"/><circle cx="26" cy="19" r="5" fill="currentColor"/><circle cx="20" cy="28" r="5" fill="currentColor"/><circle cx="31" cy="28" r="5" fill="currentColor"/><circle cx="25" cy="37" r="5" fill="currentColor"/>`,
lantern:`<path d="M18 10a6 6 0 0 1 12 0" ${ln}/><path d="M13 13h22l3 22H10z" ${ln}/><path d="M24 19c5 5 4 11 0 11s-5-6 0-11z" fill="currentColor"/><path d="M12 41h24" ${ln}/>`,
own:`<path d="M24 42C15 31 11 25 11 18a13 13 0 0 1 26 0c0 7-4 13-13 24z" ${ln}/><circle cx="24" cy="18" r="5" fill="currentColor"/>`
};
const COL = { sled:"#D52B1E", fog:"#1D6FB8", free:"#1F7A43", museum:"#7A1F3D", show:"#5B3FD0", shoe:"#0E7C86", mask:"#B4491A", match:"#1D4ED8", train:"#8A3B12", ice:"#2A7FA8", fire:"#B4231A", canton:"#D52B1E", blossom:"#C2407A", fall:"#1D6FB8", farm:"#7A4A1E", castle:"#5A4A78", market:"#B4491A", bike:"#0E7C86", boat:"#1D4ED8", picnic:"#1F7A43", swim:"#0F7FA6", summit:"#3F5563", tent:"#2F6B3A", works:"#5B3FD0", alp:"#9A6A00", cows:"#7A4A1E", leaf:"#B4591A", grape:"#6B2A7A", lantern:"#B4491A", own:"#4A5560" };
const LAB = { sled:"Sled run", fog:"Above the fog", free:"A free day out", museum:"Museum day", show:"Live show", shoe:"Snowshoe loop", mask:"Masks and bells", match:"Cheer at a match", train:"Scenic train", ice:"On the ice", fire:"Fondue outside", canton:"A new canton", blossom:"Blossom walk", fall:"By a waterfall", farm:"Farm animals", castle:"Castle visit", market:"At a market", bike:"Bike day", boat:"On a boat", picnic:"First picnic", swim:"Lake swim", summit:"Reach a summit", tent:"Sleep outside", works:"Fireworks", alp:"Alp cheese", cows:"Cow parade", leaf:"Golden forest", grape:"Grapes and wine", lantern:"Lantern night" };
const CARD = {
  winter:["sled","fog","free","museum","show","shoe","mask","match","train","ice","fire","canton"],
  spring:["blossom","fall","free","museum","show","farm","castle","market","bike","boat","picnic","canton"],
  summer:["swim","summit","free","tent","show","works","fall","train","boat","alp","bike","canton"],
  autumn:["cows","leaf","free","museum","show","grape","lantern","castle","fog","match","market","canton"]
};
/* which boxes an outing can fill, most telling first */
const RULE = [
  ["sled",/sled(?!ding dog)|toboggan|schlitt|bob ?run|bob rides|airboard|tubing/],
  ["shoe",/snowshoe|schneeschuh|raquette/],
  ["mask",/chl[äa]us|fasnacht|carnival|potschete|tsch[äa]gg[äa]tt|masked|\bmasks\b|perchten/],
  ["fire",/fondue|raclette|feuerstelle|campfire/],
  ["ice",/ice[- ]skat|skating|ice rink|eisbahn|eisfeld|curling|ice trail|ice palace|glacier palace|ice walk|ice cave|glacier cave|glacier grotto|ice climb|igloo|iglu|frozen lake|ice diving/],
  ["train",/steam (train|loco|railway)|dampf(bahn|zug|lok)|nostalg|heritage railway|historic (train|locomotive)|train ride/],
  ["cows",/cow parade|alpabzug|alpabfahrt|d[ée]salpe|cattle (descent|drive)/],
  ["lantern",/lantern|r[äa]be|lichterumzug/],
  ["works",/firework|feuerwerk/],
  ["fall",/waterfall|rhine falls|rheinfall|saut du/],
  ["castle",/\bcastle|schloss|ch[âa]teau/],
  ["museum",/museum|exhibition|ausstellung|kunsthaus|gallery/],
  ["blossom",/blossom|bl[üu]te|tulip/],
  ["farm",/farm|bauernhof|petting|lambs/],
  ["alp",/alp cheese|chästeilet|cheese dairy|alpk[äa]se/],
  ["grape",/wine|grape|weinfest|winzer|vendange/],
  ["leaf",/larch|golden forest|autumn colou?r|foliage/],
  ["boat",/boat|schiff|steamer|paddle/],
  ["swim",/swim|badi\b|strandbad/],
  ["bike",/\bbike|slowup|cycling|velo/],
  ["picnic",/picnic|brunch/],
  ["fog",/above the fog|sea of fog|nebelmeer/],
  ["market",/market|markt|flea/]
];
const TREK_BOX = t => t.level === "winter" && !/sled|snowshoe/i.test(t.name) ? ["fog"] : /^T[3-6]/.test(t.sac || "") || /summit|gipfel/i.test(t.line || "") ? ["summit"] : [];
function boxesOf(text, extra){ const t = " " + String(text).toLowerCase() + " ", out = []; RULE.forEach(([k, re]) => { if(re.test(t)) out.push(k); }); (extra || []).forEach(k => { if(k && !out.includes(k)) out.push(k); }); return out; }
function eventBoxes(e){ return boxesOf(e.title + " " + (e.tags || []).join(" "), [e.category === "Sport" ? "match" : e.category === "Music" || /circus|musical|theat(re|er)|ballet|opera|puppet|magic show|open ?air (?!ice)|\bshow\b/i.test(e.title.replace(/cattle show|viehschau/i, "") + " " + (e.tags || []).join(" ")) ? "show" : "", e.free || e.priceFromCHF === 0 ? "free" : ""]); }

/* ---------- places (treks, sleep-outside, winter fun) ---------- */
let P = null, byId = {}, loading = null;
function loadPlaces(){
  if(P && P !== "error") return Promise.resolve(P);
  return loading || (loading = fetch("/places.json").then(r => { if(!r.ok) throw new Error(r.status); return r.json(); }).then(j => {
    P = j; byId = {};
    j.treks.forEach(p => p.boxes = boxesOf(p.name + " " + (p.line || ""), [...TREK_BOX(p), /easy|moderate/.test(p.level) && (/ZVV/.test(p.d.lift_cost_text || "") || (!p.d.lift_cost_text && !/gondola|cable|lift|funicular|top|summit|Bahn|BLM/.test(p.d.start_station || ""))) ? "free" : ""]));
    j.camps.forEach(p => p.boxes = boxesOf(p.name, ["tent", p.type === "Straw farm" ? "farm" : ""]));
    j.winter.forEach(p => p.boxes = boxesOf([p.name, p.what, p.line].join(" ").replace(/husky.sled\w*|sleigh/gi, ""), [/^free/i.test(p.price || "") ? "free" : ""]));
    [...j.treks, ...j.camps, ...j.winter].forEach(p => byId[p.id] = p);
    A.render();
  }).catch(() => { P = "error"; loading = null; A.render(); }));
}
const keyOf = id => (byId[id] && byId[id].same) || id;   // the same outing listed twice counts once
const MI = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
function inSeason(p, m = A.TODAY.getMonth()){
  const s = (p.season || "").toLowerCase(); if(/all year|year-round/.test(s)) return true;
  if(p.t === "winter" && !/ – |–|-/.test(s)) return m === 11 || m <= 2;
  let any = false, ok = false; for(const x of s.matchAll(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?: \d{4})?\s*(?:–|-|to)\s*(?:[a-z0-9]+ )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/g)){ any = true; const a = MI.indexOf(x[1]), b = MI.indexOf(x[2]); if(a <= b ? m >= a && m <= b : m >= a || m <= b) ok = true; }
  return any ? ok : p.t === "winter" || p.level === "winter" ? m === 11 || m <= 2 : m >= 4 && m <= 9;
}

/* ---------- seasons ---------- */
const SNAME = { winter:"winter", spring:"spring", summer:"summer", autumn:"autumn" };
function seasonOf(day){ const [y, m] = day.split("-").map(Number); return m === 12 ? y + "-winter" : m <= 2 ? (y - 1) + "-winter" : y + (m <= 5 ? "-spring" : m <= 8 ? "-summer" : "-autumn"); }
const today = () => A.ymd(new Date());
const cur = () => seasonOf(today());
function bounds(s){ const [y, n] = s.split("-"), Y = +y; return n === "winter" ? [`${Y}-12-01`, `${Y + 1}-03-01`] : n === "spring" ? [`${Y}-03-01`, `${Y}-06-01`] : n === "summer" ? [`${Y}-06-01`, `${Y}-09-01`] : [`${Y}-09-01`, `${Y}-12-01`]; }
const kindOf = s => s.split("-")[1];
const daysLeft = () => Math.max(0, Math.round((A.parseD(bounds(cur())[1]) - A.dayOnly(new Date())) / 864e5));
const dstr = d => { const x = A.parseD(d); return x.getDate() + " " + A.MON[x.getMonth()]; };
function when(s, short){ if(s.approx) return short ? "" : "Before " + dstr(bounds(cur())[0]); const x = A.parseD(s.been_on); return s.season === cur() ? dstr(s.been_on) : (short ? A.MON[x.getMonth()] + " ’" + String(x.getFullYear()).slice(2) : dstr(s.been_on) + " " + x.getFullYear()); }

/* ---------- state ---------- */
const D = S.pp = { stamps: [], photos: {}, friends: [], prompts: [], saved: new Set(), counts: {}, blocked: [], seg: "now", pop: null, ready: false };
const mine = () => D.stamps;
const hid = () => S.household && S.household.id;
const now = () => mine().filter(s => s.season === cur());
const stampOf = (ref, thisSeason) => { const k = keyOf(ref); return mine().find(s => s.ref && keyOf(s.ref) === k && s.season === cur()) || (thisSeason ? null : mine().find(s => s.ref && keyOf(s.ref) === k)); };
/* every stamp fills one box, in the order it was added; a new canton comes on top */
function fill(all, season){
  const boxes = CARD[kindOf(season)], f = {}, seen = new Set();
  all.slice().sort((a, b) => a.created_at < b.created_at ? -1 : 1).forEach(s => {
    if(s.season === season){ const b = (s.boxes || []).find(k => boxes.includes(k) && !f[k]); if(b) f[b] = s; if(s.canton && !seen.has(s.canton) && !f.canton) f.canton = s; }
    if(s.canton) seen.add(s.canton);
  });
  return f;
}
const card = () => fill(mine(), cur());
const nCard = () => Object.keys(card()).length;
const mainBox = s => { const f = card(); return Object.keys(f).find(k => k !== "canton" && f[k] === s) || (s.boxes || []).find(k => IC[k]) || (f.canton === s ? "canton" : "own"); };

async function load(){
  if(!hid()) return;
  const q = (t, c) => db().from(t).select(c || "*").then(r => r.error ? [] : r.data || [], () => []);
  const [st, ph, pr, sv, fr, bl] = await Promise.all([q("stamps"), q("stamp_photos"), q("outing_prompts"), q("saved_places"), q("friendships", "household_id,friend_household_id,share_stamps"), q("household_blocks")]);
  D.stamps = st.filter(s => s.household_id === hid()).sort((a, b) => a.been_on < b.been_on ? 1 : a.been_on > b.been_on ? -1 : a.created_at < b.created_at ? 1 : -1);
  D.photos = {}; ph.forEach(p => D.photos[p.stamp_id] = p);
  D.prompts = pr.filter(p => p.household_id === hid()); D.saved = new Set(sv.filter(x => x.household_id === hid()).map(x => x.place_id));
  D.blocked = bl.filter(b => b.household_id === hid()).map(b => b.blocked_household_id);
  const ids = [...new Set(fr.filter(f => f.household_id === hid()).map(f => f.friend_household_id))].filter(i => !D.blocked.includes(i));
  let names = {}; if(ids.length){ const r = await db().from("households").select("id,name").in("id", ids); (r.data || []).forEach(h => names[h.id] = h.name); }
  D.friends = ids.map(id => ({ id, name: names[id] || "A friend", on: !!(fr.find(f => f.household_id === hid() && f.friend_household_id === id) || {}).share_stamps, back: !!(fr.find(f => f.household_id === id && f.friend_household_id === hid()) || {}).share_stamps, stamps: st.filter(s => s.household_id === id).sort((a, b) => a.been_on < b.been_on ? 1 : -1) }));
  D.ready = true; await signUrls();
}
const BUCKET = "postcards"; let signedAt = 0;
async function signUrls(force){
  const l = Object.values(D.photos).filter(p => force || !p.url || Date.now() - signedAt > 50 * 60e3); if(!l.length) return;
  try{ const { data } = await db().storage.from(BUCKET).createSignedUrls(l.map(p => p.path), 3600); (data || []).forEach((x, i) => { l[i].url = x && x.signedUrl || ""; }); signedAt = Date.now(); }catch(e){}
}
function reload(){ return load().then(() => A.render()).catch(() => {}); }

/* ---------- drawing ---------- */
function stampSvg(b, on, txt, r = 0){
  return on ? `<svg class="stamp" viewBox="0 0 80 80" style="color:${COL[b] || COL.own};transform:rotate(${r}deg)" aria-hidden="true"><circle cx="40" cy="40" r="37" fill="#fff"/><circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="40" cy="40" r="31" fill="none" stroke="currentColor" stroke-width="1.2"/><g transform="translate(20 ${txt ? 12 : 20}) scale(.84)">${IC[b] || IC.own}</g>${txt ? `<text x="40" y="64" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="9.5" fill="currentColor">${esc(txt)}</text>` : ""}</svg>`
    : `<svg class="stamp" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="5 5" opacity=".55"/><g transform="translate(17 17) scale(.96)" opacity=".5">${IC[b]}</g></svg>`;
}
const TINT = { winter: ["", "#1F6E93", "#1D5FA0", "#A8420E", "#A32016"], easy: "#0A6B53", moderate: "#1D5FA0", challenging: "#A32016", multiday: "#5B3FD0" };
const tint = p => p.t === "camp" ? "#1F5E3A" : p.t === "winter" ? TINT.winter[p.thrill] : p.level === "winter" ? "#0B3D66" : TINT[p.level];
const MT = id => { const r = A.rng(A.hash(id)), y = () => 20 + r() * 34; let d = "M0 128", x = 0; while(x < 248){ d += ` L${x} ${60 + r() * 34}`; x += 28 + r() * 22; d += ` L${Math.min(248, x)} ${y()}`; x += 28 + r() * 22; } return `<svg class="mt" viewBox="0 0 248 128" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L248 70 L248 128Z" fill="rgba(255,255,255,.17)"/><path d="M0 128 L40 ${94 + r() * 8} L90 118 L150 ${86 + r() * 10} L210 116 L248 104 L248 128Z" fill="rgba(0,0,0,.26)"/></svg>`; };
const artP = (p, inner) => `<div class="art pa" style="background:linear-gradient(160deg,${tint(p)},#0E1A26)">${MT(p.id)}${inner || ""}</div>`;
const pillOf = p => p.t === "winter" ? `<span class="pl"><span class="dt" aria-hidden="true">${"●".repeat(p.thrill)}</span> ${window.SO_views.THR[p.thrill]}</span>` : p.t === "camp" ? `<span class="pl">${esc(p.type)}</span>` : `<span class="pl">${window.SO_views.LV[p.level][0]}${p.sac ? " · " + esc(p.sac) : ""}</span>`;
const durOf = t => { if(!t.h) return ""; if(t.level === "multiday") return t.h + " days"; const m = Math.round(t.h * 12) * 5, h = Math.floor(m / 60); return h ? h + " h" + (m % 60 ? " " + m % 60 : "") : m + " min"; };
const factOf = p => p.t === "winter" ? p.what : p.t === "camp" ? p.price : [p.km ? Math.round(p.km * 10) / 10 + " km" : "", durOf(p)].filter(Boolean).join(" · ");
const been = p => { const s = stampOf(p.id, true); return s ? `<span class="okt">✓ Stamped</span>` : ""; };
const placeCard = p => `<article class="card" data-place="${esc(p.id)}" tabindex="0" aria-label="${esc(p.name)}">${artP(p, `<div class="bl">${pillOf(p)}</div>${saveBtn(p)}`)}<div class="body"><h3 class="title">${esc(p.name)}</h3><p class="blurb">${esc(p.line || "")}</p><p class="cmeta"><b>${esc(factOf(p))}</b><span>${p.min ? p.min + " min" : ""}</span>${been(p)}</p></div></article>`;
const placeRow = p => `<article class="lrow" data-place="${esc(p.id)}" tabindex="0" aria-label="${esc(p.name)}"><div class="thumb">${artP(p)}</div><div class="lt"><h3 class="t">${esc(p.name)}</h3><p class="s clamp1">${esc(p.line || "")}</p><p class="s"><b>${esc(factOf(p) || "")}</b>${p.min ? " · " + p.min + " min" : ""} ${been(p)}</p></div>${saveBtn(p)}</article>`;
function saveBtn(p){ const on = D.saved.has(p.id); return `<button type="button" class="hrt ${on ? "on" : ""}" data-psave="${esc(p.id)}" aria-pressed="${on}" aria-label="${on ? "Saved: " : "Save "}${esc(p.name)}">${icon("heart")}</button>`; }
const bigCard = p => `<button type="button" class="bigc" data-place="${esc(p.id)}" style="background:linear-gradient(165deg,${tint(p)},#0E1A26 88%)">${MT(p.id)}<span class="pls">${pillOf(p)}<span class="pl">${p.min} min from Zurich</span></span><b>${esc(p.name)}</b><span>${esc(p.line || "")}</span></button>`;
function outdoorPick(){
  if(!P || P === "error") return null;
  const k = S.aud === "Kids", l = [...P.winter, ...P.treks].filter(p => inSeason(p) && (p.kids === "great" || (!k && S.aud === "Parents")) && p.min <= 150 && !stampOf(p.id, true) && !/closed/i.test(p.safety || "")).sort((a, b) => a.min - b.min).slice(0, 24);
  return l.length ? l[A.hash(A.ymd(A.TODAY) + S.aud) % l.length] : null;
}
const savedPlaces = () => { if(!P){ if(D.saved.size) loadPlaces(); return []; } return P === "error" ? [] : [...D.saved].map(i => byId[i]).filter(Boolean); };

/* ---------- Home: "did you make it?" and the season card in small ---------- */
const due = () => { const lo = A.ymd(A.addDays(A.TODAY, -14)), t = today(); return D.prompts.filter(p => !p.answered && p.ends_on < t && p.ends_on >= lo && !stampOf(p.event_id, true)).sort((a, b) => a.ends_on < b.ends_on ? -1 : 1)[0]; };
function homeTop(){
  if(!D.ready) return "";
  const p = due(), f = card(), n = Object.keys(f).length;
  return `${p ? `<div class="askmade"><h2>Did you make it to ${esc(p.snapshot.title)}?</h2><p>You marked it Going for ${dstr(p.ends_on)}.</p><div class="pair"><button type="button" class="btn red" data-pp="made" data-id="${esc(p.event_id)}">Yes, stamp it</button><button type="button" class="btn" data-pp="missed" data-id="${esc(p.event_id)}">Not this time</button></div></div>` : ""}
  <button type="button" class="mini" data-view="passport"><b>${n}/12</b><span>${cap(kindOf(cur()))} card<br>${daysLeft()} days left</span><span class="dots" aria-hidden="true">${CARD[kindOf(cur())].map(b => `<i class="${f[b] ? "on" : ""}"></i>`).join("")}</span></button>`;
}
const cap = s => s[0].toUpperCase() + s.slice(1);
/* Going is remembered with its name and date, so the question still works after the event is deleted */
async function noteGoing(e, on){
  if(!e || !hid()) return;
  if(on){ const row = { household_id: hid(), event_id: e.id, ends_on: A.ymd(A.spanDays(e) > 14 ? A.addDays(A.TODAY, 1) : A.evEnd(e)), answered: false, snapshot: { title: e.title, canton: G.cantonOf(e), boxes: eventBoxes(e), day: A.spanDays(e) === 0 ? A.ymd(A.evStart(e)) : null } }; D.prompts = D.prompts.filter(p => p.event_id !== e.id).concat(row); await db().from("outing_prompts").upsert(row, { onConflict: "household_id,event_id" }); }
  else if(D.prompts.some(p => p.event_id === e.id)){ D.prompts = D.prompts.filter(p => p.event_id !== e.id); await db().from("outing_prompts").delete().eq("household_id", hid()).eq("event_id", e.id); }
}
async function answered(id){ const p = D.prompts.find(x => x.event_id === id); if(!p) return; p.answered = true; await db().from("outing_prompts").update({ answered: true }).eq("household_id", hid()).eq("event_id", id); }

/* ---------- Passport tab ---------- */
const RANGE = '<svg class="rng" viewBox="0 0 360 84" preserveAspectRatio="none" aria-hidden="true"><path d="M0 84V48L46 22l26 18L122 4l52 40 30-16 44 28 40-24 72 34v18z" fill="rgba(255,255,255,.42)"/><path d="M122 4l52 40 30-16 14 9-34 20-28-14z" fill="rgba(11,61,102,.28)"/><path d="M0 84V66c60-20 120-6 180 0s120 4 180-12v30z" class="snow"/></svg>';
const SKY = { winter: "linear-gradient(180deg,#0B3D66,#2C6E9E)", spring: "linear-gradient(180deg,#0E6B57,#5C9A5E)", summer: "linear-gradient(180deg,#0A5C86,#2B8FA8)", autumn: "linear-gradient(180deg,#7A2E12,#B4691A)" };
const LVL = [["Bronze", 4], ["Silver", 8], ["Gold", 12]];
const medal = n => n >= 12 ? "Gold" : n >= 8 ? "Silver" : n >= 4 ? "Bronze" : "";
function stampRow(s, who){ const ph = D.photos[s.id]; return `<button type="button" class="srow" data-stamp="${esc(s.id)}">${ph && ph.url ? `<img src="${esc(ph.url)}" alt="" loading="lazy">` : stampSvg(who ? (s.boxes || []).find(k => IC[k]) || "own" : mainBox(s), 1, "")}<span><b>${esc(s.title)}</b><small>${esc([when(s), s.canton ? G.NAME[s.canton] : ""].filter(Boolean).join(" · "))}</small></span></button>`; }
function view(){
  if(!D.ready) return `<div class="skel"></div>`;
  loadPlaces();
  const k = kindOf(cur());
  return `<div class="pph"><h2 class="vt">Passport</h2><button type="button" class="btn red" data-pp="mark">Mark a place</button></div>
    <div class="seg2" role="group" aria-label="Passport">${[["now", "This " + SNAME[k]], ["all", "All time"], ["fr", "Friends"]].map(a => `<button type="button" data-ppseg="${a[0]}" aria-pressed="${D.seg === a[0]}">${a[1]}</button>`).join("")}</div>${W[D.seg]()}`;
}
const W = {
now(){
  const k = kindOf(cur()), f = card(), n = Object.keys(f).length, nx = LVL.find(l => n < l[1]), extra = now().filter(s => !Object.values(f).includes(s));
  return `<div class="ppcol"><div><div class="hero" style="background:${SKY[k]}"><div class="big">${n}<small> of 12</small></div><p>${nx ? `${nx[1] - n} more for ${nx[0].toLowerCase()}.${medal(n) ? ` You have ${medal(n).toLowerCase()}.` : ""}` : "Gold! The whole card is full."}</p><span class="left">${daysLeft()} days left</span>${RANGE}</div>
    <div class="scard"><div class="lad">${LVL.map((l, i) => `<div><i><b style="width:${Math.max(0, Math.min(4, n - i * 4)) / 4 * 100}%"></b></i>${l[0]} ${l[1]}</div>`).join("")}</div>
    <div class="sts">${CARD[k].map((b, i) => { const s = f[b]; return `<button type="button" data-box="${b}" class="${s ? "" : "no"} ${s && s.id === D.pop ? "pop" : ""}">${stampSvg(b, !!s, s ? when(s, 1) : "", [-8, 5, -3, 9, -6, 4][i % 6])}<span>${LAB[b]}</span></button>`; }).join("")}</div></div></div>
    <div>${extra.length ? `<section><div class="sh1"><h2>More this ${SNAME[k]}</h2><span>they count in your score</span></div>${extra.map(s => stampRow(s)).join("")}</section>` : ""}
    ${n < 12 ? ideas(f, k) : ""}</div></div>`;
},
all(){
  const l = mine(), uniq = []; l.forEach(s => { const key = s.ref ? keyOf(s.ref) : s.title.toLowerCase(); if(!uniq.some(u => u.key === key)) uniq.push({ key, s }); });
  const ks = new Set(l.map(s => s.canton).filter(Boolean)), refs = new Set(l.map(s => s.ref).filter(Boolean)), n = t => P && P !== "error" ? P[t].filter(p => [...refs].some(r => keyOf(r) === keyOf(p.id))).length : 0, ph = l.filter(s => D.photos[s.id]);
  const past = [...new Set(l.map(s => s.season))].filter(s => s !== cur() && l.some(x => x.season === s && !x.approx)).sort().reverse().map(s => [s, Object.keys(fill(l, s)).length]).filter(x => medal(x[1]));
  if(!l.length) return `<p class="empty">Nothing here yet. Tap “Mark a place” for somewhere you've been, however long ago.</p>`;
  return `<div class="nums"><div><b>${uniq.length}</b>${uniq.length === 1 ? "place" : "places"} in all</div><div><b>${n("treks")}<small>/${P && P.treks ? P.treks.length : 62}</small></b>treks</div><div><b>${n("camps")}<small>/${P && P.camps ? P.camps.length : 30}</small></b>nights outside</div></div>
    ${past.length ? `<section><div class="sh1"><h2>Medals</h2></div><div class="chipr">${past.map(([s, c]) => `<span class="chip">${medal(c)} · ${cap(kindOf(s))} ${s.split("-")[0]}</span>`).join("")}</div></section>` : ""}
    <div class="ppcol"><section><div class="sh1"><h2>${ks.size} of 26 cantons</h2><span>${26 - ks.size} to go</span></div><div class="kt" role="img" aria-label="Cantons you've been to: ${[...ks].map(k => G.NAME[k]).join(", ")}">${G.GRID.map(([c, r, k]) => `<span class="${ks.has(k) ? "on" : ""}" style="grid-column:${c + 1};grid-row:${r + 1}" title="${G.NAME[k]}">${k}</span>`).join("")}</div></section>
    ${ph.length ? `<section><div class="sh1"><h2>Our postcards</h2><span>${ph.length}</span></div><div class="alb">${ph.map(s => `<button type="button" data-stamp="${esc(s.id)}">${postcard(s, D.photos[s.id].url)}<small>${D.photos[s.id].shared ? "Shared with friends" : "Only us"}</small></button>`).join("")}</div></section>` : ""}</div>
    <section><div class="sh1"><h2>Everywhere we've been</h2></div><div class="srows">${uniq.map(u => stampRow(u.s)).join("")}</div></section>`;
},
fr(){
  const open = D.friends.filter(f => f.on && f.back), us = { id: "us", name: (S.household.name || "Us"), n: now().length }, l = [us, ...open.map(f => ({ id: f.id, name: f.name, n: f.stamps.filter(s => s.season === cur()).length }))].sort((a, b) => b.n - a.n || (a.id === "us" ? -1 : 1));
  const mx = Math.max(12, l[0].n), i = l.indexOf(us), a = l[i - 1], tot = l.reduce((t, f) => t + f.n, 0), wait = D.friends.filter(f => f.on && !f.back);
  if(!D.friends.length) return `<div class="lonely"><h2>Better with friends</h2><p>Invite a family you go out with. Once you both switch it on, you see each other's season and any photos you choose to share.</p><button type="button" class="btn red" data-invite-open>Invite friends</button></div>`;
  return `<section><h2 class="ld">${!open.length ? "Only you see this" : !a ? (l[1] && l[1].n === us.n ? "It's a tie this " : "You're in front this ") + SNAME[kindOf(cur())] : `${a.n - us.n} behind ${esc(a.name.replace(/^The /, "the "))}`}</h2>
    <div class="bd">${l.map(f => `<button type="button" class="f ${f.id === "us" ? "us" : ""}" ${f.id === "us" ? 'data-ppseg="now"' : `data-friend="${esc(f.id)}"`}><span>${esc(f.name)}${f.id === "us" ? " (you)" : ""}</span><span>${f.n} ${f.n === 1 ? "stamp" : "stamps"}</span><i><b style="width:${f.n / mx * 100}%"></b></i></button>`).join("")}</div>
    ${open.length ? `<p class="mut">Together you've done ${tot} outings since ${dstr(bounds(cur())[0])}. Friends see a new stamp the next morning.</p>` : `<p class="mut">Switch on a friend to compare. They see your stamps, and you see theirs.</p>`}
    ${wait.length ? `<p class="mut">Waiting for ${wait.map(f => esc(f.name)).join(" and ")} to switch you on too.</p>` : ""}
    <div class="pair"><button type="button" class="btn" data-pp="share">Who can see our stamps</button><button type="button" class="btn" data-invite-open>Invite friends</button></div></section>`;
}
};
function ideas(f, k){
  if(!P || P === "error") return "";
  const open = CARD[k].filter(b => !f[b]), used = new Set(), l = [];
  open.forEach(b => { const p = [...P.winter, ...P.treks, ...P.camps].filter(p => p.boxes[0] === b && inSeason(p) && !stampOf(p.id, true) && !used.has(keyOf(p.id)) && p.kids !== "adults").sort((x, y) => x.min - y.min)[0]; if(p){ used.add(keyOf(p.id)); l.push(p); } });
  return l.length ? `<section><div class="sh1"><h2>Would fill a new box</h2><span>nearest first</span></div><div class="rows">${l.sort((a, b) => a.min - b.min).slice(0, 4).map(placeRow).join("")}</div></section>` : "";
}
const postcard = (s, url) => `<span class="pc"><span class="im">${url ? `<img src="${esc(url)}" alt="Our photo at ${esc(s.title)}" loading="lazy">` : ""}</span><span class="cap">${esc(s.title)}<small>${esc(when(s))}</small></span>${stampSvg(s.household_id === hid() ? mainBox(s) : (s.boxes || []).find(b => IC[b]) || "own", 1, when(s, 1), -9)}</span>`;

/* ---------- sheets ---------- */
function sheet(label, html, top){
  $("#sheetHost").innerHTML = `<div class="scrim" data-close="1"><div class="sheet small pps" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1"><button type="button" class="ppx" data-close="1" aria-label="Close">${icon("x")}</button>${top || ""}<div class="inner">${html}</div></div></div>`;
  document.body.style.overflow = "hidden"; const s = $("#sheetHost .sheet"); s.focus({ preventScroll: true }); return s;
}
const friendsAt = ref => D.friends.filter(f => f.on && f.back && f.stamps.some(s => s.ref && keyOf(s.ref) === keyOf(ref)));
function beenHTML(ref){
  const fr = friendsAt(ref), n = D.counts[keyOf(ref)], ph = fr.flatMap(f => f.stamps.filter(s => s.ref && keyOf(s.ref) === keyOf(ref) && D.photos[s.id]).map(s => [f, s]));
  if(!fr.length && !n) return "";
  return `<div class="been">${fr.length ? `<b>${fr.map(f => esc(f.name)).join(", ").replace(/, ([^,]*)$/, " and $1")} ${fr.length > 1 || /s$/.test(fr[0].name) ? "have" : "has"} been</b>` : ""}${ph.length ? `<div class="strip">${ph.map(([f, s]) => `<button type="button" data-stamp="${esc(s.id)}"><img src="${esc(D.photos[s.id].url || "")}" alt="Photo from ${esc(f.name)}" loading="lazy">${esc(f.name)}</button>`).join("")}</div>` : ""}${n ? `<span class="mut">${n} families have been this ${SNAME[kindOf(cur())]}</span>` : ""}</div>`;
}
async function count(ref){ const k = keyOf(ref); if(k in D.counts) return; D.counts[k] = 0; try{ const { data } = await db().rpc("been_counts", { p_refs: [k] }); D.counts[k] = ((data || [])[0] || {}).families || 0; }catch(e){} if(D.counts[k]) document.querySelectorAll(`[data-been="${CSS.escape(ref)}"]`).forEach(x => x.innerHTML = beenHTML(ref)); }
const doneBtn = s => `<p class="okl">✓ Stamped ${esc(when(s))}</p><div class="pair"><button type="button" class="btn" data-pp="photo" data-id="${esc(s.id)}">${D.photos[s.id] ? "Change the photo" : "Add a photo"}</button><button type="button" class="btn" data-stamp="${esc(s.id)}">See the stamp</button></div>`;
function eventBlock(e){
  if(!D.ready) return "";
  const s = stampOf(e.id, true), began = A.dayOnly(A.evStart(e)) <= A.dayOnly(new Date()); count(e.id);
  return `<section class="beenbox"><div data-been="${esc(e.id)}">${beenHTML(e.id)}</div>${s ? doneBtn(s) : began ? `<button type="button" class="btn red wide" data-pp="were" data-id="${esc(e.id)}">We were here</button>` : ""}</section>`;
}
function openPlace(id){
  const p = byId[id]; if(!p) return; const V = window.SO_views, d = p.d || {}, s = stampOf(id, true), old = !s && stampOf(id);
  const row = (k, v) => v || v === 0 ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : "", box = (t, b) => b.replace(/<dl class="fx"><\/dl>/, "").trim() ? `<details class="dt2" ${t === "The route" ? "open" : ""}><summary>${t}</summary>${b}</details>` : "";
  const KD = { great: "Great for kids", ok: "OK for older kids", adults: "Adults only" }, BK = { required: "Book ahead", recommended: "Booking recommended", "walk-in": "Just turn up" }, LEG = { "book-required": "Book ahead", allowed: "Allowed", tolerated: "Tolerated, check the map", free: "Free, no booking", official: "Official shelter, open to all" };
  const lk = (u, l) => A.safeHref(u) ? `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${l}</a>` : "";
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((p.where || d.start_station || p.name) + ", Switzerland")}`;
  let body = "";
  if(p.t === "winter") body = `<dl class="fx">${row("Where", p.where)}${row("Who", (KD[p.kids] || "") + (p.age ? " · from age " + p.age : ""))}${row("Price", p.price)}${row("Rental", p.rental)}${row("Season", p.season)}${row("Hours", p.hours)}${row("Booking", BK[p.booking] || p.booking)}${row("From Zurich", "about " + p.min + " min")}${row("Safety", p.safety)}</dl><div class="lks">${lk(p.url, "Website")}${lk(p.status, "Snow &amp; status")}${lk(map, "Directions")}</div>`;
  else if(p.t === "camp") body = `<dl class="fx">${row("Price", p.price)}${row("Season", p.season)}${row("Rules", LEG[p.legal] || p.legal)}${row("From Zurich", "about " + p.min + " min")}</dl><div class="lks">${lk(p.url, "Website &amp; booking")}</div>`;
  else {
    const km = d.distance_km ? Math.round(d.distance_km * 10) / 10 + " km" : p.km ? p.km + " km" : "", st = [km, durOf(p), d.ascent_m != null ? "↑" + d.ascent_m + " m" : "", d.descent_m != null ? "↓" + d.descent_m + " m" : "", d.high_point_m ? "top " + d.high_point_m + " m" : ""].filter(Boolean);
    body = `<p class="stt">${st.map(x => `<span>${esc(x)}</span>`).join("")}</p>` + box("The route", `<dl class="fx">${row("Start", d.start_station)}${row("End", d.loop ? "Same place (loop)" : d.end_station)}${row("Season", p.season)}</dl>${(d.route_steps || []).length ? `<ol>${d.route_steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}`)
      + box("With kids", `<dl class="fx">${row("Kids", (KD[p.kids] || "") + (d.min_age ? " · from age " + d.min_age : ""))}${row("Note", d.kids_note)}${row("Buggy", d.buggy)}${row("Toilets", d.toilets)}${row("Playground", d.playgrounds)}${row("Shortcut", d.bail_out)}</dl>`)
      + box("Food and water", `<dl class="fx">${(d.food || []).map(f => row(esc(f.name), [f.at, f.season].filter(Boolean).join(" · "))).join("")}${row("Water", d.water)}</dl>`)
      + box("Getting there", `<dl class="fx">${row("Train", d.sbb_connection)}${row("Lifts", d.lift_cost_text)}${row("Last lift", d.last_lift_down)}${row("From Zurich", "about " + p.min + " min")}</dl>`)
      + box("Safety", `<dl class="fx">${row("Grade", p.sac ? p.sac + (d.sac_verified ? "" : " (our estimate)") : "")}${row("Terrain", d.exposure)}${row("Avalanche", d.avalanche_note)}${row("Note", d.safety)}</dl>`)
      + `<div class="lks">${lk(d.official_url || p.url, "Route page")}${lk(d.swisstopo_url, "Map")}${lk(d.gpx_url, "GPX")}${lk(d.weather_url, "Weather")}${p.level === "winter" ? lk("https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/", "Avalanche bulletin") : ""}</div>`;
  }
  const fills = p.boxes.find(b => CARD[kindOf(cur())].includes(b) && !card()[b]);
  sheet(p.name, `<h2>${esc(p.name)}</h2><p class="mut">${esc(d.description || p.desc || p.line || "")}</p><div data-been="${esc(id)}">${beenHTML(id)}</div>
    ${s ? doneBtn(s) : `<button type="button" class="btn red wide" data-pp="were" data-id="${esc(id)}">We were here</button>${old ? `<p class="mut">You were here before (${esc(when(old))}). Going again counts for this ${SNAME[kindOf(cur())]}.</p>` : fills ? `<p class="mut">Fills “${LAB[fills]}” on your card.</p>` : ""}`}
    <button type="button" class="btn wide" data-psave="${esc(id)}" aria-pressed="${D.saved.has(id)}">${icon("heart")} ${D.saved.has(id) ? "Saved to Our plans" : "Save to Our plans"}</button>${body}`, artP(p, `<div class="bl">${pillOf(p)}</div>`));
  count(id); A.track("view", null, { place: id });
}

/* ---------- marking a place ---------- */
let IT = null; // what is being stamped: {source, ref, title, canton, boxes, day}
const itemOfPlace = p => ({ source: "place", ref: keyOf(p.id), title: (byId[keyOf(p.id)] || p).name, canton: p.k, boxes: (byId[keyOf(p.id)] || p).boxes });
const itemOfEvent = e => ({ source: "event", ref: e.id, title: e.title, canton: G.cantonOf(e), boxes: eventBoxes(e), day: A.spanDays(e) === 0 ? A.ymd(A.evStart(e)) : null, from: A.ymd(A.evStart(e)) });
const itemOf = id => byId[id] ? itemOfPlace(byId[id]) : (e => e ? itemOfEvent(e) : null)(S.events.find(x => x.id === id));
function openMark(){
  loadPlaces();
  const s = sheet("Where have you been?", `<h2>Where have you been?</h2><input class="inp" id="ppFind" type="search" placeholder="Search, or type your own place" aria-label="Search places" autocomplete="off"><div id="ppHits" class="rows"></div>`), i = $("#ppFind", s), h = $("#ppHits", s);
  const go = () => {
    const q = i.value.trim(), w = q.toLowerCase().split(/\s+/).filter(Boolean), hit = t => w.every(x => t.toLowerCase().includes(x)), all = P && P !== "error" ? [...P.winter, ...P.treks, ...P.camps] : [];
    const own = [...new Map(mine().filter(x => x.source === "own").map(x => [x.title.toLowerCase(), x])).values()].filter(x => q && hit(x.title)).slice(0, 3);
    const pl = all.filter(p => !p.same && (q ? hit(p.name + " " + (p.where || "")) : inSeason(p) && p.kids === "great" && !stampOf(p.id, true))).sort((a, b) => a.min - b.min).slice(0, q ? 7 : 4);
    const ev = q ? S.events.filter(e => A.dayOnly(A.evStart(e)) <= A.dayOnly(new Date()) && hit(e.title + " " + (e.city || ""))).slice(0, 5) : [];
    const r = (attr, svg, t, sub) => `<button type="button" class="srow" ${attr}>${svg}<span><b>${esc(t)}</b><small>${esc(sub)}</small></span></button>`;
    h.innerHTML = (q ? "" : `<p class="mut">Close to Zurich</p>`) + own.map(x => r(`data-again="${esc(x.id)}"`, stampSvg("own", 1, ""), x.title, "Your own place")).join("") + pl.map(p => r(`data-pp="were" data-id="${esc(p.id)}"`, stampSvg(p.boxes[0] || "own", 1, ""), p.name, [G.NAME[p.k], p.min + " min"].join(" · "))).join("") + ev.map(e => r(`data-pp="were" data-id="${esc(e.id)}"`, stampSvg(eventBoxes(e)[0] || "own", 1, ""), e.title, [A.whenText(e), e.city].filter(Boolean).join(" · "))).join("") + (q.length > 1 ? `<button type="button" class="btn wide" data-pp="own">Add “${esc(q)}” as our own place</button>` : "");
  };
  i.oninput = go; go(); if(window.matchMedia("(hover:hover)").matches) i.focus({ preventScroll: true });
}
const cantonSel = v => `<label class="fl">Canton<select class="inp" id="ppK"><option value="">Not sure</option>${Object.entries(G.NAME).sort((a, b) => a[1] < b[1] ? -1 : 1).map(([k, n]) => `<option value="${k}" ${k === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
function openOwn(name){
  const k = kindOf(cur());
  sheet(name, `<h2>${esc(name)}</h2><p class="mut">What kind of outing was it? It can fill a box on your card.</p><div class="opts" id="ppKind">${CARD[k].filter(b => b !== "canton").map(b => `<button type="button" class="chip" data-kind="${b}" aria-pressed="false">${LAB[b]}</button>`).join("")}<button type="button" class="chip" data-kind="" aria-pressed="true">Something else</button></div>${cantonSel("")}<button type="button" class="btn red wide" id="ppOwnGo">Next</button>`);
  let kind = ""; $("#ppKind").onclick = e => { const b = e.target.closest("[data-kind]"); if(!b) return; kind = b.dataset.kind; $("#ppKind").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); };
  $("#ppOwnGo").onclick = () => { IT = { source: "own", ref: null, title: name.slice(0, 120), canton: $("#ppK").value, boxes: kind ? [kind] : [], asked: true }; openWhen(); };
}
function openWhen(){
  const t = today(), y = A.ymd(A.addDays(new Date(), -1)), lo = bounds(cur())[0], d = IT.day && IT.day <= t ? IT.day : null, ok = x => !IT.from || x >= IT.from;
  const b = (v, l) => `<button type="button" class="btn" data-day2="${v}">${l}</button>`;
  sheet("When were you there?", `<h2>When were you there?</h2><p class="mut">${esc(IT.title)}</p>${!IT.canton && !IT.asked ? cantonSel("") : ""}
    <div class="opts2">${d ? b(d, dstr(d)) : b(t, "Today") + (ok(y) ? b(y, "Yesterday") : "")}</div>
    ${d ? "" : `<label class="fl">Another day<span class="pair2"><input class="inp" type="date" id="ppDay" max="${t}" ${IT.from ? `min="${IT.from}"` : ""}><button type="button" class="btn" id="ppDayGo">Stamp it</button></span></label>${IT.source === "event" ? "" : `<button type="button" class="lnk" data-day2="old">A while ago, I don't remember when</button>`}<p class="mut">Trips before ${dstr(lo)} go to All time and don't count for this ${SNAME[kindOf(cur())]}.</p>`}`);
  const go = v => { const k = $("#ppK"); if(k && k.value) IT.canton = k.value; save(v); };
  document.querySelectorAll("[data-day2]").forEach(x => x.onclick = () => go(x.dataset.day2));
  if($("#ppDayGo")) $("#ppDayGo").onclick = () => { const v = $("#ppDay").value; if(!v) return A.toast("Pick a day first."); if(v > t) return A.toast("That day hasn't happened yet."); if(IT.from && v < IT.from) return A.toast("It hadn't started yet on that day."); go(v); };
}
let busy = false;
async function save(day){
  if(busy) return; const it = IT, old = day === "old", on = old ? A.ymd(A.addDays(A.parseD(bounds(cur())[0]), -1)) : day, season = old ? "earlier" : seasonOf(on);
  const dup = mine().find(s => s.season === season && (it.ref ? s.ref && keyOf(s.ref) === keyOf(it.ref) : !s.ref && s.title.toLowerCase() === it.title.toLowerCase()));
  if(dup){ A.closeSheet(); A.toast(season === cur() ? `Already stamped this ${SNAME[kindOf(cur())]}.` : "You've already marked that visit."); return; }
  busy = true; const was = nCard(), hadK = !!card().canton;
  const { data, error } = await db().from("stamps").insert({ household_id: hid(), created_by: S.uid, source: it.source, ref: it.ref, title: it.title, canton: it.canton || null, boxes: it.boxes.slice(0, 6), been_on: on, approx: old }).select("*").single();
  busy = false; if(error || !data) return A.toast("Couldn't save that stamp. Please try again.");
  D.stamps = [data, ...D.stamps].sort((a, b) => a.been_on < b.been_on ? 1 : -1); D.pop = data.id;
  if(it.source === "event") answered(it.ref);
  window.SO_native.haptic("success"); A.track("stamp", it.source === "event" ? it.ref : null, { source: it.source });
  const f = card(), n = Object.keys(f).length, box = Object.keys(f).find(k => k !== "canton" && f[k] === data), nk = !hadK && f.canton === data, m = medal(n) !== medal(was) && n > was ? medal(n) : "";
  const say = data.season !== cur() ? "Added to your all-time list." : n > was ? `${m ? m + "! " : ""}${box ? LAB[box] + " is done. " : ""}${nk ? "A new canton! " : ""}Your card is at ${n} of 12.` : `It counts in your score. You're at ${now().length} stamps this ${SNAME[kindOf(cur())]}.`;
  A.render();
  sheet("Stamped", `<div class="hit pop">${stampSvg(mainBox(data), 1, when(data, 1), -8)}</div><h2 class="c">${esc(data.title)}</h2><p class="c">${esc(say)}</p><button type="button" class="btn red wide" data-pp="photo" data-id="${esc(data.id)}">Add a photo</button><button type="button" class="btn wide" data-pp="done">Done</button>`);
}
const findStamp = id => mine().find(s => s.id === id) || D.friends.flatMap(f => f.stamps).find(s => s.id === id);
function openStamp(id){
  const s = findStamp(id); if(!s) return; const own = s.household_id === hid(), ph = D.photos[id], f = own ? null : D.friends.find(x => x.id === s.household_id);
  sheet(s.title, `${ph ? `<div class="pcw">${postcard(s, ph.url)}</div>` : `<div class="hit">${stampSvg(own ? mainBox(s) : (s.boxes || []).find(b => IC[b]) || "own", 1, when(s, 1), -8)}</div>`}<h2>${esc(s.title)}</h2><p class="mut">${esc([f ? f.name : "", when(s), s.canton ? G.NAME[s.canton] : ""].filter(Boolean).join(" · "))}</p>
    ${own ? `${ph ? `<div class="fl">Who can see this photo?<div class="opts">${visBtns(ph.shared)}</div></div>` : ""}<button type="button" class="btn ${ph ? "" : "red"} wide" data-pp="photo" data-id="${esc(id)}">${ph ? "Change the photo" : "Add a photo"}</button>${ph ? `<button type="button" class="lnk" data-pp="delphoto" data-id="${esc(id)}">Delete the photo</button>` : ""}<button type="button" class="lnk bad" data-pp="unstamp" data-id="${esc(id)}">Remove this stamp</button>`
      : `${byId[s.ref] ? `<button type="button" class="btn wide" data-place="${esc(s.ref)}">See the place</button>` : ""}${ph ? `<button type="button" class="lnk bad" data-pp="report" data-id="${esc(id)}">Report this photo</button>` : ""}`}`);
  if(own && ph) $("#sheetHost .opts").onclick = async e => { const b = e.target.closest("[data-vis]"); if(!b) return; const v = b.dataset.vis === "1"; const { error } = await db().from("stamp_photos").update({ shared: v }).eq("id", ph.id); if(error) return A.toast("Couldn't change that. Please try again."); ph.shared = v; b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); A.render(); A.toast(v ? "Friends you switched on can see it from the next morning." : "Only you can see it now."); };
}
const visBtns = sh => `<button type="button" class="chip" data-vis="0" aria-pressed="${!sh}">Only us</button><button type="button" class="chip" data-vis="1" aria-pressed="${!!sh}">Friends we share with</button>`;

/* ---------- photo polish, on the phone ----------
   Light, contrast, colour cast and a little saturation. Faces and bodies are never altered.
   Drawing the picture again leaves out everything hidden in the file: place, time, camera. */
function polish(src, dst, amount = 1){
  const w = dst.width = src.width, h = dst.height = src.height, g = dst.getContext("2d", { willReadFrequently: true }); g.drawImage(src, 0, 0); if(!amount) return;
  const im = g.getImageData(0, 0, w, h), d = im.data, H = [0, 1, 2, 3].map(() => new Uint32Array(256)); let n = 0;
  for(let i = 0; i < d.length; i += 16){ H[0][d[i]]++; H[1][d[i + 1]]++; H[2][d[i + 2]]++; H[3][Math.round(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11)]++; n++; }
  const pc = (a, q) => { let c = 0; for(let i = 0; i < 256; i++){ c += a[i]; if(c >= n * q) return i; } return 255; };
  const lo = H.map(a => pc(a, .004)), hi = H.map(a => pc(a, .994)), mid = pc(H[3], .5);
  const L = [0, 1, 2].map(k => { const a = lo[k] * .3 + lo[3] * .55, b = Math.max(a + 60, 175, hi[k] * .4 + hi[3] * .6), m = Math.min(.95, Math.max(.05, (mid - lo[3]) / Math.max(40, hi[3] - lo[3]))), gm = Math.min(1.18, Math.max(.76, Math.log(.52) / Math.log(m))); return Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 * Math.pow(Math.min(1, Math.max(0, (v - a) / (b - a))), gm)); });
  for(let i = 0; i < d.length; i += 4){ const r = L[0][d[i]], G2 = L[1][d[i + 1]], b = L[2][d[i + 2]], l = r * .3 + G2 * .59 + b * .11, mx = Math.max(r, G2, b), mn = Math.min(r, G2, b), v = 1 + .24 * (1 - (mx - mn) / 255); d[i] = l + (r - l) * v + 1; d[i + 1] = l + (G2 - l) * v; d[i + 2] = l + (b - l) * v - 1; }
  g.putImageData(im, 0, 0);
}
async function readPhoto(file, max = 1400){
  let b; try{ b = await createImageBitmap(file, { imageOrientation: "from-image" }); }catch(e){ b = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); }); }
  const W0 = b.width || b.naturalWidth, H0 = b.height || b.naturalHeight, k = Math.min(1, max / Math.max(W0, H0)), c = document.createElement("canvas"); c.width = Math.round(W0 * k); c.height = Math.round(H0 * k); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); return c;
}
function openPhoto(id){
  const s = mine().find(x => x.id === id); if(!s) return; const ph = D.photos[id];
  const sh = sheet("Add a photo", `<h2>Add a photo</h2><p class="mut">${esc(s.title)}</p><label class="drop" id="ppDrop">${icon("img")}<b>Choose a photo</b><small>We brighten it and fix the colours here on your device. The original stays with you.</small><input type="file" id="ppFile" accept="image/*"></label><p class="mut" id="ppMsg">The place and time hidden inside the photo file are left out.</p>`);
  $("#ppFile", sh).onchange = async e => {
    const f = e.target.files[0]; if(!f) return; $("#ppMsg", sh).textContent = "One moment…";
    let src; try{ src = await readPhoto(f); }catch(x){ $("#ppMsg", sh).textContent = "This browser can't read that file. Try a JPEG photo."; return; }
    comparePhoto(s, src, ph ? ph.shared : false);
  };
}
function comparePhoto(s, src, shared){
  const sh = sheet("Your photo, polished", `<h2>Your photo, polished</h2><div class="pc big"><span class="im"><canvas id="ppB"></canvas><canvas id="ppA"></canvas><span class="ln" id="ppL"></span><em style="left:8px">Before</em><em style="right:8px">After</em></span><span class="cap">${esc(s.title)}<small>${esc(when(s))}</small></span>${stampSvg(mainBox(s), 1, when(s, 1), -9)}</div>
    <input type="range" id="ppR" min="0" max="100" value="50" aria-label="Compare before and after">
    <label class="tick"><input type="checkbox" id="ppPol" checked> Polish it</label>
    <div class="fl">Who can see it?<div class="opts" id="ppVis">${visBtns(shared)}</div></div>
    <p class="mut">Sharing a photo that shows other people's children? Ask their parents first.</p>
    <button type="button" class="btn red wide" id="ppSave">Save postcard</button><button type="button" class="lnk" data-pp="photo" data-id="${esc(s.id)}">Choose another photo</button>`);
  const B = $("#ppB", sh), F = $("#ppA", sh), R = $("#ppR", sh), im = $(".im", sh); B.width = src.width; B.height = src.height; B.getContext("2d").drawImage(src, 0, 0); polish(src, F);
  im.style.aspectRatio = Math.max(.8, Math.min(1.6, src.width / src.height));
  const set = () => { const v = +R.value; F.style.clipPath = `inset(0 0 0 ${v}%)`; $("#ppL", sh).style.left = v + "%"; }; R.oninput = set; set();
  $("#ppPol", sh).onchange = e => { polish(src, F, e.target.checked ? 1 : 0); };
  let vis = !!shared; $("#ppVis", sh).onclick = e => { const b = e.target.closest("[data-vis]"); if(!b) return; vis = b.dataset.vis === "1"; $("#ppVis", sh).querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); };
  $("#ppSave", sh).onclick = async ev => {
    const btn = ev.target; btn.disabled = true; btn.textContent = "Saving…"; const fail = () => { btn.disabled = false; btn.textContent = "Save postcard"; A.toast("Couldn't save the photo. Please try again."); };
    const blob = await new Promise(r => F.toBlob(r, "image/jpeg", .84)); if(!blob) return fail();
    const path = `${hid()}/${(crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2))}.jpg`, old = D.photos[s.id];
    const up = await db().storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", upsert: false }); if(up.error) return fail();
    const { data, error } = await db().from("stamp_photos").upsert({ stamp_id: s.id, household_id: hid(), path, shared: vis }, { onConflict: "stamp_id" }).select("*").single();
    if(error || !data){ await db().storage.from(BUCKET).remove([path]); return fail(); }
    if(old && old.path !== path) db().storage.from(BUCKET).remove([old.path]);
    D.photos[s.id] = Object.assign(data, { url: URL.createObjectURL(blob) }); A.track("photo", null, { shared: vis });
    A.closeSheet(); D.seg = "all"; A.setView("passport"); A.render(); const a = $(".alb"); a && a.scrollIntoView({ block: "center" }); A.toast(vis ? "Saved. Friends you switched on see it from the next morning." : "Saved. Only you can see it.");
  };
}
async function delPhoto(id){ const p = D.photos[id]; if(!p) return true; const { error } = await db().from("stamp_photos").delete().eq("id", p.id); if(error) return false; await db().storage.from(BUCKET).remove([p.path]); delete D.photos[id]; return true; }
/* before an account is deleted: take the household's photo files along if nobody else is left in it */
async function wipePhotos(){ if(Object.keys(S.members).length > 1) return; const l = Object.values(D.photos).filter(p => p.household_id === hid()).map(p => p.path); if(l.length) try{ await db().storage.from(BUCKET).remove(l); }catch(e){} }

/* ---------- friends ---------- */
function openShare(){
  sheet("Who can see our stamps", `<h2>Who can see our stamps</h2><p class="mut">It goes both ways: a friend sees your stamps, and you see theirs, once you've both switched it on. Everyone starts switched off.</p><div>${D.friends.map(f => `<label class="tog"><span>${esc(f.name)}<small>${f.on && f.back ? "You see each other's season" : f.on ? "Waiting for them to switch you on" : f.back ? "They switched you on" : "Off"}</small></span><input type="checkbox" data-sst="${esc(f.id)}" ${f.on ? "checked" : ""}></label>`).join("")}</div><p class="mut">Photos stay with you unless you share them one by one. Everyone else in the app sees only how many families have been to a place, and only from 10 families up.</p>${D.blocked.length ? `<button type="button" class="lnk" data-pp="unblock">Unblock everyone (${D.blocked.length})</button>` : ""}`);
}
function openFriend(id){
  const f = D.friends.find(x => x.id === id); if(!f) return; const l = f.stamps.filter(s => s.season === cur()), ph = f.stamps.filter(s => D.photos[s.id]);
  sheet(f.name, `<h2>${esc(f.name)}</h2><p class="mut">${l.length} ${l.length === 1 ? "stamp" : "stamps"} this ${SNAME[kindOf(cur())]}</p>${ph.length ? `<div class="strip">${ph.map(s => `<button type="button" data-stamp="${esc(s.id)}"><img src="${esc(D.photos[s.id].url || "")}" alt="${esc(s.title)}" loading="lazy">${esc(s.title)}</button>`).join("")}</div>` : ""}<div>${l.map(s => stampRow(s, 1)).join("")}</div><button type="button" class="lnk" data-pp="share">Who can see our stamps</button><button type="button" class="lnk bad" data-pp="block" data-id="${esc(id)}">Block this family</button>`);
}
function openBox(b){
  const f = card()[b]; if(f) return openStamp(f.id); const k = kindOf(cur()), ks = new Set(mine().map(s => s.canton));
  const all = P && P !== "error" ? [...P.winter, ...P.treks, ...P.camps] : [], pl = all.filter(p => !p.same && inSeason(p) && !stampOf(p.id, true) && (b === "canton" ? !ks.has(p.k) : p.boxes.includes(b))).sort((x, y) => x.min - y.min).slice(0, 5);
  const lim = A.addDays(A.TODAY, 30), ev = A.filtered().filter(e => A.dayOnly(A.evStart(e)) <= lim && (b === "canton" ? (c => c && !ks.has(c))(G.cantonOf(e)) : eventBoxes(e)[0] === b || (b === "free" && e.free))).slice(0, 4);
  sheet(LAB[b], `<h2>${LAB[b]}</h2><p class="mut">${b === "canton" ? "Any outing in a canton you haven't been to." : "Any of these fills the box, and so does a place of your own."}</p>${pl.length ? `<div class="rows">${pl.map(placeRow).join("")}</div>` : ""}${ev.length ? `<h3 class="dayh">Coming up</h3><div class="rows">${ev.map(A.rowHTML).join("")}</div>` : ""}${pl.length || ev.length ? "" : `<p class="mut">Nothing listed right now.</p>`}<button type="button" class="btn wide" data-pp="mark">Mark a place</button>`);
}

/* ---------- taps ---------- */
async function toggleSave(id, btn){
  const on = !D.saved.has(id); on ? D.saved.add(id) : D.saved.delete(id); window.SO_native.haptic("light");
  const y = $("#main .rail") ? [...document.querySelectorAll("#main .rail")].map(r => r.scrollLeft) : []; A.render(); document.querySelectorAll("#main .rail").forEach((r, i) => r.scrollLeft = y[i] || 0);
  if(btn && btn.closest("#sheetHost")){ btn.setAttribute("aria-pressed", on); if(btn.classList.contains("wide")) btn.innerHTML = icon("heart") + (on ? " Saved to Our plans" : " Save to Our plans"); else btn.classList.toggle("on", on); }
  const { error } = on ? await db().from("saved_places").upsert({ household_id: hid(), place_id: id, by_user: S.uid }, { onConflict: "household_id,place_id" }) : await db().from("saved_places").delete().eq("household_id", hid()).eq("place_id", id);
  if(error) A.toast("Couldn't save that. Please try again.");
}
const ACT = {
  mark: openMark, share: openShare, done(){ A.closeSheet(); D.seg = "now"; A.setView("passport"); A.render(); window.scrollTo(0, 0); },
  were(id){ IT = itemOf(id); if(IT) openWhen(); }, own(){ openOwn($("#ppFind").value.trim()); }, photo: openPhoto,
  made(id){ const p = D.prompts.find(x => x.event_id === id); if(!p) return; IT = Object.assign({ source: "event", ref: id, day: null, from: null }, p.snapshot); if(!IT.day) IT.day = p.ends_on; save(IT.day); },
  async missed(id){ await answered(id); A.render(); },
  async unstamp(id, b){ if(sure(b, "Tap again to remove it")) return; if(!(await delPhoto(id))) return A.toast("Couldn't remove it. Please try again."); const { error } = await db().from("stamps").delete().eq("id", id); if(error) return A.toast("Couldn't remove it. Please try again."); D.stamps = D.stamps.filter(s => s.id !== id); A.closeSheet(); A.render(); A.toast("Stamp removed"); },
  async delphoto(id, b){ if(sure(b, "Tap again to delete it")) return; if(!(await delPhoto(id))) return A.toast("Couldn't delete it. Please try again."); A.closeSheet(); A.render(); A.toast("Photo deleted"); },
  async report(id, b){ if(sure(b, "Tap again to report it")) return; const p = D.photos[id]; const { error } = await db().rpc("report_photo", { p_photo: p.id, p_reason: "" }); if(error) return A.toast("Couldn't send that. Please try again."); delete D.photos[id]; A.closeSheet(); A.render(); A.toast("Thank you. The photo is hidden while we look at it."); },
  async block(id, b){ if(sure(b, "Tap again to block them")) return; const { error } = await db().from("household_blocks").upsert({ household_id: hid(), blocked_household_id: id }, { onConflict: "household_id,blocked_household_id" }); if(error) return A.toast("Couldn't do that. Please try again."); await db().from("friendships").update({ share_stamps: false }).eq("household_id", hid()).eq("friend_household_id", id); A.closeSheet(); await reload(); A.toast("Blocked. You no longer see each other's stamps or photos."); },
  async unblock(){ await db().from("household_blocks").delete().eq("household_id", hid()); await reload(); openShare(); }
};
function sure(b, t){ if(b.dataset.sure) return false; b.dataset.sure = "1"; b.textContent = t; return true; }
document.addEventListener("click", ev => {
  const t = ev.target; if(t.closest("[data-act]")) return; const h = t.closest("[data-psave]"); if(h){ ev.stopPropagation(); toggleSave(h.dataset.psave, h); return; }
  const a = t.closest("[data-pp]"); if(a){ ev.stopPropagation(); ACT[a.dataset.pp](a.dataset.id, a); return; }
  const g = t.closest("[data-ppseg]"); if(g){ D.pop = null; D.seg = g.dataset.ppseg; A.render(); return; }
  const s = t.closest("[data-stamp]"); if(s){ openStamp(s.dataset.stamp); return; }
  const f = t.closest("[data-friend]"); if(f){ openFriend(f.dataset.friend); return; }
  const b = t.closest("[data-box]"); if(b){ openBox(b.dataset.box); return; }
  const o = t.closest("[data-again]"); if(o){ const x = findStamp(o.dataset.again); IT = { source: "own", ref: null, title: x.title, canton: x.canton, boxes: x.boxes, asked: true }; openWhen(); return; }
  const p = t.closest("[data-place]"); if(p){ openPlace(p.dataset.place); return; }
  if(t.closest("#sheetHost .pps [data-open]")){ A.openSheet(t.closest("[data-open]").dataset.open); }
});
document.addEventListener("keydown", ev => { if(ev.key === "Enter" && ev.target.matches && ev.target.matches("article[data-place]")) openPlace(ev.target.dataset.place); });
document.addEventListener("change", async ev => { const c = ev.target.closest && ev.target.closest("[data-sst]"); if(!c) return; const { error } = await db().from("friendships").update({ share_stamps: c.checked }).eq("household_id", hid()).eq("friend_household_id", c.dataset.sst); if(error){ c.checked = !c.checked; return A.toast("Couldn't change that. Please try again."); } await reload(); openShare(); });

window.SO_passport = { view, load, reload, homeTop, eventBlock, noteGoing, placeCard, placeRow, bigCard, outdoorPick, savedPlaces, places: () => P, loadPlaces, wipePhotos, after(){}, polish, readPhoto, _t: { boxesOf, eventBoxes, seasonOf, inSeason, fill, bounds, CARD, LAB, IC, byId: () => byId, keyOf } };
})();
