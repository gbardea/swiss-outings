/* Swiss Outings — the five screens: Home, Explore, Outdoors, Our plans (and Passport, in passport.js) */
(function(){
"use strict";
const A = window.__app, S = A.S, esc = A.esc, icon = A.icon, $ = (s, r=document) => r.querySelector(s);
const PP = window.SO_passport;
const T0 = A.TODAY;
const head = (t, more) => `<div class="sh1"><h2>${t}</h2>${more||""}</div>`;
const link = (label, attrs) => `<button type="button" class="lnk" ${attrs}>${label}</button>`;

/* ---------- Home ---------- */
function picks(list, n){ // varied: at most two of a kind, one per town, soonest first among the best
  const end = A.addDays(T0, 7);
  const c = list.filter(e => A.overlaps(e, T0, end) && A.spanDays(e) < 30 && e.ticketStatus !== "sold out")
    .map(e => ({ e, s: (e.scale === "big" ? 2 : e.scale === "gem" ? 1.5 : 0) + (e.free ? .7 : 0) + (e.summary ? .5 : 0) + (S.marks[e.id] ? 3 : 0) + ({ Seasonal: 1, Festival: 1, Kids: .6, Outdoors: .6, Culture: .4, Community: -1 }[e.category] || 0) + (/Zurich|Gold Coast/.test(e.region || "") ? .8 : 0) + (A.hash(e.id + A.ymd(T0)) % 100) / 120 }))
    .sort((a, b) => b.s - a.s);
  const out = [], cat = {}, town = {};
  for(const lim of [[2, 1], [2, 3], [9, 9]]) for(const x of c){ if(out.length >= n) break; if(out.includes(x.e)) continue; const k = x.e.category, t = x.e.city || ""; if((cat[k] || 0) >= lim[0] || (town[t] || 0) >= lim[1]) continue; cat[k] = (cat[k] || 0) + 1; town[t] = (town[t] || 0) + 1; out.push(x.e); }
  return out.sort((a, b) => A.evStart(a) - A.evStart(b));
}
function open(){ return S.events.filter(e => !A.isPast(e) && !S.hidden[e.id] && (S.aud === "all" || (e.audience || []).some(a => a === S.aud || a === "Family"))); }
function greeting(){
  const m = T0.getMonth(), d = T0.getDate();
  const w = m === 11 && d >= 20 && d <= 26 ? "Christmas week" : (m === 11 && d > 26) || (m === 0 && d <= 2) ? "New Year week" : m === 7 && d === 1 ? "Happy National Day" : `${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][T0.getDay()]} ${d} ${A.MONL[m]}`;
  return w;
}
function home(){
  const list = open(), wk = picks(list, 6);
  const fast = list.filter(e => e.ticketStatus === "selling fast").sort((a, b) => A.evStart(a) - A.evStart(b)).slice(0, 3);
  const out = PP.outdoorPick();
  return `<p class="hello">${esc(greeting())}${wk.length ? ` · ${wk.length} ${wk.length === 1 ? "pick" : "picks"} for ${S.aud === "Kids" ? "the kids" : "you"}` : ""}</p>
    ${window.SO_planner ? window.SO_planner.todayBanner() : ""}${PP.homeTop()}
    <section>${head("This week for you", link("See all", 'data-view="explore" data-chip="week"'))}${wk.length ? `<div class="rail">${wk.map(A.cardHTML).join("")}</div>` : `<p class="empty">Nothing this week for that choice. Try All.</p>`}</section>
    ${fast.length ? `<section>${head("Worth booking now", link("See all", 'data-view="explore" data-chip="hot"'))}<div class="rows">${fast.map(A.rowHTML).join("")}</div></section>` : ""}
    ${out ? `<section>${head("Get outside", link("See all", 'data-view="outdoors"'))}${PP.bigCard(out)}</section>` : ""}
    ${window.SO_planner ? `<section>${window.SO_planner.ctaHTML()}</section>` : ""}${A.mailAsk()}${window.SO_install ? window.SO_install.bannerHTML() : ""}`;
}

/* ---------- Explore ---------- */
const CHIPS = [["week", "This week"], ["free", "Free"], ["hot", "Book soon"], ["kids", "Kids love it"], ["gem", "Small &amp; special"], ["newonly", "New"]];
function exploreList(){
  const l = A.filtered();
  if(!l.length) return `<div class="empty">Nothing matches. <button class="chip" type="button" data-ask-clear>Clear everything</button></div>`;
  const now = l.filter(e => !(A.isOngoing(e) && A.spanDays(e) >= 30)), long = l.filter(e => A.isOngoing(e) && A.spanDays(e) >= 30);
  const cut = now.slice(0, S.shown || 40); let h = `<p class="cnt">${l.length} ${l.length === 1 ? "event" : "events"}</p>`, last = "";
  const grp = e => { const s = A.isOngoing(e) ? T0 : A.dayOnly(A.evStart(e)), n = Math.round((s - T0) / 864e5); return n <= 0 ? "Today" : n === 1 ? "Tomorrow" : n < 14 ? `${A.DOW[s.getDay()]} ${s.getDate()} ${A.MONL[s.getMonth()]}` : A.MONL[s.getMonth()] + (s.getFullYear() !== T0.getFullYear() ? " " + s.getFullYear() : ""); };
  cut.forEach(e => { const g = grp(e); if(g !== last){ if(last) h += "</div>"; h += `<h3 class="dayh">${g}</h3><div class="rows">`; last = g; } h += A.rowHTML(e); });
  if(last) h += "</div>";
  if(now.length > cut.length) h += `<button type="button" class="btn wide" data-more>Show more (${now.length - cut.length} left)</button>`;
  else if(long.length) h += `<h3 class="dayh">Running for months</h3><div class="rows">${long.slice(0, 60).map(A.rowHTML).join("")}</div>`;
  return h;
}
function explore(){
  const n = A.activeCount();
  return `<div class="exs"><div class="exq">${icon("search")}<input id="xq" type="search" placeholder="Search events" value="${esc(S.q)}" aria-label="Search events" autocomplete="off" enterkeyhint="search"><button type="button" data-ask-open aria-label="Ask out loud">${icon("mic")}</button></div><button type="button" class="fbtn2" id="openFilters">${icon("sliders")}<span>Filters</span><span class="fcount" id="fcount" ${n ? "" : "hidden"}>${n}</span></button></div>
    ${S.askSummary ? `<p class="askon"><span>Showing: <b>${esc(S.askSummary)}</b></span><button type="button" class="chip" data-ask-clear>Clear</button></p>` : ""}
    <div class="chipr">${CHIPS.map(c => `<button type="button" class="chip" data-chip="${c[0]}" aria-pressed="${A.chipOn(c[0])}">${c[1]}</button>`).join("")}</div>
    <div id="exList">${exploreList()}</div>${A.statusLine()}`;
}

/* ---------- Outdoors ---------- */
const LV = { winter: ["Winter walks", "snowshoe &amp; sled", "#0B3D66"], easy: ["Easy family", "T1 · under 3 h", "#0A6B53"], moderate: ["Half day", "T2 · 3 to 5 h", "#1D5FA0"], challenging: ["Full day", "T3+ · big days", "#A32016"], multiday: ["Hut to hut", "2+ days", "#5B3FD0"] };
const THR = ["", "Chilled", "Fun", "Thrilling", "Adrenaline"];
const O = { th: 0, lv: null, ct: "" };
const near = (a, b) => (a.min || 999) - (b.min || 999);
function outdoors(){
  const D = PP.places(); if(!D) return `<div class="grid"><div class="skel"></div><div class="skel"></div></div>`;
  if(D === "error") return `<div class="empty">Couldn't load the places. Check your connection and try again.</div>`;
  const m = T0.getMonth(), cold = m >= 11 || m <= 2, lv = O.lv || (cold ? "winter" : "easy");
  const ws = D.winter.filter(x => (!O.th || x.thrill === O.th) && (S.aud !== "Kids" || x.kids === "great")).sort(near);
  const ts = D.treks.filter(t => t.level === lv && (S.aud !== "Kids" || t.kids !== "adults")).sort(near);
  const cs = D.camps.filter(c => !O.ct || c.type === O.ct).sort(near), types = [...new Set(D.camps.map(c => c.type))];
  const win = `<section>${head("Winter fun", `<span>${ws.length} · nearest first</span>`)}<div class="chipr"><button type="button" class="chip" data-th="0" aria-pressed="${!O.th}">All</button>${[1, 2, 3, 4].map(n => `<button type="button" class="chip" data-th="${n}" aria-pressed="${O.th === n}"><span class="dt" aria-hidden="true">${"●".repeat(n)}</span> ${THR[n]}</button>`).join("")}</div>${ws.length ? `<div class="rail">${ws.map(PP.placeCard).join("")}</div>` : `<p class="empty">None for that choice.</p>`}</section>`;
  const trek = `<section>${head("Treks", `<span>${ts.length} · nearest first</span>`)}<div class="lvl">${Object.entries(LV).map(([k, L]) => `<button type="button" data-lvl="${k}" style="background:${L[2]}" aria-pressed="${lv === k}"><b>${L[0]}</b><span>${L[1]}</span></button>`).join("")}</div><div class="rail">${ts.map(PP.placeCard).join("")}</div></section>`;
  return (cold ? win + trek : trek) + `<section>${head("Sleep outside", `<span>${cs.length} places</span>`)}<div class="chipr"><button type="button" class="chip" data-ct="" aria-pressed="${!O.ct}">All</button>${types.map(t => `<button type="button" class="chip" data-ct="${esc(t)}" aria-pressed="${O.ct === t}">${esc(t)}</button>`).join("")}</div>
    <div class="law"><b>Wild camping, the short version</b>No Swiss law bans it nationwide. One night above the tree line, small group, leave no trace: usually fine. Never in the National Park, hunting-ban areas, wildlife rest zones or nature reserves, and some villages ban it outright (Zermatt, Lauterbrunnen, Grindelwald, Kandersteg, City of Zurich). Check the swisstopo map before you pitch.</div>
    <div class="rows">${cs.map(PP.placeRow).join("")}</div></section>` + (cold ? "" : win);
}

/* ---------- Our plans ---------- */
function ours(){
  const up = S.events.filter(e => !A.isPast(e) && !S.hidden[e.id]), by = (a, b) => A.evStart(a) - A.evStart(b);
  const seg = `<div class="seg2" role="group" aria-label="Our plans"><button type="button" data-ours="list" aria-pressed="${S.oursTab !== "cal"}">List</button><button type="button" data-ours="cal" aria-pressed="${S.oursTab === "cal"}">Calendar</button></div>`;
  const mine = up.filter(e => A.peopleFor(e.id).length);
  if(S.oursTab === "cal") return `<h2 class="vt">Our plans</h2>${seg}<div class="chipr"><button type="button" class="chip" data-calall aria-pressed="${!!S.calAll}">Show every event</button></div>` + A.calendarView(S.calAll ? null : mine.sort(by));
  const going = mine.filter(e => A.peopleFor(e.id).some(([, st]) => st === "going")).sort(by), rest = mine.filter(e => !going.includes(e)).sort(by);
  const both = rest.filter(e => A.peopleFor(e.id).length >= 2), one = rest.filter(e => A.peopleFor(e.id).length === 1);
  const fr = up.filter(e => (S.friendPicks[e.id] || []).length).sort(by), sv = PP.savedPlaces();
  const blk = (t, l, f) => l.length ? `<section>${head(t, `<span>${l.length}</span>`)}<div class="rows">${l.map(f || A.rowHTML).join("")}</div></section>` : "";
  const solo = Object.keys(S.members).length < 2;
  return `<h2 class="vt">Our plans</h2>${seg}` + (mine.length || sv.length ? "" : `<p class="empty">Tap ♥ on anything you like and it lands here, for both of you.</p>`)
    + blk("We're going", going) + blk("You're both keen", both) + blk(solo ? "Keen on" : "One of you is keen", one) + blk("Places to go", sv, PP.placeRow) + blk("Friends' plans", fr)
    + (window.SO_planner ? window.SO_planner.tripsSection() : "");
}

/* ---------- wiring ---------- */
let qt, qlog;
function after(main){
  if(S.view === "explore"){ const q = $("#xq", main); q.oninput = () => { clearTimeout(qt); qt = setTimeout(() => { S.q = q.value.trim().toLowerCase(); S.shown = 40; const f = $("#q"); if(f) f.value = q.value; $("#exList").innerHTML = exploreList(); const n = A.activeCount(), c = $("#fcount"); c.hidden = !n; c.textContent = n; }, 160); clearTimeout(qlog); qlog = setTimeout(() => { if(S.q.length >= 3) A.track("search", null, { q: S.q.slice(0, 60), results: A.filtered().length }); }, 1800); }; }
  if(S.view === "outdoors" || S.view === "home") PP.loadPlaces();
  // sideways lists keep their place when the screen is redrawn
  PP.after(main);
}
document.addEventListener("click", ev => {
  const t = ev.target.closest("[data-th],[data-lvl],[data-ct]"); if(!t || t.closest("#sheetHost")) return;
  if(t.dataset.th !== undefined) O.th = +t.dataset.th; else if(t.dataset.lvl) O.lv = t.dataset.lvl; else O.ct = t.dataset.ct;
  const y = window.scrollY; A.render(); window.scrollTo(0, y);
});
window.SO_views = { home, explore, outdoors, ours, passport: () => PP.view(), after, LV, THR };
A.render();
})();
