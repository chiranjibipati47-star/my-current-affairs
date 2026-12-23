"use strict";
const TOPICS = { odisha: "Odisha news", "odisha-schemes": "Odisha government schemes", national: "National news",
  "central-schemes": "Central schemes", international: "International news and summits", appointments: "Appointments",
  awards: "Awards", sports: "Sports", books: "Books and authors", science: "Science, space and defence",
  environment: "Environment", economy: "Economy and reports", days: "Important days", obituaries: "Obituaries" };
const KEY = "my-current-affairs:progress", KEEP = "my-current-affairs:previous", BROKEN = "my-current-affairs:unreadable";
const $ = s => document.querySelector(s), S = window.SRS;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const today = () => S.fmt(new Date());
const nice = (d, o) => S.parse(d).toLocaleDateString("en-IN", o || { day: "numeric", month: "long", year: "numeric" });
const monthName = m => nice(m + "-01", { month: "long", year: "numeric" });
const n = (x, w) => x + " " + w + (x === 1 ? "" : "s");
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = { cards: svg('<rect x="8" y="4" width="11" height="14" rx="2"/><path d="M5 8v10a2 2 0 002 2h8"/>'), flag: svg('<path d="M6 21V4h11l-2 4 2 4H6"/>'),
  star: svg('<path d="M12 4l2.4 5 5.6.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"/>'), talk: svg('<path d="M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'), next: svg('<path d="M9 5l7 7-7 7"/>'), down: svg('<path d="M6 9l6 6 6-6"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'), mark: svg('<path d="M7 4h10v16l-5-4-5 4z"/>'), undo: svg('<path d="M9 7L4 12l5 5M4 12h10a5 5 0 010 8h-2"/>'),
  home: svg('<path d="M4 11l8-7 8 7v9H4z"/>'), search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  gear: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>') };

/* ---------- saved progress ---------- */
const fresh = () => ({ app: "my-current-affairs", v: 1, cards: {}, settings: { exam: "2027-07-01", fresh: 20, theme: "auto", t: 0 }, backup: null });
const valid = d => d && d.app === "my-current-affairs" && d.cards && typeof d.cards === "object" && !Array.isArray(d.cards) && d.settings;
function clean(d) {               // fill anything missing, ignore anything damaged
  const o = fresh(); o.backup = d.backup || null;
  Object.assign(o.settings, d.settings);
  if (!/^\d{4}-\d\d-\d\d$/.test(o.settings.exam)) o.settings.exam = "2027-07-01";
  for (const id in d.cards) {
    const r = d.cards[id];
    if (!/^[\w-]+$/.test(id) || !r || typeof r !== "object") continue;
    const okStudy = /^\d{4}-\d\d-\d\d$/.test(r.last) && /^\d{4}-\d\d-\d\d$/.test(r.due) && isFinite(r.ivl) && isFinite(r.ease);
    const c = okStudy ? { ivl: +r.ivl, ease: +r.ease, due: r.due, last: r.last, rating: +r.rating || 3, reps: +r.reps || 1, lapses: +r.lapses || 0, t: +r.t || 0 } : {};
    if (r.bt) { c.b = !!r.b; c.bt = +r.bt; }
    if (okStudy || r.bt) o.cards[id] = c;
  }
  return o;
}
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); if (!raw) return fresh(); const d = JSON.parse(raw); if (valid(d)) return clean(d); } catch (e) {}
  try { if (raw) localStorage.setItem(BROKEN, raw); } catch (e) {}
  return fresh();
}
let P = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(P)); }
  catch (e) { toast("Could not save. Free some space on this device."); }
}
const rec = id => P.cards[id];
const exam = () => P.settings.exam;

/* ---------- cards ---------- */
let MONTHS = [], CARDS = [], QUICK = {}, SAMPLE = {};
async function getData() {
  MONTHS = (await (await fetch("data/index.json")).json()).months;
  const all = await Promise.all(MONTHS.map(async m => (await fetch(`data/${m}.json`)).json()));
  all.forEach(d => { d.cards.forEach(c => c.month = d.month); QUICK[d.month] = d.quick; SAMPLE[d.month] = d.sample; });
  CARDS = all.flatMap(d => d.cards);
}
const pick = f => CARDS.filter(c => (!f.m || c.month === f.m) && (!f.t || c.topic === f.t) &&
  (f.only !== "weak" || S.isWeak(rec(c.id))) && (f.only !== "saved" || rec(c.id)?.b));
function stat(cs) {
  const d = today(); let due = 0, seen = 0, strong = 0;
  for (const c of cs) { const r = rec(c.id); if (r?.last) seen++; if (S.isDue(r, d, exam())) due++; if (S.isStrong(r)) strong++; }
  return { all: cs.length, due, seen, strong, fresh: cs.length - seen };
}
const link = f => "#/study?" + new URLSearchParams(Object.entries(f).filter(x => x[1]));

/* ---------- small parts ---------- */
const bar = s => {
  const a = s.all || 1, up = x => x ? Math.max(1, Math.round(40 * x / a)) : 0, st = up(s.strong), sn = Math.max(st, up(s.seen));
  return `<div class="bar" role="img" aria-label="${s.strong} strong, ${s.seen - s.strong} learning, ${s.fresh} new">${Array.from({ length: 40 }, (_, i) => `<i${i < st ? ' class="s"' : i < sn ? ' class="l"' : ""}></i>`).join("")}</div>`;
};
const pill = k => k ? `<span class="pill num">${k} due</span>` : "";
const top = (href, right = "") => `<div class="top"><a class="ic" href="${href}" aria-label="Back">${I.back}</a><span style="flex:1"></span>${right}</div>`;
const more = c => `<p>${esc(c.more)}</p><div class="src"><ul>${c.sources.map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.n)}</a>${s.d ? `, ${nice(s.d)}` : ""}</li>`).join("")}</ul>Event date: ${nice(c.date)}<br>Checked: ${nice(c.checked)}</div>`;
const markBtn = c => { const on = !!rec(c.id)?.b; return `<button class="ic ${on ? "on" : ""}" data-act="mark" data-id="${c.id}" aria-pressed="${on}" aria-label="Bookmark">${I.mark}</button>`; };
const cardList = cs => `<div class="list">${cs.map(c => `<details><summary><span>${esc(c.q)}</span>${I.down}</summary><div class="body"><div style="display:flex;align-items:center;justify-content:space-between"><span class="ans">${esc(c.a)}</span>${markBtn(c)}</div>${more(c)}</div></details>`).join("")}</div>`;
const studyBtn = (f, cs, label = "Study") => { const s = stat(cs); return `<a class="btn" href="${link(f)}">${label}${s.due ? `, ${s.due} due` : ""}</a>`; };

/* ---------- pages ---------- */
const V = {};
V.home = () => {
  const s = stat(CARDS), d = S.diff(today(), exam()), nw = Math.min(s.fresh, P.settings.fresh), two = x => String(x).padStart(2, "0");
  const a = Math.max(1, Math.ceil(s.fresh / Math.max(1, d - 1)));
  const tip = d <= 0 ? "The exam date has passed. Change it in Settings." : s.fresh ? `${n(a, "new card")} a day will cover these before the exam` : s.due ? `${n(s.due, "review")} left for today` : "All done for today. Well done!";
  const cell = (i, l, t, w = "") => `<div class="${w}"><span class="dot">${i}</span><span><span class="lab">${l}</span><strong class="num">${t}</strong></span></div>`;
  return `<header class="band"><span class="badge" aria-hidden="true">${I.cards}</span><h1>FLASHYY</h1><span class="date"><b class="num">${two(new Date().getDate())}</b>${nice(today(), { month: "short" }).toUpperCase()}</span></header>
  <div class="cols"><div><section class="hero"><p class="lab">TODAY'S CARDS</p><div class="count"><div><b>${two(s.due)}</b><span class="lab">REVIEW</span></div><i></i><div><b>${two(nw)}</b><span class="lab">NEW</span></div></div>
  ${bar(s)}<div class="ends num"><div><span class="lab">STUDIED</span><strong>${n(s.seen, "card")}</strong></div><div><span class="lab">LEFT</span><strong>${n(s.fresh, "card")}</strong></div></div>
  <div class="cells">${cell(I.flag, "EXAM", d > 0 ? n(d, "day") : "Over")}${cell(I.star, "STRONG", `${s.strong} of ${s.all}`)}${cell(I.talk, "TODAY", tip, "w")}</div>
  <a class="btn" href="${link({})}">Study everything mixed</a></section>
  ${s.seen ? "" : '<a class="help" href="#/settings/help">New here? See how it works</a>'}
  ${MONTHS.length ? `<a class="panel" href="#/m/${MONTHS[0]}/quick"><span class="g"><span class="lab">QUICK READ</span><strong>${monthName(MONTHS[0])} on one page</strong></span><span class="pg" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></a>` : ""}
  </div><div>
  <h2>Months</h2><div class="months">${MONTHS.map(m => { const x = stat(pick({ m })); return `<a class="month" href="#/m/${m}"><div class="hd">${monthName(m)}${pill(x.due)}</div>${bar(x)}<div class="small num">${x.seen} of ${x.all} studied, ${x.strong} strong</div></a>`; }).join("")}</div>
  <h2>Topics, all months</h2><div class="list">${Object.keys(TOPICS).map(t => { const c = pick({ t }); if (!c.length) return ""; const x = stat(c); return `<a class="item" href="${link({ t })}"><span class="g">${TOPICS[t]}</span>${pill(x.due)}<span class="small num">${x.all}</span>${I.next}</a>`; }).join("")}</div></div></div>`;
};
V.m = (m, t) => {
  if (!MONTHS.includes(m)) return V.home();
  if (t === "quick") return `${top("#/m/" + m)}<h1>Quick read</h1><p class="sub">${monthName(m)}</p><div class="quick" style="margin-top:16px">${QUICK[m].map(s => `<section><h2>${TOPICS[s.topic]}</h2><ul>${s.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul></section>`).join("")}</div>`;
  if (t && TOPICS[t]) { const cs = pick({ m, t }); return `${top("#/m/" + m)}<h1>${TOPICS[t]}</h1><p class="sub num">${monthName(m)}, ${n(cs.length, "card")}</p><div style="margin:18px 0">${studyBtn({ m, t }, cs)}</div>${cardList(cs)}`; }
  const s = stat(pick({ m }));
  return `${top("#/")}<h1>${monthName(m)}</h1>${SAMPLE[m] ? '<p class="sub">Sample cards</p>' : ""}${bar(s)}<p class="small num">${s.strong} strong, ${s.seen - s.strong} learning, ${s.fresh} new</p>
  <div class="row2" style="margin-top:18px">${studyBtn({ m }, pick({ m }), "Study")}<a class="btn alt" href="#/m/${m}/quick">Quick read</a></div>
  <h2>Topics</h2><div class="list">${Object.keys(TOPICS).map(t => { const c = pick({ m, t }); if (!c.length) return ""; const x = stat(c); return `<a class="item" href="#/m/${m}/${t}"><span class="g">${TOPICS[t]}</span>${pill(x.due)}<span class="small num">${x.seen}/${x.all}</span>${I.next}</a>`; }).join("")}</div>`;
};
let query = "";
const results = () => {
  const w = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!w.length) return `<p class="empty">Type a name, place or scheme.</p>`;
  const r = CARDS.filter(c => { const s = [c.q, c.a, c.more, TOPICS[c.topic], monthName(c.month)].join(" ").toLowerCase(); return w.every(x => s.includes(x)); });
  return r.length ? `<p class="small num" style="margin-bottom:10px">${n(r.length, "card")}</p>${cardList(r)}` : `<p class="empty">No card found. Try a shorter word.</p>`;
};
V.search = () => `<h1>Search</h1><input class="search" id="q" type="search" placeholder="Search cards" aria-label="Search cards" autocomplete="off" value="${esc(query)}"><div id="res">${results()}</div>`;
V.saved = () => {
  const w = pick({ only: "weak" }), b = pick({ only: "saved" });
  return `<h1>Weak and saved</h1><h2>Weak cards</h2>${w.length ? `<div style="margin-bottom:12px">${studyBtn({ only: "weak" }, w, "Study weak cards")}</div>${cardList(w)}` : '<p class="empty">Cards you mark Again or Hard come here. They leave when you mark them Good.</p>'}
  <h2>Bookmarks</h2>${b.length ? `<div style="margin-bottom:12px">${studyBtn({ only: "saved" }, b, "Study bookmarks")}</div>${cardList(b)}` : '<p class="empty">Tap the bookmark on any card to keep it here.</p>'}`;
};
V.settings = () => {
  const s = P.settings, opt = (v, l, c) => `<option value="${v}" ${String(c) === String(v) ? "selected" : ""}>${l}</option>`;
  return `<h1>Settings</h1><h2>Study</h2><div class="list">
  <label class="field"><span>First day of my exam</span><input type="date" id="exam" value="${s.exam}"></label>
  <label class="field"><span>New cards in one session</span><select id="fresh">${opt(10, "10", s.fresh)}${opt(20, "20", s.fresh)}${opt(40, "40", s.fresh)}${opt(9999, "All", s.fresh)}</select></label>
  <label class="field"><span>Look</span><select id="theme">${opt("auto", "Same as device", s.theme)}${opt("light", "Light", s.theme)}${opt("dark", "Dark", s.theme)}</select></label></div>
  <p class="small gap">No card is scheduled later than ${nice(S.lastDay(s.exam))}, the day before your exam.</p>
  <h2>My progress</h2><p class="small">Progress is saved only on this device. ${P.backup ? `Last backup: ${nice(P.backup)}.` : "No backup yet."}</p>
  <div class="row2"><button class="btn" data-act="backup">Backup</button><button class="btn alt" data-act="restore">Restore</button></div><input type="file" id="file" hidden>
  <p class="small gap">Restore joins the backup with this device. For each card, the newer study is kept. Use it to move progress between your phone and iPad.</p>
  <h2 id="help">How it works</h2><ol class="list steps"><li>Read the question and say the answer in your mind.</li><li>Tap the card to see the answer. Tap More for details and sources.</li><li>Tap Again if you forgot, Hard if it was difficult, Good if you knew it, Easy if it was very simple.</li><li>The app brings the card back at the right time. Come back each day and finish the Review cards first.</li></ol>
  <h2>About the cards</h2><p class="small num">${n(CARDS.length, "card")} in ${n(MONTHS.length, "month")}. Sources and dates are under More on every card.</p>`;
};

/* ---------- study ---------- */
let T = null;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function start(f, everything) {
  const d = today(), cs = pick(f);
  let q;
  if (everything || f.only) q = shuffle(cs.slice());
  else q = shuffle(cs.filter(c => S.isDue(rec(c.id), d, exam()))).concat(shuffle(cs.filter(c => !rec(c.id)?.last)).slice(0, P.settings.fresh));
  T = { f, q: q.map(c => c.id), done: 0, total: q.length, open: false, more: false, again: 0, past: [] };
}
const homeOf = f => f.m && f.t ? `#/m/${f.m}/${f.t}` : f.m ? "#/m/" + f.m : f.only ? "#/saved" : "#/";
const inDays = k => k <= 0 ? "today" : k === 1 ? "1 day" : k < 60 ? k + " days" : Math.round(k / 30) + " months";
V.study = () => {
  const back = homeOf(T.f), c = CARDS.find(x => x.id === T.q[0]);
  const undo = T.past.length ? `<button class="ic" data-act="undo" aria-label="Undo last answer">${I.undo}</button>` : "";
  if (!c) {
    const left = pick(T.f);
    return `<div class="top"><a class="ic" href="${back}" aria-label="Close">${I.close}</a><span style="flex:1"></span>${undo}</div><div style="margin:auto 0;text-align:center"><h1>${T.total ? "Session finished" : "Nothing due here"}</h1><p class="sub num">${T.total ? `${n(T.total, "card")} studied. You pressed Again ${n(T.again, "time")}.` : "You are up to date with these cards."}</p></div>
    <div><a class="btn" href="${back}">Done</a>${left.length ? `<button class="btn alt gap" data-act="extra">Study all ${left.length} again</button>` : ""}</div>`;
  }
  const r = rec(c.id), d = today();
  const when = k => inDays(S.diff(d, S.rate(r, k, d, exam(), 0).due));
  return `<div class="top"><a class="ic" href="${back}" aria-label="Close">${I.close}</a><div class="prog" role="img" aria-label="${T.done} of ${T.total} finished"><i style="width:${100 * T.done / T.total}%"></i></div><span class="small num" style="min-width:52px;text-align:right">${T.done}/${T.total}</span>${undo}${markBtn(c)}</div>
  <section class="face" data-act="flip"><span class="tag">${TOPICS[c.topic]}, ${monthName(c.month)}</span><div class="mid"><p class="q">${esc(c.q)}</p>
  <div aria-live="polite">${T.open ? `<p class="a">${esc(c.a)}</p><div class="more" data-act="none">${T.more ? more(c) : '<button class="chip" data-act="more">More</button>'}</div>` : ""}</div></div></section>
  ${T.open ? `<div class="rates">${["Again", "Hard", "Good", "Easy"].map((w, i) => `<button class="r${i + 1}" data-act="rate" data-r="${i + 1}">${w}<small class="num">${when(i + 1)}</small></button>`).join("")}</div>` : '<button class="btn" data-act="flip" style="min-height:62px">Show answer</button>'}
  <p class="keys">${T.open ? "Keys 1 to 4 also work" : "The space bar also works"}</p>`;
};
let lastRate = 0;
function rate(k) {
  if (Date.now() - lastRate < 250) return;          // stops a double tap from rating two cards
  lastRate = Date.now();
  const id = T.q[0], old = rec(id);
  T.past.push({ id, old: old && { ...old }, q: T.q.slice(), done: T.done, again: T.again });
  P.cards[id] = S.rate(old, k, today(), exam(), Date.now());
  save(); T.q.shift();
  if (k === 1) { T.again++; T.q.splice(Math.min(5, T.q.length), 0, id); } else T.done++;
  T.open = T.more = false; draw(true);
}
function undo() {
  const u = T.past.pop(); if (!u) return;
  const cur = rec(u.id) || {}, o = { ...(u.old || {}) };
  delete o.b; delete o.bt; if (cur.bt) { o.b = cur.b; o.bt = cur.bt; }   // keep bookmark changes
  if (Object.keys(o).length) P.cards[u.id] = o; else delete P.cards[u.id];
  Object.assign(T, { q: u.q, done: u.done, again: u.again, open: true, more: false }); save(); draw(true);
}

/* ---------- drawing and moving between pages ---------- */
function route() {
  const [p, qs] = (location.hash.slice(2) || "").split("?"), a = p.split("/").filter(Boolean);
  return { page: V[a[0]] ? a[0] : "home", args: a.slice(1), f: Object.fromEntries(new URLSearchParams(qs || "")) };
}
function draw(keep) {
  const r = route(), y = scrollY;
  if (r.page === "study" && !keep) start(r.f);
  document.body.className = r.page;
  $("#view").innerHTML = V[r.page](...r.args);
  const cur = r.page === "m" ? "home" : r.page;
  $("#tabs").innerHTML = [["home", "", "Home", I.home], ["search", "search", "Search", I.search], ["saved", "saved", "Saved", I.mark], ["settings", "settings", "Settings", I.gear]]
    .map(([k, h, l, i]) => `<a href="#/${h}" ${k === cur ? 'aria-current="page"' : ""}>${i}${l}</a>`).join("");
  scrollTo(0, keep && r.page !== "study" ? y : 0);
  if (!keep && r.args[0] === "help") $("#help").scrollIntoView();
}
function look() {
  const t = P.settings.theme, dark = t === "dark" || (t === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("meta[name=theme-color]").content = dark ? "#232520" : "#DEDACF";
}
let tt;
function toast(msg, label, fn) {
  const el = $("#toast"); clearTimeout(tt);
  el.innerHTML = `<span>${esc(msg)}</span>${label ? `<button>${esc(label)}</button>` : ""}`; el.classList.add("show");
  if (label) el.lastChild.onclick = () => { el.classList.remove("show"); fn(); };
  else tt = setTimeout(() => el.classList.remove("show"), 3500);
}

/* ---------- backup and restore ---------- */
async function backup() {
  const old = P.backup; P.backup = today();
  const name = `flashyy-backup-${today()}.json`, text = JSON.stringify(P);
  const file = new File([text], name, { type: "application/json" });
  const touchApple = /iPad|iPhone/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  try {
    if (touchApple && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
    else {
      const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name;
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    }
    save(); draw(true); toast("Backup file made");
  } catch (e) { P.backup = old; if (e.name !== "AbortError") toast("Backup did not work. Please try again."); }
}
async function restore(file) {
  let d; try { d = JSON.parse(await file.text()); } catch (e) {}
  if (!valid(d)) return toast("This is not a backup file from this app. Nothing was changed.");
  const b = clean(d), k = Object.values(b.cards).filter(r => r.last).length;
  if (!confirm(`Add this backup to this device? It has ${n(k, "studied card")}.`)) return;
  try { localStorage.setItem(KEEP, JSON.stringify(P)); } catch (e) {}
  P = S.merge(P, b); save(); look(); draw(true); toast("Progress restored");
}

/* ---------- taps and keys ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  if (e.target.closest("a") && el.dataset.act !== "flip") return;
  const a = el.dataset.act;
  if (a === "flip" && T && !T.open) { T.open = true; draw(true); lastRate = Date.now(); }
  else if (a === "more") { T.more = true; draw(true); }
  else if (a === "rate") rate(+el.dataset.r);
  else if (a === "undo") undo();
  else if (a === "extra") { start(T.f, true); draw(true); }
  else if (a === "backup") backup();
  else if (a === "restore") $("#file").click();
  else if (a === "mark") {
    const r = P.cards[el.dataset.id] ||= {}; r.b = !r.b; r.bt = Date.now(); save();
    el.classList.toggle("on", r.b); el.setAttribute("aria-pressed", r.b); toast(r.b ? "Bookmarked" : "Bookmark removed");
  }
});
document.addEventListener("dblclick", e => e.preventDefault(), { passive: false });
document.addEventListener("input", e => { if (e.target.id === "q") { query = e.target.value; $("#res").innerHTML = results(); } });
document.addEventListener("change", e => {
  const { id, value } = e.target, s = P.settings;
  if (id === "file") { if (e.target.files[0]) restore(e.target.files[0]); e.target.value = ""; return; }
  if (id === "exam") { if (!value || value <= today()) { toast("Choose a date after today"); draw(true); return; } s.exam = value; }
  else if (id === "fresh") s.fresh = +value;
  else if (id === "theme") s.theme = value;
  else return;
  s.t = Date.now(); save(); look(); draw(true);
});
document.addEventListener("keydown", e => {
  if (route().page !== "study" || !T?.q.length || e.target.closest("a,button") && e.key !== "1" && e.key !== "2" && e.key !== "3" && e.key !== "4") return;
  if (!T.open && (e.key === " " || e.key === "Enter")) { e.preventDefault(); T.open = true; draw(true); }
  else if (T.open && /^[1-4]$/.test(e.key)) rate(+e.key);
});
addEventListener("hashchange", () => draw());
addEventListener("storage", e => { if (e.key === KEY) { P = load(); look(); if (route().page !== "study") draw(true); } });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", look);

/* ---------- start, and offer updates ---------- */
let day = today();
look();
getData().then(() => draw()).catch(() => { $("#view").innerHTML = '<p class="empty">The cards could not open. Connect to the internet and open the app again.</p>'; });
navigator.storage?.persist?.();
if ("serviceWorker" in navigator) {
  const had = !!navigator.serviceWorker.controller; let going = false;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(reg => {
    const offer = w => toast("New cards are ready", "Update", () => { going = true; w.postMessage("update"); });
    if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) offer(w); }); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (going) location.reload(); });
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && day !== today()) { day = today(); if (route().page !== "study") draw(true); } });
