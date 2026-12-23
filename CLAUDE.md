# Flashyy
Personal OSSC CGL current affairs flashcard web app (plain HTML, CSS and JS) for GitHub Pages, in the repository `my-current-affairs`. The app name is Flashyy. The owner uses an Android phone and an iPad and has no laptop. Reply in short, simple English.

## Rules
- Never publish (push to the Pages branch) until the owner has seen screenshots and the card list, and said yes.
- Do not read or change the owner's other repositories. All storage keys and cache names start with `my-current-affairs`.
- Never rename the storage key `my-current-affairs:progress`, and never change or reuse a card id. Progress depends on both.
- Flashcards only. No quizzes.

## Cards: data/YYYY-MM.json
- About 100 to 150 cards a month, only what is useful for OSSC CGL. Odisha news comes first.
- One-line question, one-line answer. Extra detail goes in `more`, in our own words.
- Search the web for every fact, never write from memory. Prefer PIB, Odisha government and ministry sites, and use two sources when possible. Leave out anything not confirmed.
- PDFs or coaching sites may only suggest which events to look up. Never copy their text, and never put a PDF in this repository.
- `facts`: 1 to 4 short static facts linked to the card that OSSC CGL could ask (place, headquarters, first, founder, year). Check them on the web too and give `factSources`.
- `img`: one picture that helps the owner remember the answer. It shows only with the answer. Use only free-licence pictures from Wikimedia Commons, never pictures from news or coaching sites. Save it as a small WebP in `img/` (under 60 KB) with author, licence and Commons link. If a picture changes, give it a new file name, because saved pictures are never downloaded again. No fitting picture is better than a wrong one.
- `date` is the event date and `checked` is the day we verified it. Give a source date `d` only when it is known.
- When a fact changes, update or remove the old card.
- `quick` is the one-page Quick read. Keep it to about 30 to 40 short lines for a full month.
- `sample: true` marks an unfinished month. Remove it when the month is complete.

## Every-year facts: data/every-year.json
- A separate section for facts that repeat or do not change: military exercises and partner countries, yearly festivals, organisations, minerals and more. Never mix them into the monthly files. News from a monthly PDF goes into that month's file.
- The owner's yearly PDF is only a road map of topics. Never copy it. It has mistakes, so check every fact on the web.
- Ask for the part that stays true (partner country, state, dates, headquarters). Put the latest edition in `more` with its year, and update it when a new edition is held.
- Ids are `yearly-001`, `yearly-002` and so on. There is no `date`, only `checked`. All sources go in `sources`. The other rules for cards and pictures are the same.
- Groups are listed in `GROUPS` in both `app.js` and `tools/build.py`.

## After any change
`python3 tools/build.py` checks the cards and sets the offline version. `node tools/test-srs.js` checks the scheduling.
