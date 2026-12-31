/* Swiss Outings — onboarding, auth and data layer (Supabase) */
(function(){
"use strict";
const C = window.SO_CONFIG;
const sb = window.supabase.createClient(C.url, C.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
window.sb = sb;
const A = window.__app, S = A.S, esc = A.esc;
const IG = window.SO_install;
const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);

/* invite / join codes survive the email-confirmation round trip */
function cacheGet(k){ try{ return JSON.parse(localStorage.getItem("so."+k)||"null"); }catch(e){ return null; } }
function cacheSet(k,v){ try{ v==null?localStorage.removeItem("so."+k):localStorage.setItem("so."+k, JSON.stringify(v)); }catch(e){} }
if(params.get("invite")) cacheSet("pending", {invite: params.get("invite").toUpperCase()});
if(params.get("join")) cacheSet("pending", {join: params.get("join").toUpperCase()});
if(params.get("e")) cacheSet("openEvent", params.get("e"));
if(params.get("o")) cacheSet("openOutdoor", params.get("o"));
if(params.get("p")) cacheSet("openPlan", params.get("p"));
const pending = () => cacheGet("pending") || {};

/* ---------- friendly errors ---------- */
function friendly(m){
  m = String(m||"");
  if(/aal2|mfa/i.test(m)) return "Enter the 6-digit code from your authenticator app first.";
  if(/token has expired|otp.*(expired|invalid)|invalid.*(token|otp)/i.test(m)) return "That code is wrong or has expired. Check the newest email, or send a new code.";
  const w=m.match(/after (\d+) seconds?/i); if(w) return "Please wait "+w[1]+" seconds before asking for another code.";
  if(/signups not allowed/i.test(m)) return "New sign-ups are paused right now. Please try again later.";
  if(/email address .* invalid|unable to validate email/i.test(m)) return "Please check your email address.";
  if(/error sending|smtp/i.test(m)) return "We couldn't send the email just now. Please try again in a minute.";
  if(/invalid login credentials/i.test(m)) return "That email and password don't match. Try again, or reset your password.";
  if(/email not confirmed/i.test(m)) return "Please confirm your email first. Tap the link we sent you.";
  if(/already registered|already exists/i.test(m)) return "You already have an account with this email. Sign in instead.";
  if(/password should be at least|weak/i.test(m)) return "Please use at least 8 characters for your password.";
  if(/rate limit|too many/i.test(m)) return "Too many emails in a short time. Wait a few minutes and try again.";
  if(/household code was not found/i.test(m)) return "We couldn't find that household code. Check it with your partner.";
  if(/invite code is not valid|already used/i.test(m)) return "That invite code isn't valid or has already been used. Ask your friend for a new one.";
  if(/network|fetch/i.test(m)) return "No connection. Check your internet and try again.";
  return m;
}

/* ---------- gate shell ---------- */
const X = '<svg viewBox="0 0 12 12"><path d="M4.5 1h3v3.5H11v3H7.5V11h-3V7.5H1v-3h3.5z" fill="#fff"/></svg>';
function gate(html){ const g=$("#gate"); g.hidden=!html; g.innerHTML=html||""; document.body.classList.toggle("gated", !!html); if(html){ g.scrollTop=0; } }
function dots(n){ return `<div class="ob-steps" aria-label="Step ${n} of 3">${["Email","Code","Your name"].map((l,i)=>`<span class="${i+1<n?"done":i+1===n?"on":""}"><i></i>${l}</span>`).join("")}</div>`; }
function card(inner, opts={}){ return `<div class="ob"><div class="ob-card ${opts.wide?"wide":""}">${opts.back?`<button class="ob-back" type="button" data-go="${opts.back}" aria-label="Back">‹ Back</button>`:""}${inner}</div></div>`; }
function field(id, label, attrs, extra){ return `<div class="ob-field"><label for="${id}">${label}</label><div class="ob-inp"><input id="${id}" ${attrs}>${extra||""}</div></div>`; }
function msgBox(m, kind){ return m ? `<p class="ob-msg ${kind||"err"}" role="alert">${esc(m)}</p>` : ""; }
function busy(btn, on, label){ if(!btn) return; btn.disabled=on; if(on){ btn.dataset.l=btn.innerHTML; btn.innerHTML=`<span class="spin"></span>${label||"One moment…"}`; } else if(btn.dataset.l){ btn.innerHTML=btn.dataset.l; } }
document.addEventListener("click", e => { const g=e.target.closest("#gate [data-go]"); if(g){ e.preventDefault(); screens[g.dataset.go](); } const t=e.target.closest("[data-eye]"); if(t){ const i=$("#"+t.dataset.eye); i.type=i.type==="password"?"text":"password"; t.textContent=i.type==="password"?"Show":"Hide"; } });
const eye = id => `<button type="button" class="ob-eye" data-eye="${id}">Show</button>`;

/* ---------- welcome collage ---------- */
let previewEvents = null;
async function loadPreview(){
  if(previewEvents) return previewEvents;
  const c = cacheGet("events"); if(c && c.length) previewEvents = c;
  else { try{ const today=new Date().toISOString().slice(0,10); const {data}=await sb.from("events").select("id,data").gte("end_date",today).order("start_date").limit(120); previewEvents=(data||[]).map(r=>Object.assign({},r.data,{id:r.id})); }catch(e){ previewEvents=[]; } }
  return previewEvents;
}
function pickCollage(list){
  const up = (list||[]).filter(e=>!A.isPast(e)); const seen=new Set(), out=[];
  for(const e of up){ if(!seen.has(e.category)){ seen.add(e.category); out.push(e); } if(out.length===6) break; }
  for(const e of up){ if(out.length>=6) break; if(!out.includes(e)) out.push(e); }
  return out;
}
function heroHTML(){
  const six = pickCollage(previewEvents);
  return `<div class="w2-hero" aria-hidden="true">${six.map((e,i)=>`<div class="w2-tile t${i}">${A.poster(e,{uid:"w2"+i})}</div>`).join("")}<div class="w2-fade"></div></div>`;
}
function w2(step, inner, back){
  const dotsH = step ? `<div class="w2-dots" aria-label="Step ${step} of 3">${[1,2,3].map(n=>`<i class="${n<=step?"on":""}"></i>`).join("")}</div>` : "";
  return `<div class="w2 ${step?"":"w2-start"}">${step?"":heroHTML()}<div class="w2-card">${back?`<button class="w2-back" type="button" data-go="${back}" aria-label="Back">‹</button>`:""}${dotsH}${inner}</div></div>`;
}
function invitedLine(){ const p=pending(); return p.join?`<p class="w2-inv">💛 Your partner invited you to plan together</p>`:p.invite?`<p class="w2-inv">🎉 A friend invited you</p>`:""; }

/* ---------- screens ---------- */
const screens = {
  /* One screen for everyone: email, then a code. */
  async welcome(m){
    const draw = () => {
      const v = ($("#em")&&$("#em").value) || cacheGet("email") || "";
      gate(w2(0, `${invitedLine()}<div class="w2-brand"><span class="cross">${X}</span><b>Swiss Outings</b></div>
        <h1 class="w2-h">Weekends in Switzerland, sorted.</h1>
        <form id="f" class="w2-form" novalidate>
          <input id="em" class="w2-in" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Your email" aria-label="Your email" value="${esc(v)}">
          ${m?`<p class="w2-msg" role="alert">${esc(m)}</p>`:""}
          <button class="w2-btn" type="submit">Continue</button>
        </form>
        <p class="w2-foot">Free. No password, we email you a code. <a href="/privacy" target="_blank" rel="noopener">Privacy</a></p>`));
      const f=$("#f"); f.onsubmit = submit;
    };
    const submit = async ev => {
      ev.preventDefault(); const f=ev.target; const email=$("#em").value.trim().toLowerCase();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return screens.welcome("That email doesn't look right.");
      const typo = emailTypo(email); if(typo && !f.dataset.typoOk){ f.dataset.typoOk="1"; return showTypo(typo); }
      cacheSet("email", email); const b=f.querySelector("button[type=submit]"); busy(b,true,"Sending…");
      const r = await sb.auth.signInWithOtp({ email, options:{ shouldCreateUser:true, emailRedirectTo: window.SO_native.origin+"/" } });
      busy(b,false);
      if(r.error) return screens.welcome(friendly(r.error.message));
      codeSentAt = Date.now(); A.track("auth_code_sent");
      screens.code(email);
    };
    draw();
    if(!previewEvents){ await loadPreview(); if(!$("#gate").hidden && $(".w2-start") && !(document.activeElement&&document.activeElement.id==="em"&&$("#em").value)) { const had=document.activeElement&&document.activeElement.id==="em"; draw(); if(had) $("#em").focus(); } }
  },
  signup(m){ return screens.welcome(m); },
  login(m){ return screens.welcome(m); },
  email(m){ return screens.welcome(m); },

  /* The 6-digit code */
  code(email, m, ok){
    email = email || cacheGet("email") || "";
    gate(w2(2, `<h1 class="w2-h">Check your email</h1>
      <p class="w2-sub">Enter the 6-digit code we sent to <b>${esc(email)}</b></p>
      <form id="f" class="w2-form" novalidate>
        <label class="w2-otp"><input id="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" aria-label="6-digit code">${[0,1,2,3,4,5].map(i=>`<span data-i="${i}"></span>`).join("")}</label>
        ${m?`<p class="w2-msg ${ok?"ok":""}" role="alert">${esc(m)}</p>`:""}
        <button class="w2-btn" type="submit">Continue</button>
      </form>
      <p class="w2-foot">Not there? Check spam. <a href="#" id="resend">Resend</a> · <a href="#" data-go="welcome">Change email</a></p>`, "welcome"));
    const inp=$("#otp"), boxes=[...document.querySelectorAll(".w2-otp span")];
    const paint=()=>{ const v=inp.value; boxes.forEach((b,i)=>{ b.textContent=v[i]||""; b.classList.toggle("on", i===Math.min(v.length,5) && document.activeElement===inp); }); };
    inp.focus(); paint();
    const submit = async () => {
      const token = inp.value.replace(/\D/g,""); if(token.length<6) return;
      const b=$("#f button[type=submit]"); busy(b,true,"Checking…"); inp.disabled=true;
      const r = await sb.auth.verifyOtp({ email, token, type:"email" });
      if(r.error){ busy(b,false); return screens.code(email, friendly(r.error.message)); }
      A.track("auth_verified"); start();
    };
    inp.addEventListener("input", () => { const v=inp.value.replace(/\D/g,"").slice(0,6); if(v!==inp.value) inp.value=v; paint(); if(v.length===6) submit(); });
    inp.addEventListener("focus", paint); inp.addEventListener("blur", paint);
    $("#f").onsubmit = e => { e.preventDefault(); if(inp.value.replace(/\D/g,"").length<6) return screens.code(email,"The code has 6 digits."); submit(); };
    const rs=$("#resend");
    const tick = () => { const left = 30 - Math.floor((Date.now()-codeSentAt)/1000); if(!document.body.contains(rs)) return; if(left>0){ rs.textContent=`Resend in ${left}s`; rs.classList.add("off"); setTimeout(tick,1000); } else { rs.textContent="Resend"; rs.classList.remove("off"); } };
    tick();
    rs.onclick = async e => { e.preventDefault(); if(rs.classList.contains("off")) return; rs.textContent="Sending…"; const {error}=await sb.auth.signInWithOtp({email, options:{shouldCreateUser:true, emailRedirectTo: window.SO_native.origin+"/"}}); if(!error) codeSentAt=Date.now(); screens.code(email, error?friendly(error.message):"New code sent. Use the newest email.", !error); };
  },

  /* Kept for old reset-password links only */
  async newPassword(m){
    let factorId=null;
    try{ const a=await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if(a.data && a.data.nextLevel==="aal2" && a.data.currentLevel!=="aal2"){ const f=await sb.auth.mfa.listFactors(); const t=((f.data&&f.data.totp)||[]).find(x=>x.status==="verified"); factorId=t?t.id:null; } }catch(x){}
    gate(w2(2, `<h1 class="w2-h">Choose a new password</h1><form id="f" class="w2-form"><input id="pw" class="w2-in" type="password" minlength="8" required autocomplete="new-password" placeholder="New password" aria-label="New password">${factorId?`<input id="mc" class="w2-in" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Code from your authenticator app" aria-label="Authenticator code">`:""}${m?`<p class="w2-msg" role="alert">${esc(m)}</p>`:""}<button class="w2-btn" type="submit">Save</button></form><p class="w2-foot">No password needed any more: you can always sign in with an email code.</p>`));
    $("#f").onsubmit = async ev => { ev.preventDefault(); const b=$("#f button[type=submit]"); busy(b,true,"Saving…");
      if(factorId){ const {error:me}=await sb.auth.mfa.challengeAndVerify({factorId, code:$("#mc").value.replace(/\D/g,"")}); if(me) return screens.newPassword("That code didn't work. Try the next one from your authenticator app."); }
      const {error}=await sb.auth.updateUser({password:$("#pw").value}); if(error) return screens.newPassword(friendly(error.message));
      params.delete("reset"); pwRecovery=true; history.replaceState(null,"","/"); gate(null); A.toast("Password saved. You're signed in."); start(); };
  },

  /* New people only: a name, then straight in */
  profile(m){
    const p = pending();
    gate(w2(3, `<h1 class="w2-h">${p.join?"Almost there":"What should we call you?"}</h1>
      <p class="w2-sub">${p.join?"You'll see each other's picks right away.":"Just your first name."}</p>
      <form id="f" class="w2-form" novalidate>
        <input id="nm" class="w2-in" required autocomplete="given-name" autocapitalize="words" placeholder="First name" aria-label="First name" value="${esc(cacheGet("name")||"")}">
        <label class="w2-tog"><input type="checkbox" id="obWeekly" checked><span class="w2-sw" aria-hidden="true"></span><span>Best picks by email every Sunday</span></label>
        ${m?`<p class="w2-msg" role="alert">${esc(m)}</p>`:""}
        <button class="w2-btn" type="submit">Show me what's on</button>
      </form>
      <p class="w2-foot"><a href="#" id="obOut">Use a different email</a></p>`));
    $("#obOut").onclick = async e => { e.preventDefault(); await sb.auth.signOut(); location.href="/"; };
    $("#nm").focus();
    $("#f").onsubmit = async ev => {
      ev.preventDefault(); const name=$("#nm").value.trim(); if(!name) return screens.profile("Please add your first name.");
      cacheSet("name", name);
      const b=ev.target.querySelector("button[type=submit]"); busy(b,true,"Setting you up…");
      let r, joined=false;
      if(p.join){ r = await sb.rpc("join_household",{p_code:p.join, p_name:name}); joined = !r.error && !!r.data; }
      if(!joined){
        r = await sb.rpc("create_household",{p_household_name:name+"'s household", p_name:name, p_invite:p.invite||null});
        if(r.error && /invite/i.test(r.error.message) && p.invite) r = await sb.rpc("create_household",{p_household_name:name+"'s household", p_name:name, p_invite:null});
      }
      busy(b,false);
      if(r.error) return screens.profile(friendly(r.error.message));
      if(p.join && !joined) cacheSet("joinFailed", 1);
      A.track("sign_up", null, {joined: joined ? "partner" : (p.invite ? "friend-invite" : "new")});
      try{ const {data:{user}}=await sb.auth.getUser(); const on=!!($("#obWeekly")&&$("#obWeekly").checked); if(user) await sb.from("email_prefs").upsert({user_id:user.id, weekly:on, updated_at:new Date().toISOString()}); A.track("newsletter", null, {on, from:"signup"}); }catch(x){}
      cacheSet("pending", null); history.replaceState(null,"","/"+(cacheGet("openEvent")?"?e="+encodeURIComponent(cacheGet("openEvent")):""));
      cacheSet("justJoined", 1);
      start();
    };
  }
};

let codeSentAt = 0;
const DOMAINS=["gmail.com","icloud.com","hotmail.com","outlook.com","yahoo.com","bluewin.ch","gmx.ch","gmx.net","sunrise.ch","me.com","proton.me","protonmail.com","hispeed.ch","live.com","web.de"];
function lev(a,b){ const d=Array.from({length:a.length+1},(_,i)=>[i]); for(let j=1;j<=b.length;j++) d[0][j]=j; for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); return d[a.length][b.length]; }
function emailTypo(email){ const [u,dom0]=email.split("@"); if(!dom0) return null; const fixed=dom0.replace(/\.(con|cmo|cm|comm|coom|ocm|vom|xom|om|cpm)$/,".com").replace(/\.(chh|cj|hc)$/,".ch"); if(fixed!==dom0) return u+"@"+fixed; const dom=dom0; if(DOMAINS.includes(dom)) return null; let best=null; for(const d of DOMAINS){ const k=lev(dom,d); if(k>0 && k<=2 && (!best||k<best.k)) best={k,d}; } return best ? u+"@"+best.d : null; }
function showTypo(sugg){ const box=document.createElement("p"); box.className="w2-msg ok"; box.setAttribute("role","alert"); box.innerHTML=`Did you mean <a href="#" id="tyY"><b>${esc(sugg)}</b></a>? Tap Continue to keep yours.`; const old=$("#f .w2-msg"); if(old) old.remove(); $("#f button[type=submit]").before(box); $("#tyY").onclick=e=>{ e.preventDefault(); $("#em").value=sugg; $("#f").dataset.typoOk="1"; $("#f").requestSubmit(); }; }

/* ---------- data ---------- */
function mapEvent(row){ const e=Object.assign({}, row.data); e.id=row.id; if(row.first_seen) e.firstSeen=row.first_seen; return e; }
async function loadEvents(){
  const out=[]; let from=0;
  while(true){ const {data,error}=await sb.from("events").select("id,data,first_seen").range(from, from+999); if(error) throw error; out.push(...data); if(data.length<1000) break; from+=1000; }
  S.events = out.map(mapEvent); cacheSet("events", S.events);
}
async function loadPicks(){
  const {data} = await sb.from("picks").select("event_id,user_id,state,household_id").eq("household_id", S.household.id);
  const m={}; (data||[]).forEach(p=>{ (m[p.event_id]=m[p.event_id]||{})[p.user_id]=p.state; }); S.marks=m;
  const fr = await sb.rpc("friend_picks"); const f={}; (fr.data||[]).forEach(x=>{ (f[x.event_id]=f[x.event_id]||[]).push({household_name:x.household_name,state:x.state}); }); S.friendPicks=f;
}
async function loadHidden(){
  const {data} = await sb.from("hidden").select("event_id,title,created_at").eq("household_id", S.household.id);
  const m={}; (data||[]).forEach(h=>m[h.event_id]={eventId:h.event_id,title:h.title,at:h.created_at}); S.hidden=m;
}
async function loadConfig(){
  const {data} = await sb.from("app_config").select("key,value");
  const c={}; (data||[]).forEach(r=>c[r.key]=r.value); S.config=c;
  S.meta = { seedDate:"2026-09-26", lastRun: c.scan&&c.scan.lastRun, lastAdded: c.scan&&c.scan.lastAdded };
}
async function adminImports(){
  if(!S.isAdmin) return;
  try{
    if(!S.events.length){
      const seed = await (await fetch("/seed.json",{cache:"no-store"})).json();
      const {error} = await sb.rpc("import_seed",{p_events:seed.events, p_picks:seed.picks, p_hidden:seed.hidden});
      if(!error) await loadEvents();
    }
    const pr = await fetch("/pending.json",{cache:"no-store"});
    if(pr.ok){ const p = await pr.json(); if(p && p.events && p.events.length){ const {error}=await sb.rpc("admin_upsert_events",{p:p.events, p_added:p.added||null, p_note:p.note||null}); if(!error){ await Promise.all([loadEvents(), loadConfig()]); } } }
  }catch(e){ console.warn("import", e); }
}
function setSubline(){
  const sl=$("#subline"); if(!sl) return;
  const sc=S.config.scan||{}; const n=S.events.filter(e=>!A.isPast(e)).length;
  sl.textContent = sc.lastRun ? "Updated "+A.fmtStamp(sc.lastRun)+(sc.lastAdded?" · "+sc.lastAdded+" new":"") : "Switzerland · "+n+" upcoming";
}
let rtStarted=false;
function realtime(){
  if(rtStarted) return; rtStarted=true;
  sb.channel("hh-"+S.household.id)
    .on("postgres_changes",{event:"*",schema:"public",table:"picks",filter:"household_id=eq."+S.household.id}, ()=>{ loadPicks().then(A.render); })
    .on("postgres_changes",{event:"*",schema:"public",table:"hidden",filter:"household_id=eq."+S.household.id}, ()=>{ loadHidden().then(A.render); })
    .on("postgres_changes",{event:"*",schema:"public",table:"plans",filter:"household_id=eq."+S.household.id}, ()=>{ A.loadPlans().then(A.render); })
    .on("postgres_changes",{event:"*",schema:"public",table:"outdoor_picks",filter:"household_id=eq."+S.household.id}, ()=>{ A.loadOPicks().then(A.render); })
    .on("postgres_changes",{event:"*",schema:"public",table:"hidden_prefs",filter:"household_id=eq."+S.household.id}, ()=>{ A.loadHidePrefs().then(A.render); })
    .subscribe();
  document.addEventListener("visibilitychange", ()=>{ if(!document.hidden && S.household){ Promise.all([loadEvents(),loadPicks(),loadHidden(),loadConfig()]).then(()=>{ setSubline(); A.render(); }).catch(()=>{}); } });
}

/* ---------- start ---------- */
async function start(){
  if(window.SO_story) window.SO_story.load();
  if(params.get("reset")){ const {data}=await sb.auth.getSession(); if(data.session) return screens.newPassword(); }
  const { data:{ session } } = await sb.auth.getSession();
  if(!session){
    const p=pending();

    return screens.welcome();
  }
  S.uid = session.user.id; S.email = session.user.email || "";
  const mem = await sb.from("members").select("user_id,household_id,display_name,is_admin").eq("user_id", S.uid).maybeSingle();
  if(!mem.data) return screens.profile();
  S.isAdmin = !!mem.data.is_admin;
  const hh = await sb.from("households").select("id,name,prefs,created_at").eq("id", mem.data.household_id).single();
  S.household = hh.data || {id: mem.data.household_id};
  const codes = await sb.rpc("my_codes"); if(codes.data && codes.data[0]) Object.assign(S.household, codes.data[0]);
  const ms = await sb.from("members").select("user_id,display_name,is_admin").eq("household_id", S.household.id);
  S.members={}; (ms.data||[]).forEach(m=>S.members[m.user_id]=m);
  gate(null); cacheSet("needsInstall", null);
  if(cacheGet("joinFailed")){ cacheSet("joinFailed", null); setTimeout(()=>A.toast("That partner link had expired, so you have your own household. Ask for a new link to join."), 900); }
  if(cacheGet("justJoined")){ cacheSet("justJoined", null); try{ localStorage.removeItem("so.igDismissed"); }catch(x){} setTimeout(()=>A.toast("Welcome"+(cacheGet("name")?", "+cacheGet("name"):"")+"! Tap ♥ on anything you like."), 600); }
  const cached=cacheGet("events"); if(cached && !S.events.length){ S.events=cached; S.loaded=true; A.render(); }
  try{
    await Promise.all([loadEvents(), loadConfig()]);
    await adminImports();
    await Promise.all([loadPicks(), loadHidden(), A.loadHidePrefs(), A.loadOutdoor(), A.loadOPicks(), A.loadBadLinks(), A.loadPlans(), (async()=>{ try{ const {data}=await sb.from("city_areas").select("city,area"); const m={}; (data||[]).forEach(r=>m[r.city]=r.area); S.cityArea=m; }catch(x){} })(), window.SO_planner ? window.SO_planner.loadTrips() : null, A.loadEmailPrefs()]);
  }catch(e){ console.error(e); if(!S.events.length){ S.dbFailed=true; } }
  S.loaded = true;
  setSubline();
  A.render();
  realtime();
  A.track("app_open", null, {installed: IG.isStandalone(), platform: IG.platform()});
  if(params.get("cal")){ A.toast(params.get("cal")==="connected" ? "Calendar connected. Tap “When can we go?” on any event." : "Couldn't connect the calendar. Please try again."); history.replaceState(null,"","/"); }
  const pv = cacheGet("openPlan");
  if(pv){ cacheSet("openPlan", null); history.replaceState(null,"","/"); S.view="ours"; A.render(); A.openPlan(pv); return; }
  const ov = cacheGet("openOutdoor");
  if(ov){ cacheSet("openOutdoor", null); history.replaceState(null,"","/"); A.openOutdoor(ov); return; }
  const ev = cacheGet("openEvent");
  if(ev){ cacheSet("openEvent", null); history.replaceState(null,"","/"); if(S.events.some(x=>x.id===ev)) A.openSheet(ev); else A.toast("That event has finished or was removed."); }
  else A.maybeShowTips();
}
let pwRecovery=false;
sb.auth.onAuthStateChange((ev)=>{ if(ev==="PASSWORD_RECOVERY" && !pwRecovery){ pwRecovery=true; screens.newPassword(); } });
start();

/* ---------- service worker ---------- */
if("serviceWorker" in navigator && !window.SO_native.isNative){ window.addEventListener("load", ()=>navigator.serviceWorker.register("/sw.js").catch(()=>{})); }
})();
