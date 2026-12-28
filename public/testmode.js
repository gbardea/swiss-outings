/* Swiss Outings — test version.
   On a preview address (never on the live sites or in the iPhone app) everything private is kept in this browser:
   stamps, photos, picks and friends. Events are read from the real list, and nothing is ever written to the real database.
   Every family here is invented. */
(function(){
"use strict";
const h = location.hostname;
const on = !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
  && ((/\.vercel\.app$/.test(h) && h !== "swiss-outings.vercel.app") || (/^(localhost|127\.0\.0\.1)$/.test(h) && /[?&]test=1/.test(location.search + "&" + (sessionStorage.getItem("so.test") || ""))));
window.SO_TEST = on; if(!on) return;
try{ if(/[?&]test=1/.test(location.search)) sessionStorage.setItem("so.test", "test=1"); }catch(e){}
document.documentElement.classList.add("testmode");
const KEY = "so-test-db", U = "11111111-1111-4111-8111-111111111111", H = "22222222-2222-4222-8222-222222222222";
const F = { k: "33333333-3333-4333-8333-333333333331", r: "33333333-3333-4333-8333-333333333332", m: "33333333-3333-4333-8333-333333333333" };
const pad = n => String(n).padStart(2, "0"), ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const seasonOf = day => { const [y, m] = day.split("-").map(Number); return m === 12 ? y + "-winter" : m <= 2 ? (y - 1) + "-winter" : y + (m <= 5 ? "-spring" : m <= 8 ? "-summer" : "-autumn"); };
const uid = () => crypto.randomUUID ? crypto.randomUUID() : "x" + Date.now() + Math.random().toString(36).slice(2);

/* ---------- invented starting point ---------- */
const now = new Date(), S0 = (() => { const s = seasonOf(ymd(now)), y = +s.slice(0, 4), k = s.slice(5); return new Date(y, { winter: 11, spring: 2, summer: 5, autumn: 8 }[k], 1); })();
const ago = n => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return ymd(d < S0 ? S0 : d); };
const mon = n => { const d = new Date(S0); d.setMonth(d.getMonth() - n); d.setDate(14); return ymd(d); };
let seq = 0;
const st = (hh, ref, title, canton, boxes, on, source) => ({ id: uid(), household_id: hh, created_by: hh === H ? U : null, source: source || "place", ref, title, canton, boxes, been_on: on, approx: false, season: seasonOf(on), created_at: new Date(Date.UTC(2026, 0, 1) + (seq++) * 6e4).toISOString() });
function seed(empty){
  seq = 0;
  const own = empty ? [] : [
    st(H, "hoernli-steg", "Steg – Hörnli and back", "ZH", ["summit"], mon(8)), st(H, "rhine-falls-loop", "Rhine Falls circular walk", "SH", ["fall", "castle"], mon(7)), st(H, "caumasee-flims", "Caumasee loop, Flims", "GR", ["swim"], mon(5)),
    st(H, "oeschinensee-rundweg", "Oeschinensee loop", "BE", ["swim"], mon(4)), st(H, "zelglihof-ermatingen-straw", "Zelglihof, sleep in the straw", "TG", ["tent", "farm"], mon(4)), st(H, "wasserauen-seealpsee-aescher-ebenalp", "Seealpsee, Aescher and Ebenalp", "AI", ["summit"], mon(3)),
    st(H, "rigi-klassiker-winterwanderweg", "Rigi Klassiker winter walk", "SZ", ["fog"], ago(20)), st(H, "flumserberg-prodalp-night-sledging", "Prodalp–Tannenheim night sledging, Flumserberg", "SG", ["sled"], ago(15)),
    st(H, null, "National Museum with the cousins", "ZH", ["museum"], ago(9), "own"), st(H, "dolder-ice-rink-zurich", "Dolder open-air ice rink, Zurich", "ZH", ["ice"], ago(4))];
  const fr = [
    st(F.k, "preda-bergun-sledge-run", "Preda–Bergün sledge run", "GR", ["sled"], ago(16)), st(F.k, "rigi-klassiker-winterwanderweg", "Rigi Klassiker winter walk", "SZ", ["fog"], ago(13)), st(F.k, "dolder-ice-rink-zurich", "Dolder open-air ice rink, Zurich", "ZH", ["ice"], ago(11)), st(F.k, "stein-am-rhein-maerlistadt", "Märlistadt Stein am Rhein", "SH", ["market", "free"], ago(8)), st(F.k, "thun-fondue-gondola", "Fondue gondola, Thun", "BE", ["fire"], ago(6)), st(F.k, null, "Landesmuseum", "ZH", ["museum"], ago(3), "own"),
    st(F.r, "flumserberg-prodalp-night-sledging", "Prodalp–Tannenheim night sledging, Flumserberg", "SG", ["sled"], ago(15)), st(F.r, "stoos-fronalpstock-winter", "Fronalpstock winter loop, Stoos", "SZ", ["fog"], ago(10)), st(F.r, "tamina-therme-bad-ragaz", "Tamina Therme, Bad Ragaz", "SG", [], ago(5))];
  return { empty: !!empty, seeded: true, picks: [], hidden: [], trips: [], household_settings: [], email_prefs: [{ user_id: U, weekly: false }], stamps: own.concat(fr), stamp_photos: [], outing_prompts: [], saved_places: empty ? [] : [{ household_id: H, place_id: "skateline-albula", by_user: U }], household_blocks: [], photo_reports: [],
    members: [{ user_id: U, household_id: H, display_name: "You", is_admin: false }],
    households: [{ id: H, name: "The Bergers", prefs: {}, created_at: ymd(now) }, { id: F.k, name: "The Kellers" }, { id: F.r, name: "The Rossis" }, { id: F.m, name: "The Murphys" }],
    friendships: [[H, F.k, 1], [F.k, H, 1], [H, F.r, 1], [F.r, H, 1], [H, F.m, 0], [F.m, H, 1]].map(([a, b, s]) => ({ household_id: a, friend_household_id: b, share_plans: false, share_stamps: !!s })) };
}
let DB; try{ DB = JSON.parse(localStorage.getItem(KEY)); }catch(e){} const fresh = !DB || !DB.seeded; if(fresh) DB = seed(false);
const put = () => { try{ localStorage.setItem(KEY, JSON.stringify(DB)); }catch(e){} }; put();

/* ---------- photo files: kept in this browser's own store ---------- */
const idb = new Promise((ok, no) => { const r = indexedDB.open("so-test-photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = (mode, fn) => idb.then(d => new Promise((ok, no) => { const t = d.transaction("f", mode), q = fn(t.objectStore("f")); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }));
const urls = {};
const storage = { from: () => ({
  upload: async (path, blob) => { try{ await tx("readwrite", s => s.put(blob, path)); return { data: { path }, error: null }; }catch(e){ return { data: null, error: { message: "storage" } }; } },
  remove: async paths => { await tx("readwrite", s => { paths.forEach(p => s.delete(p)); }); return { data: [], error: null }; },
  createSignedUrls: async paths => ({ data: await Promise.all(paths.map(async p => { if(!urls[p]){ const b = await tx("readonly", s => s.get(p)).catch(() => null); if(b) urls[p] = URL.createObjectURL(b); } return { path: p, signedUrl: urls[p] || "" }; })), error: null })
}) };

/* ---------- a drawn picture for the invented friends' photos ---------- */
function scene(seedN){
  const w = 800, hh = 600, c = document.createElement("canvas"); c.width = w; c.height = hh; const g = c.getContext("2d"); let s = seedN; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const sk = g.createLinearGradient(0, 0, 0, hh * .7); sk.addColorStop(0, "#3D8FD1"); sk.addColorStop(1, "#CDE7F5"); g.fillStyle = sk; g.fillRect(0, 0, w, hh); g.fillStyle = "#FFF3C9"; g.beginPath(); g.arc(w * .8, hh * .2, 34, 0, 7); g.fill();
  const ridge = (y, amp, col, n) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, hh); for(let i = 0; i <= n; i++) g.lineTo(w * i / n, y - amp * (i % 2 ? .6 + r() * .5 : .05 + r() * .3)); g.lineTo(w, hh); g.fill(); };
  ridge(hh * .62, hh * .36, "#EAF3FA", 7); ridge(hh * .7, hh * .16, "#C2D8E8", 9); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(0, hh * .74); g.quadraticCurveTo(w * .5, hh * .64, w, hh * .76); g.lineTo(w, hh); g.lineTo(0, hh); g.fill();
  for(let i = 0; i < 9; i++){ const x = i < 5 ? r() * w * .26 : w * (.78 + r() * .24), y = hh * (.76 + r() * .1), z = hh * (.1 + r() * .1); g.fillStyle = "#1F4D38"; for(let k = 0; k < 3; k++){ g.beginPath(); g.moveTo(x, y - z + k * z * .24); g.lineTo(x - z * (.18 + k * .08), y - z * .55 + k * z * .27); g.lineTo(x + z * (.18 + k * .08), y - z * .55 + k * z * .27); g.fill(); } }
  const C = ["#D52B1E", "#1D4ED8", "#F2A900", "#0E8F6E", "#7A1F3D"], q = Math.floor(r() * 5);
  [[.4, .27], [.49, .25], [.565, .17], [.62, .145]].forEach(([x, z], i) => { const cx = w * x, b = hh * .93, k = hh * z; g.fillStyle = "#26303B"; g.fillRect(cx - k * .13, b - k * .42, k * .1, k * .42); g.fillRect(cx + k * .03, b - k * .42, k * .1, k * .42); g.fillStyle = C[(i + q) % 5]; g.fillRect(cx - k * .2, b - k * .8, k * .4, k * .46); g.fillStyle = "#5B3A24"; g.beginPath(); g.arc(cx, b - k * .9, k * .115, 0, 7); g.fill(); g.fillStyle = C[(i + 3) % 5]; g.beginPath(); g.arc(cx, b - k * .92, k * .125, Math.PI, 0); g.fill(); });
  return new Promise(ok => c.toBlob(ok, "image/jpeg", .85));
}
async function seedPhotos(){
  const add = async (s, n, shared) => { const path = s.household_id + "/demo" + n + ".jpg"; await storage.from().upload(path, await scene(n * 97 + 5)); DB.stamp_photos.push({ id: uid(), stamp_id: s.id, household_id: s.household_id, path, shared, created_at: new Date().toISOString() }); };
  const by = (hh, ref) => DB.stamps.find(s => s.household_id === hh && s.ref === ref);
  await add(by(F.k, "rigi-klassiker-winterwanderweg"), 1, true); await add(by(F.r, "stoos-fronalpstock-winter"), 2, true); await add(by(F.k, "preda-bergun-sledge-run"), 3, true);
  if(!DB.empty) await add(by(H, "rigi-klassiker-winterwanderweg"), 4, true);
  put();
}
const ready = fresh ? seedPhotos().catch(() => {}) : Promise.resolve();

/* ---------- a tiny stand-in for the database ---------- */
const clone = x => JSON.parse(JSON.stringify(x));
function visible(t, r){ // the same rules as the real database
  if(t === "stamps" || t === "stamp_photos"){ if(r.household_id === H) return true; const a = DB.friendships.find(f => f.household_id === H && f.friend_household_id === r.household_id), b = DB.friendships.find(f => f.household_id === r.household_id && f.friend_household_id === H); return !!(a && b && a.share_stamps && b.share_stamps) && !DB.household_blocks.some(x => x.blocked_household_id === r.household_id) && (t === "stamps" || (r.shared && !r.hidden)); }
  if(t === "household_blocks" || t === "saved_places" || t === "outing_prompts") return r.household_id === H; return true;
}
class Q {
  constructor(t){ this.t = t; this.w = []; this.op = "select"; this.rows = DB[t] || (DB[t] = []); }
  select(){ this.ret = true; return this; } eq(k, v){ this.w.push(r => r[k] === v); return this; } in(k, v){ this.w.push(r => v.includes(r[k])); return this; } gte(k, v){ this.w.push(r => r[k] >= v); return this; } lte(k, v){ this.w.push(r => r[k] <= v); return this; }
  order(k, o){ this.o = [k, o && o.ascending === false ? -1 : 1]; return this; } limit(n){ this.n = n; return this; } range(){ return this; }
  single(){ this.one = 1; return this; } maybeSingle(){ this.one = 2; return this; }
  insert(b){ this.op = "insert"; this.b = b; return this; } update(b){ this.op = "update"; this.b = b; return this; } delete(){ this.op = "delete"; return this; }
  upsert(b, o){ this.op = "upsert"; this.b = b; this.c = (o && o.onConflict || ({ picks: "event_id,user_id", hidden: "household_id,event_id", email_prefs: "user_id", household_settings: "household_id" })[this.t] || "id").split(","); return this; }
  fix(r){ if(!r.id && /stamps|stamp_photos|trips/.test(this.t)) r.id = uid(); if(!r.created_at) r.created_at = new Date().toISOString(); if(this.t === "stamps") r.season = r.approx ? "earlier" : seasonOf(r.been_on); if(this.t === "trips") Object.assign(r, { share_token: uid(), done: r.done || [] }); return r; }
  async run(){
    await ready; let out; const hit = r => this.w.every(f => f(r));
    if(this.op === "insert" || this.op === "upsert"){ out = [].concat(this.b).map(b => { b = clone(b); const old = this.op === "upsert" && this.rows.find(r => this.c.every(k => r[k] === b[k])); if(old) return Object.assign(old, b); const r = this.fix(b); this.rows.push(r); return r; }); put(); }
    else if(this.op === "update"){ out = this.rows.filter(hit); out.forEach(r => Object.assign(r, clone(this.b))); put(); }
    else if(this.op === "delete"){ out = this.rows.filter(hit); const ids = out.map(r => r.id); DB[this.t] = this.rows.filter(r => !hit(r)); if(this.t === "stamps") DB.stamp_photos = DB.stamp_photos.filter(p => !ids.includes(p.stamp_id)); put(); }
    else { out = this.rows.filter(r => visible(this.t, r) && hit(r)); if(this.o) out = out.slice().sort((a, b) => (a[this.o[0]] < b[this.o[0]] ? -1 : 1) * this.o[1]); if(this.n) out = out.slice(0, this.n); }
    out = clone(out); return this.one ? { data: out[0] || null, error: null } : { data: out, error: null };
  }
  then(a, b){ return this.run().then(a, b); }
}
const COUNT = { "rigi-klassiker-winterwanderweg": 61, "dolder-ice-rink-zurich": 72, "flumserberg-prodalp-night-sledging": 38, "preda-bergun-sledge-run": 44, "stein-am-rhein-maerlistadt": 57, "stoos-fronalpstock-winter": 23, "uetliberg-felsenegg-planetenweg": 49 };
const RPC = {
  my_codes: () => [{ join_code: "TESTTEST", friend_code: "TESTTEST" }], friend_picks: () => [], log_activity: () => 0, submit_message: () => 0, my_calendar: () => [], delete_my_calendar: () => null,
  been_counts: a => a.p_refs.filter(r => COUNT[r]).map(r => ({ ref: r, families: COUNT[r] })), report_photo: a => { const p = DB.stamp_photos.find(x => x.id === a.p_photo); if(p) p.hidden = true; put(); return null; },
  connect_friend: () => null, delete_my_account: () => { localStorage.removeItem(KEY); return null; }
};
const LIVE = new Set(["events", "app_config"]);
let make; // supabase-js puts itself on window.supabase after this file's config: wrap it when the app asks for a client
const lib = window.supabase; make = lib.createClient;
window.supabase = Object.assign({}, lib, { createClient(url, key){
  const real = make(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const user = { id: U, email: "test@example.com" }, none = async () => ({ data: {}, error: { message: "Not part of the test version" } });
  return { from: t => LIVE.has(t) ? { select: (...a) => real.from(t).select(...a), upsert: none, insert: none, update: none, delete: none } : new Q(t), storage,
    rpc: (f, a) => f === "coverage" ? real.rpc(f) : (async () => { await ready; return RPC[f] ? { data: clone(RPC[f](a || {}) ?? null), error: null } : { data: null, error: { message: "Not part of the test version" } }; })(),
    channel: () => { const c = { on: () => c, subscribe: () => c }; return c; },
    auth: { getSession: async () => ({ data: { session: { user, access_token: "" } } }), getUser: async () => ({ data: { user } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }), signOut: async () => ({ error: null }), signInWithOtp: none, verifyOtp: none } };
} });
/* calendar, messages, day plans and the AI search need a real account */
const f0 = window.fetch.bind(window);
window.fetch = (u, o) => /^\/api\/(cal|contact|plan|newsletter|ask)\b/.test(String(u && u.url || u).replace(location.origin, "")) ? Promise.resolve(new Response(JSON.stringify({ error: "This part needs a real account, so it's switched off in the test version." }), { status: 503, headers: { "Content-Type": "application/json" } })) : f0(u, o);
try{ localStorage.setItem("so.tipsSeen", "1"); localStorage.setItem("so.igDismissed", "1"); }catch(e){}

/* ---------- the strip at the top ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const b = document.createElement("div"); b.className = "testbar"; b.innerHTML = `<span><b>Test version.</b> Invented families, saved only in this browser.</span><button type="button">${DB.empty ? "Show the examples" : "Start empty"}</button>`; document.body.prepend(b); const fit = () => document.documentElement.style.setProperty("--tb", b.offsetHeight + "px"); fit(); addEventListener("resize", fit);
  b.querySelector("button").onclick = async () => { DB = seed(!DB.empty); await tx("readwrite", s => s.clear()).catch(() => {}); await seedPhotos().catch(() => {}); put(); location.reload(); };
});
})();
