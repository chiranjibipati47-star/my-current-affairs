#!/usr/bin/env python3
"""Check every card, then write data/index.json and the offline file list in sw.js.
Run after any change:  python3 tools/build.py"""
import json, re, sys, hashlib, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
TOPICS = "odisha odisha-schemes national central-schemes international appointments awards sports books science environment economy days obituaries".split()
err, seen, months = [], {}, []
for f in sorted((R/"data").glob("20??-??.json"), reverse=True):
    d = json.loads(f.read_text("utf8")); m = f.stem
    if d["month"] != m: err.append(f"{f.name}: wrong month")
    for c in d["cards"]:
        i = c.get("id", "?")
        def bad(x): err.append(f"{i}: {x}")
        if not re.fullmatch(re.escape(m) + r"-\d{3}", i): bad("bad id")
        if i in seen: bad("id used twice")
        seen[i] = 1
        if c.get("topic") not in TOPICS: bad("unknown topic")
        if not (c.get("q") or "").endswith("?") or len(c["q"]) > 110: bad("question missing '?' or over 110 letters")
        if not c.get("a") or len(c["a"]) > 60: bad("answer empty or over 60 letters")
        if not c.get("more") or len(c["more"]) > 400: bad("more empty or over 400 letters")
        if not str(c.get("date", "")).startswith(m): bad("date outside month")
        if not re.fullmatch(r"\d{4}-\d\d-\d\d", c.get("checked", "")): bad("no checked date")
        if not c.get("sources"): bad("no source")
        if len(c.get("sources", [])) < 2: print("note:", i, "has one source only")
        for s in c.get("sources", []):
            if not s["u"].startswith("https://") or not s.get("n"): bad("bad source")
    for s in d["quick"]:
        if s["topic"] not in TOPICS: err.append(f"{m} quick: unknown topic")
    months.append(m)
if err: sys.exit("\n".join(err))
(R/"data/index.json").write_text(json.dumps({"months": months}) + "\n")
files = ["index.html", "style.css", "app.js", "srs.js", "manifest.webmanifest"] + \
    [str(p.relative_to(R)) for d in ("fonts", "icons", "data") for p in sorted((R/d).iterdir()) if p.suffix in (".woff2", ".png", ".json")]
h = hashlib.sha256()
for f in files: h.update(f.encode() + (R/f).read_bytes())
sw = (R/"sw.js").read_text()
sw = re.sub(r"const VERSION = .*", f'const VERSION = "{h.hexdigest()[:10]}";', sw)
sw = re.sub(r"const FILES = .*", "const FILES = " + json.dumps(["./"] + files) + ";", sw)
(R/"sw.js").write_text(sw)
print(f"OK: {len(seen)} cards, {len(months)} month(s), version {h.hexdigest()[:10]}")
