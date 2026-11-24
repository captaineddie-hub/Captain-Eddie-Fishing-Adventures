// Progress kept in localStorage: best score/stars per day, ornaments, challenges, daily streak.
const KEY = "tiki24_save_v1";

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
}
let S = Object.assign({ days: {}, streak: 0, lastPlay: "", seenIntro: false }, load());

export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
export function state() { return S; }
export function dayRec(d) { return S.days[d] || { stars: 0, best: 0, orn: false, chal: false, plays: 0 }; }

export const SHARE_BONUS = 500;
// sharing a day's result once earns that day a bonus, added to every finished run of that day
export function markShared(d) {
  const r = dayRec(d);
  if (r.shared) return false;
  r.shared = true; r.best = (r.best || 0) + SHARE_BONUS; S.days[d] = r; save();
  return true;
}
export function record(d, res) {
  const r = dayRec(d);
  r.plays = (r.plays || 0) + 1;
  const newBest = res.score > r.best;
  r.best = Math.max(r.best, res.score);
  r.stars = Math.max(r.stars, res.stars);
  r.orn = r.orn || res.orn;
  r.chal = r.chal || res.chal;
  S.days[d] = r;
  touchStreak();
  save();
  return newBest;
}

// Eastern time "today" (the calendar is Topsail's)
export function today() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date());
  const o = {}; parts.forEach(p => o[p.type] = +p.value || p.value);
  return { y: +o.year, m: +o.month, d: +o.day };
}
function ymd(t) { return `${t.y}-${String(t.m).padStart(2, "0")}-${String(t.d).padStart(2, "0")}`; }

// what the streak will be once today's run is recorded (played yesterday -> +1, today already -> same, else 1)
export function streakNow() {
  const t = today(), key = ymd(t);
  if (S.lastPlay === key) return S.streak || 1;
  const y = new Date(Date.UTC(t.y, t.m - 1, t.d - 1));
  const yKey = ymd({ y: y.getUTCFullYear(), m: y.getUTCMonth() + 1, d: y.getUTCDate() });
  return S.lastPlay === yKey ? (S.streak || 0) + 1 : 1;
}
export const STREAK_BONUS = 250, STREAK_CAP = 10;
function touchStreak() {
  const t = today(), key = ymd(t);
  if (S.lastPlay === key) return;
  const y = new Date(Date.UTC(t.y, t.m - 1, t.d - 1));
  const yKey = ymd({ y: y.getUTCFullYear(), m: y.getUTCMonth() + 1, d: y.getUTCDate() });
  S.streak = S.lastPlay === yKey ? (S.streak || 0) + 1 : 1;
  S.lastPlay = key;
}

// Day 1 opens Dec 7 and one more each day through Christmas Eve (Day 18)
export const DEC_OF = (d) => d + 6;
export function isOpen(d) {
  if (new URLSearchParams(location.search).has("all")) return true;
  const t = today();
  if (t.m === 12) return DEC_OF(d) <= t.d;
  if (t.m === 1) return true;            // after Christmas the whole challenge stays open into January
  return d <= 1;                         // off-season preview
}
export function todayDay() { const t = today(); return t.m === 12 && t.d >= 7 && t.d <= 24 ? t.d - 6 : 0; }
export function totals() {
  let stars = 0, orns = 0, chals = 0;
  for (const k in S.days) { stars += S.days[k].stars || 0; orns += S.days[k].orn ? 1 : 0; chals += S.days[k].chal ? 1 : 0; }
  return { stars, orns, chals, streak: S.streak || 0 };
}
