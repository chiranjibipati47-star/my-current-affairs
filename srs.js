// Spaced repetition. Days are "YYYY-MM-DD" strings in the phone's own time zone.
(function (g) {
  const pad = n => String(n).padStart(2, "0");
  const fmt = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return fmt(d); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

  // The last day a card may be scheduled for: the day before the exam.
  const lastDay = exam => addDays(exam, -1);
  const dueOf = (r, exam) => (r.due > lastDay(exam) ? lastDay(exam) : r.due);

  // Next interval in days for a rating: 1 Again, 2 Hard, 3 Good, 4 Easy
  function next(r, rating, today) {
    const ivl = r && r.ivl || 0, ease = r && r.ease || 2.5, seen = !!(r && r.last);
    if (rating === 1) return { ivl: 0, ease: Math.max(1.3, ease - 0.2) };
    if (ivl === 0) return { ivl: seen ? [0, 0, 1, 1, 3][rating] : [0, 0, 1, 2, 4][rating], ease };
    const gone = Math.max(0, diff(r.last, today));
    // Studied early: grow only by the time that really passed, and never shrink.
    const base = gone < ivl ? gone : Math.min(gone, ivl * 2);
    const hard = Math.max(ivl, Math.round(base * 1.2));
    if (rating === 2) return { ivl: hard, ease: Math.max(1.3, ease - 0.15) };
    const early = gone < ivl;
    const good = Math.max(early ? ivl : Math.max(hard, ivl) + 1, Math.round(base * ease));
    if (rating === 3) return { ivl: good, ease };
    return { ivl: Math.max(good + 1, Math.round(base * ease * 1.3)), ease: Math.min(3, ease + 0.15) };
  }
  function rate(r, rating, today, exam, now) {
    const n = next(r, rating, today);
    let due = addDays(today, n.ivl);
    const cap = lastDay(exam);
    if (due > cap) due = cap;
    return Object.assign({}, r, { ivl: n.ivl, ease: +n.ease.toFixed(2), due, last: today, rating,
      reps: (r && r.reps || 0) + 1, lapses: (r && r.lapses || 0) + (rating === 1 ? 1 : 0), t: now });
  }
  const isDue = (r, today, exam) => !!(r && r.last) &&
    dueOf(r, exam) <= today && !(r.last === today && r.rating !== 1);
  const isWeak = r => !!(r && r.last) && (r.rating <= 2 || (r.lapses >= 2 && r.ivl < 7));
  const isStrong = r => !!(r && r.last) && r.ivl >= 7 && !isWeak(r);
  // Join two saved states. For each card the most recent study and bookmark win.
  function merge(a, b) {
    const cards = Object.assign({}, a.cards);
    for (const id in b.cards) {
      const x = cards[id] || {}, y = b.cards[id];
      const s = (y.t || 0) > (x.t || 0) ? y : x, k = (y.bt || 0) > (x.bt || 0) ? y : x;
      const m = Object.assign({}, s); delete m.b; delete m.bt;
      if (k.bt) { m.b = !!k.b; m.bt = k.bt; }
      cards[id] = m;
    }
    const set = (b.settings && b.settings.t || 0) > (a.settings && a.settings.t || 0) ? b.settings : a.settings;
    return Object.assign({}, a, { cards, settings: set });
  }
  g.SRS = { fmt, parse, addDays, diff, lastDay, dueOf, next, rate, isDue, isWeak, isStrong, merge };
  if (typeof module !== "undefined") module.exports = g.SRS;
})(typeof window !== "undefined" ? window : globalThis);
