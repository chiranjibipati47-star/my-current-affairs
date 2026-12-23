// node tools/test-srs.js  - checks the scheduling rules
const S = require("../srs.js"), assert = require("assert");
const exam = "2027-07-01", cap = "2027-06-30";
for (let i = 0; i < 3000; i++) {             // random study histories
  let r, d = "2026-12-23";
  while (d < exam) {
    const k = 1 + (Math.random() * 4 | 0), v = [1, 2, 3, 4].map(x => S.next(r, x, d).ivl);
    assert(v[0] <= v[1] && v[1] <= v[2] && v[2] < v[3], "order " + v);
    r = S.rate(r, k, d, exam, 1);
    assert(r.due <= cap && r.due >= d, "due " + r.due);
    if (k > 1) assert(!S.isDue(r, d, exam));
    d = S.addDays(d, Math.random() < .3 ? 1 : Math.max(1, S.diff(d, r.due)));
  }
}
let r = S.rate(null, 4, "2026-12-23", exam, 5);
assert(S.dueOf({ ...r, due: "2027-05-01" }, "2027-02-01") === "2027-01-31", "earlier exam date");
const a = { cards: { x: { t: 5, last: "a", b: true, bt: 9 } }, settings: { t: 1 } }, b = { cards: { x: { t: 7, last: "b" }, y: { t: 1 } }, settings: { t: 0 } };
const m = S.merge(a, b); assert(m.cards.x.last === "b" && m.cards.x.b && m.cards.y && m.settings.t === 1);
console.log("OK: scheduling rules hold");
