import { track } from "./track.js";
// Tiki Tours Christmas Eve Contest: register once (name + email), every finished day posts its score.
// Ranking: the total of your best score on each of the 18 days. Server: the tournaments site on Lovable.
export const API = "https://captain-eddie-tournaments.lovable.app/api/public/tiki";
export const BOARD_URL = "https://captain-eddie-tournaments.lovable.app/tiki";
export const PRIZE = "a Tiki Tours gift certificate for a 2-hour pontoon tour for 6";
const K = "tiki24_contest_v1";

function st() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
function put(o) { try { localStorage.setItem(K, JSON.stringify(Object.assign(st(), o))); } catch (e) {} }

export function deviceId() {
  let s = st();
  if (!s.device) { s.device = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); put({ device: s.device }); }
  return s.device;
}
export function entrant() { const s = st(); return s.name ? { name: s.name } : null; }

async function post(path, body) {
  const r = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw Object.assign(new Error(j.error || ("HTTP " + r.status)), { status: r.status, body: j });
  return j;
}

export async function register(name, email) {
  const j = await post("/register", { device_id: deviceId(), name, email });
  put({ name: j.name || name });
  // send any scores saved before signing up, in the background (the board takes one per 5 seconds)
  const q = st().pending || {};
  (async () => { for (const d in q) { try { await submit(+d, q[d], true); } catch (e) {} await new Promise(r => setTimeout(r, 5500)); } })();
  return j;
}

export async function submit(day, res, quiet) {
  const s = st();
  if (!s.name) { // remember the best score per day until they sign up
    const q = s.pending || {};
    if (!q[day] || q[day].score < res.score) q[day] = res;
    put({ pending: q });
    return null;
  }
  try {
    const j = await post("/score", { device_id: deviceId(), day, score: res.score, stars: res.stars,
      stats: { delivered: res.delivered, targets: res.targets, time_left: Math.max(0, res.tl), coins: res.coins } });
    const q = st().pending || {}; delete q[day]; put({ pending: q });
    return j;
  } catch (e) {
    if (e.message !== "contest_closed") { // keep it and try again later (offline, or too quick after the last one)
      const q = st().pending || {};
      if (!q[day] || q[day].score < res.score) q[day] = res;
      put({ pending: q });
    }
    throw e;
  }
}

// retry scores that didn't make it (called from the calendar)
export async function flushPending() {
  if (!st().name) return;
  const q = st().pending || {};
  for (const d in q) { try { await submit(+d, q[d], true); } catch (e) { return; } await new Promise(r => setTimeout(r, 5500)); }
}

export async function board() {
  const r = await fetch(API + "/leaderboard?device_id=" + encodeURIComponent(deviceId()));
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}

// A plain HTML form over the game (Phaser has no text inputs)
export function signupForm(onDone, lead) {
  if (document.getElementById("tiki-form")) return;
  track("signup_shown");
  const s = st();
  const wrap = document.createElement("div");
  wrap.id = "tiki-form";
  wrap.innerHTML = `
  <style>
    #tiki-form{position:fixed;inset:0;z-index:20;background:rgba(6,25,34,.72);display:flex;align-items:center;justify-content:center;font-family:Nunito,sans-serif}
    #tiki-form .card{background:#fff4d6;border:6px solid #d9a441;border-radius:22px;max-width:440px;width:92%;padding:20px 22px;box-shadow:0 10px 0 rgba(0,0,0,.25);max-height:94vh;overflow:auto}
    #tiki-form h2{font-family:Lilita,sans-serif;color:#c0392b;margin:0 0 4px;font-size:26px;text-align:center;letter-spacing:.5px}
    #tiki-form p{margin:6px 0;color:#20323d;font-weight:700;font-size:14px;line-height:1.35}
    #tiki-form label{display:block;font-weight:800;color:#1f7f99;font-size:13px;margin-top:10px}
    #tiki-form input[type=text],#tiki-form input[type=email]{width:100%;box-sizing:border-box;font:800 17px Nunito,sans-serif;padding:10px 12px;border:3px solid #d9a441;border-radius:12px;background:#fff}
    #tiki-form .row{display:flex;gap:8px;align-items:flex-start;margin-top:10px;font-size:12.5px;font-weight:700;color:#3b4c57}
    #tiki-form .btns{display:flex;gap:10px;margin-top:14px}
    #tiki-form button{flex:1;font:22px Lilita,sans-serif;color:#fff;border:0;border-radius:14px;padding:12px;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.25)}
    #tiki-form .go{background:#2f9e5b} #tiki-form .no{background:#6b7a86}
    #tiki-form .err{color:#c0392b;font-weight:800;min-height:18px;font-size:13px;margin-top:6px}
  </style>
  <div class="card">
    <h2>WIN A 2-HOUR PONTOON TOUR FOR 6!</h2>
    ${lead ? `<p style="text-align:center;color:#2f9e5b;font-size:16px">${lead}</p>` : ""}
    <p>The <b>Tiki Tours Christmas Eve Contest</b>: your total is your best score on each day added together. Highest total when entries close on <b>Christmas Eve at 11:59 PM ET</b> wins ${PRIZE} in Surf City, NC.</p>
    <p style="color:#1f7f99;font-size:13px">Played before? Use the same email and your scores stay together.</p>
    <label>Player name (shown on the leaderboard)</label>
    <input type="text" id="tf-name" maxlength="20" placeholder="CaptainJess" value="${(s.name || "").replace(/"/g, "")}">
    <label>Email (private: only used to contact the winner)</label>
    <input type="email" id="tf-email" maxlength="120" placeholder="you@example.com">
    <div class="row"><input type="checkbox" id="tf-ok"><span>I'm 18+ (or have a parent's OK), I agree to the <a href="rules.html" target="_blank" style="color:#1f7f99">Official Rules</a>, and Tiki Tours may email me if I win. One entry per person. No purchase necessary.</span></div>
    <div class="err" id="tf-err"></div>
    <div class="btns"><button class="no" id="tf-no">LATER</button><button class="go" id="tf-go">ENTER!</button></div>
  </div>`;
  document.body.appendChild(wrap);
  const close = (ok) => { wrap.remove(); onDone && onDone(ok); };
  wrap.querySelector("#tf-no").onclick = () => close(false);
  wrap.querySelector("#tf-go").onclick = async () => {
    const name = wrap.querySelector("#tf-name").value.trim(), email = wrap.querySelector("#tf-email").value.trim();
    const err = wrap.querySelector("#tf-err");
    if (name.length < 2) return err.textContent = "Pick a player name (2-20 letters).";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err.textContent = "That email doesn't look right.";
    if (!wrap.querySelector("#tf-ok").checked) return err.textContent = "Please tick the box to enter.";
    err.style.color = "#1f7f99"; err.textContent = "Entering...";
    try { await register(name, email); track("signup_done"); close(true); }
    catch (e) { err.style.color = "#c0392b"; err.textContent = e.message === "contest_closed" ? "The contest has closed. Merry Christmas!" : "Couldn't reach the contest server. Check your connection and try again."; }
  };
  for (const el of wrap.querySelectorAll("input")) el.addEventListener("keydown", (e) => e.stopPropagation());
}
