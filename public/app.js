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
  const up = list.filter(e=>!A.isPast(e)); const seen=new Set(), out=[];
  for(const e of up){ if(!seen.has(e.category)){ seen.add(e.category); out.push(e); } if(out.length===6) break; }
  for(const e of up){ if(out.length>=6) break; if(!out.includes(e)) out.push(e); }
  return out;
}
function collageHTML(list){
  const six = pickCollage(list||[]); if(!six.length) return `<div class="ob-collage empty"></div>`;
  return `<div class="ob-collage" aria-hidden="true">${six.map((e,i)=>`<div class="ob-tile t${i}">${A.poster(e,{uid:"ob"+i})}<span>${esc(e.title)}</span></div>`).join("")}</div>`;
}

/* ---------- screens ---------- */
const screens = {
  async welcome(){
    const p = pending();
    const html = () => `<div class="ob ob-welcome"><div class="ob-hero">${collageHTML(previewEvents)}<div class="ob-fade"></div></div>
      <div class="ob-card ob-wcard">
        <div class="ob-brand"><span class="cross">${X}</span><h1>Swiss Outings</h1></div>
        ${p.join?`<p class="ob-invited">💛 Your partner invited you to plan together</p>`:p.invite?`<p class="ob-invited">🎉 A friend invited you</p>`:""}
        <p class="ob-lead">Concerts, carnivals, cow parades and village gigs across Switzerland, found for you every morning. Free.</p>
        <ul class="ob-points">
          ${cov?`<li><b>${cov.events.toLocaleString("en-US").replace(/,/g,"’")}</b> upcoming events at <b>${cov.venues}</b> venues in ${cov.towns} towns and villages</li>
          <li><b>${cov.sources}</b> event pages read every night, so new finds arrive every morning</li>`:`<li><b>Hundreds</b> of upcoming events, big and small, updated every morning</li>`}
          <li>Plan together: <b>♥ keen</b> and <b>✓ going</b> are shared with your partner</li>
          <li>Tickets, prices and calendar invites in one tap</li>
        </ul>
        <button class="ob-how" type="button" data-go="story">How it works and what we cover ›</button>
        <button class="btn primary ob-cta" type="button" data-go="signup">Get started, it's free</button>
        <button class="btn ob-ghost" type="button" data-go="login">I already have an account</button>
      </div></div>`;
    let cov = null;
    gate(html());
    const [, c] = await Promise.all([previewEvents ? null : loadPreview(), window.SO_story ? window.SO_story.load() : null]);
    cov = c || null;
    if(!$("#gate").hidden && $(".ob-welcome")) gate(html());
  },
  async story(){
    if(window.SO_story) await window.SO_story.load();
    gate(card(`${window.SO_story ? window.SO_story.html({gate:true}) : ""}<button class="btn primary ob-cta" type="button" data-go="signup">Get started</button>`, { back: "welcome", wide: true }));
    A.track && A.track("story", null, {from:"welcome"});
  },

  signup(m){ return screens.email(m, "new"); },
  login(m){ return screens.email(m, "back"); },

  /* Step 1: email. One code works for new and existing accounts. */
  email(m, mode){
    mode = mode || "new"; const isNew = mode==="new"; const p = pending();
    const google = C.google && !window.SO_native.isNative;
    gate(card(`${isNew?dots(1):`<div class="ob-brand sm"><span class="cross">${X}</span><h1>Swiss Outings</h1></div>`}
      <h2>${isNew?(p.join?"Join your partner":"Create your free account"):"Welcome back"}</h2>
      <p class="ob-sub">${isNew?"No password needed. We'll email you a 6-digit code.":"We'll email you a 6-digit code to sign in."}</p>
      ${google?`<button class="btn ob-google" type="button" id="gBtn"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Continue with Google</button><div class="ob-or"><span>or</span></div>`:""}
      <form id="f" class="ob-form" novalidate>
        ${field("em","Email",`type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" required value="${esc(cacheGet("email")||"")}"`)}
        ${msgBox(m)}
        <button class="btn primary ob-cta" type="submit">Email me a code</button>
      </form>
      <p class="ob-foot">${isNew?`Already have an account? <a href="#" data-go="login">Sign in</a>`:`New here? <a href="#" data-go="signup">Create an account</a>`} · <a href="#" data-go="signin">Use a password</a></p>
      ${isNew?`<p class="ob-foot small">By continuing you agree to our <a href="/privacy" target="_blank" rel="noopener">privacy policy</a>.</p>`:""}`, {back:"welcome"}));
    const g=$("#gBtn"); if(g) g.onclick = async () => { busy(g,true,"Opening Google…"); A.track("auth_google"); const {error}=await sb.auth.signInWithOAuth({provider:"google", options:{redirectTo: location.origin+"/"}}); if(error){ busy(g,false); screens.email(friendly(error.message), mode); } };
    $("#em").focus();
    $("#f").onsubmit = async ev => {
      ev.preventDefault(); const email=$("#em").value.trim().toLowerCase();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return screens.email("Please check your email address.", mode);
      const typo = emailTypo(email); if(typo && !ev.target.dataset.typoOk){ ev.target.dataset.typoOk="1"; return showTypo(typo, mode); }
      cacheSet("email", email); const b=ev.target.querySelector("button[type=submit]"); busy(b,true,"Sending your code…");
      const r = await sb.auth.signInWithOtp({ email, options:{ shouldCreateUser:true, emailRedirectTo: window.SO_native.origin+"/" } });
      busy(b,false);
      if(r.error) return screens.email(friendly(r.error.message), mode);
      codeSentAt = Date.now(); A.track("auth_code_sent", null, {mode});
      screens.code(email, mode);
    };
  },

  /* Step 2: the 6-digit code from the email */
  code(email, mode, m, ok){
    email = email || cacheGet("email") || ""; mode = mode || "new";
    const mail = IG.isIOS ? `<a class="btn ob-ghost" href="message://">Open Mail</a>` : /@(gmail|googlemail)\.com$/i.test(email) ? `<a class="btn ob-ghost" href="https://mail.google.com/mail/u/0/#search/swiss+outings+code" target="_blank" rel="noopener">Open Gmail</a>` : "";
    gate(card(`${mode==="new"?dots(2):""}<h2>Check your email</h2>
      <p class="ob-sub">We sent a 6-digit code to <b>${esc(email)}</b>. Type it here.</p>
      <form id="f" class="ob-form" novalidate>
        <div class="ob-field"><label for="otp">Code</label><div class="ob-inp"><input id="otp" class="ob-otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="8" placeholder="••••••" aria-describedby="otpHelp"></div></div>
        ${msgBox(m, ok?"ok":"err")}
        <button class="btn primary ob-cta" type="submit">Continue</button>
        ${mail}
      </form>
      <p class="ob-foot" id="otpHelp">Not there? Check spam. <a href="#" id="resend">Send a new code</a> · <a href="#" id="chg">Change email</a></p>`, {back: mode==="new"?"signup":"login"}));
    const inp=$("#otp"); inp.focus();
    const submit = async () => {
      const token = inp.value.replace(/\D/g,""); if(token.length<6) return screens.code(email, mode, "The code has 6 digits. Check the email we just sent.");
      const b=$("#f button[type=submit]"); busy(b,true,"Checking…"); inp.disabled=true;
      const r = await sb.auth.verifyOtp({ email, token, type:"email" });
      if(r.error){ busy(b,false); return screens.code(email, mode, friendly(r.error.message)); }
      A.track("auth_verified", null, {mode}); start();
    };
    inp.addEventListener("input", () => { const v=inp.value.replace(/\D/g,""); if(v!==inp.value) inp.value=v; if(v.length===6 || v.length===8) submit(); });
    $("#f").onsubmit = e => { e.preventDefault(); submit(); };
    $("#chg").onclick = e => { e.preventDefault(); screens.email(null, mode); };
    const rs=$("#resend");
    const tick = () => { const left = 60 - Math.floor((Date.now()-codeSentAt)/1000); if(!document.body.contains(rs)) return; if(left>0){ rs.textContent=`Send a new code (${left}s)`; rs.classList.add("off"); setTimeout(tick,1000); } else { rs.textContent="Send a new code"; rs.classList.remove("off"); } };
    tick();
    rs.onclick = async e => { e.preventDefault(); if(rs.classList.contains("off")) return; rs.textContent="Sending…"; const {error}=await sb.auth.signInWithOtp({email, options:{shouldCreateUser:true, emailRedirectTo: window.SO_native.origin+"/"}}); if(!error) codeSentAt=Date.now(); screens.code(email, mode, error?friendly(error.message):"New code sent. Use the newest email.", !error); };
  },

  signin(m, emailPrefill){
    gate(card(`<div class="ob-brand sm"><span class="cross">${X}</span><h1>Swiss Outings</h1></div><h2>Welcome back</h2>
      <form id="f" class="ob-form" novalidate>
        ${field("em","Email",`type="email" autocomplete="email" inputmode="email" required value="${esc(emailPrefill||cacheGet("email")||"")}"`)}
        ${field("pw","Password",`type="password" autocomplete="current-password" required`, eye("pw"))}
        ${msgBox(m, /^Great|^Password|^Sent/.test(m||"")?"ok":"err")}
        <button class="btn primary ob-cta" type="submit">Sign in</button>
      </form>
      <p class="ob-foot"><a href="#" data-go="login">Email me a code instead</a> · <a href="#" data-go="reset">Forgot password?</a></p>`, {back:"login"}));
    ($("#em").value ? $("#pw") : $("#em")).focus();
    $("#f").onsubmit = async ev => {
      ev.preventDefault(); const email=$("#em").value.trim(); cacheSet("email",email);
      const b=ev.target.querySelector("button[type=submit]"); busy(b,true,"Signing in…");
      const r = await sb.auth.signInWithPassword({ email, password: $("#pw").value });
      busy(b,false);
      if(r.error) return screens.signin(friendly(r.error.message), email);
      A.track("sign_in"); start();
    };
  },

  reset(m){
    gate(card(`<h2>Reset your password</h2><p class="ob-sub">We'll email you a link to choose a new one.</p>
      <form id="f" class="ob-form">${field("em","Email",`type="email" autocomplete="email" required value="${esc(cacheGet("email")||"")}"`)}${msgBox(m)}
      <button class="btn primary ob-cta" type="submit">Email me a link</button></form>`, {back:"signin"}));
    $("#f").onsubmit = async ev => { ev.preventDefault(); const email=$("#em").value.trim(); const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo: window.SO_native.origin+"/?reset=1"}); if(error) return screens.reset(friendly(error.message)); screens.signin("Sent! Open the link in the email to choose a new password.", email); };
  },

  async newPassword(m){
    // Accounts with an authenticator app (admins) must confirm a 6-digit code before the password can change.
    let factorId=null;
    try{ const a=await sb.auth.mfa.getAuthenticatorAssuranceLevel(); if(a.data && a.data.nextLevel==="aal2" && a.data.currentLevel!=="aal2"){ const f=await sb.auth.mfa.listFactors(); const t=((f.data&&f.data.totp)||[]).find(x=>x.status==="verified"); factorId=t?t.id:null; } }catch(x){}
    gate(card(`<h2>Choose a new password</h2><form id="f" class="ob-form">${field("pw","New password",`type="password" minlength="8" required autocomplete="new-password"`, eye("pw"))}${factorId?field("mc","6-digit code from your authenticator app",`inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required placeholder="123456"`):""}${msgBox(m)}<button class="btn primary ob-cta" type="submit">Save password</button></form>`));
    $("#f").onsubmit = async ev => { ev.preventDefault(); const b=$("#f button[type=submit]"); b.disabled=true; b.textContent="Saving…";
      const pw=$("#pw").value;
      if(factorId){ const {error:me}=await sb.auth.mfa.challengeAndVerify({factorId, code:$("#mc").value.replace(/\D/g,"")}); if(me) return screens.newPassword("That code didn't work. Wait for the next code in your authenticator app and try again."); }
      const {error}=await sb.auth.updateUser({password:pw}); if(error) return screens.newPassword(friendly(error.message));
      // leave "reset mode" for good, otherwise start() would ask for a new password again
      params.delete("reset"); pwRecovery=true; history.replaceState(null,"","/"); gate(null); A.toast("Password saved. You're signed in."); start(); };
  },

  profile(m, showJoin){
    const p = pending(); const joining = !!p.join || !!showJoin;
    gate(card(`${dots(3)}<h2>${p.join?"Almost there":"What should we call you?"}</h2><p class="ob-sub">${p.join?"You'll join your partner's household and see each other's picks.":p.invite?"You were invited by a friend. Add your name and you're in.":"Just your first name. That's the last step."}</p>
      <form id="f" class="ob-form" novalidate>
        ${field("nm","Your first name",`required autocomplete="given-name" autocapitalize="words" value="${esc(cacheGet("name")||"")}"`)}
        ${joining && !p.join ? field("jc","Your partner's household code",`autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="From your partner: Settings → Invite"`) : ""}
        <label class="ob-check"><input type="checkbox" id="obWeekly" checked> <span>📬 Email me the best picks every Sunday <small>(one click to stop)</small></span></label>
        ${msgBox(m)}
        <button class="btn primary ob-cta" type="submit">Show me events</button>
      </form>
      <p class="ob-foot">${p.join?"":joining?`<a href="#" id="obNew">I'm not joining anyone</a> · `:`Partner already on Swiss Outings? <a href="#" id="obJoin">Join their household</a> · `}<a href="#" id="obOut">Sign out</a></p>`));
    $("#obOut").onclick = async e => { e.preventDefault(); await sb.auth.signOut(); cacheSet("pending",null); location.href="/"; };
    const j=$("#obJoin"); if(j) j.onclick = e => { e.preventDefault(); cacheSet("name",$("#nm").value.trim()); screens.profile(null,true); };
    const n=$("#obNew"); if(n) n.onclick = e => { e.preventDefault(); cacheSet("name",$("#nm").value.trim()); screens.profile(null,false); };
    $("#nm").focus();
    $("#f").onsubmit = async ev => {
      ev.preventDefault(); const name=$("#nm").value.trim(); if(!name) return screens.profile("Please add your first name.", joining);
      cacheSet("name", name);
      const code = p.join || ($("#jc") && $("#jc").value.trim());
      if(joining && !code) return screens.profile("Add your partner's household code, or tap “I'm not joining anyone”.", true);
      const b=ev.target.querySelector("button[type=submit]"); busy(b,true,"Setting you up…");
      let r = joining ? await sb.rpc("join_household",{p_code:code, p_name:name})
                      : await sb.rpc("create_household",{p_household_name:name+"'s household", p_name:name, p_invite:p.invite||null});
      if(!joining && r.error && /invite/i.test(r.error.message) && p.invite){ cacheSet("pending",null); r = await sb.rpc("create_household",{p_household_name:name+"'s household", p_name:name, p_invite:null}); }
      busy(b,false);
      if(joining && (r.error || !r.data)){
        if(p.join){ cacheSet("pending",null); return screens.profile("That partner link has expired or was mistyped. Ask your partner to send it again, or continue on your own and join later from Settings.", false); }
        return screens.profile("We couldn't find that household code. Check it with your partner (Settings → Invite).", true);
      }
      if(r.error) return screens.profile(friendly(r.error.message), joining);
      A.track("sign_up", null, {joined: joining ? "partner" : (p.invite ? "friend-invite" : "new")});
      try{ const {data:{user}}=await sb.auth.getUser(); const on=!!($("#obWeekly")&&$("#obWeekly").checked); if(user) await sb.from("email_prefs").upsert({user_id:user.id, weekly:on, updated_at:new Date().toISOString()}); A.track("newsletter", null, {on, from:"signup"}); }catch(x){}
      cacheSet("pending", null); history.replaceState(null,"","/"+(cacheGet("openEvent")?"?e="+encodeURIComponent(cacheGet("openEvent")):""));
      cacheSet("justJoined", 1);
      start();
    };
  },

  install(){
    gate(card(`${dots(3)}<h2>Put it on your home screen</h2><p class="ob-sub">Our App Store app is on its way. Until then, add Swiss Outings to your home screen: it opens full-screen, just like an app.</p>
      ${IG.stepsHTML()}
      <button class="btn primary ob-cta" type="button" id="obDone">${IG.platform()==="desktop"?"Continue to the app":"Done, show me events"}</button>
      <p class="ob-foot"><a href="#" id="obLater">I'll do it later</a> · You can always find this in Settings.</p>`, {wide:true}) + IG.pointer());
    IG.wire($("#gate"));
    const done = () => { cacheSet("needsInstall", null); gate(null); document.querySelector(".ig-pointer")?.remove(); A.toast("Welcome"+(cacheGet("name")?", "+cacheGet("name"):"")+"! Tap ♥ on anything you like."); setTimeout(A.maybeShowTips, 2500); };
    $("#obDone").onclick = done; $("#obLater").onclick = e => { e.preventDefault(); done(); };
  }
};

let codeSentAt = 0;
const DOMAINS=["gmail.com","icloud.com","hotmail.com","outlook.com","yahoo.com","bluewin.ch","gmx.ch","gmx.net","sunrise.ch","me.com","proton.me","protonmail.com","hispeed.ch","live.com","web.de"];
function lev(a,b){ const d=Array.from({length:a.length+1},(_,i)=>[i]); for(let j=1;j<=b.length;j++) d[0][j]=j; for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); return d[a.length][b.length]; }
function emailTypo(email){ const [u,dom0]=email.split("@"); if(!dom0) return null; const fixed=dom0.replace(/\.(con|cmo|cm|comm|coom|ocm|vom|xom|om|cpm)$/,".com").replace(/\.(chh|cj|hc)$/,".ch"); if(fixed!==dom0) return u+"@"+fixed; const dom=dom0; if(DOMAINS.includes(dom)) return null; let best=null; for(const d of DOMAINS){ const k=lev(dom,d); if(k>0 && k<=2 && (!best||k<best.k)) best={k,d}; } return best ? u+"@"+best.d : null; }
function showTypo(sugg, mode){ const box=document.createElement("p"); box.className="ob-msg ok"; box.setAttribute("role","alert"); box.innerHTML=`Did you mean <a href="#" id="tyY"><b>${esc(sugg)}</b></a>? If not, tap “Email me a code” again.`; const old=$("#f .ob-msg"); if(old) old.remove(); $("#f button[type=submit]").before(box); $("#tyY").onclick=e=>{ e.preventDefault(); $("#em").value=sugg; $("#f").dataset.typoOk="1"; $("#f").requestSubmit(); }; }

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
    if(params.get("confirmed")) return screens.login("Your email is confirmed. Get a code to sign in.");
    return (p.invite||p.join) ? screens.welcome() : (cacheGet("email") ? screens.login() : screens.welcome());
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
  if(cacheGet("justJoined")){ cacheSet("justJoined", null); try{ localStorage.removeItem("so.igDismissed"); }catch(x){} setTimeout(()=>A.toast("Welcome"+(cacheGet("name")?", "+cacheGet("name"):"")+"! Tap ♥ on anything you like."), 600); }
  const cached=cacheGet("events"); if(cached && !S.events.length){ S.events=cached; S.loaded=true; A.render(); }
  try{
    await Promise.all([loadEvents(), loadConfig()]);
    await adminImports();
    await Promise.all([loadPicks(), loadHidden(), A.loadHidePrefs(), A.loadOutdoor(), A.loadOPicks(), window.SO_planner ? window.SO_planner.loadTrips() : null, A.loadEmailPrefs()]);
  }catch(e){ console.error(e); if(!S.events.length){ S.dbFailed=true; } }
  S.loaded = true;
  setSubline();
  A.render();
  realtime();
  A.track("app_open", null, {installed: IG.isStandalone(), platform: IG.platform()});
  if(params.get("cal")){ A.toast(params.get("cal")==="connected" ? "Calendar connected. Tap “When can we go?” on any event." : "Couldn't connect the calendar. Please try again."); history.replaceState(null,"","/"); }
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
