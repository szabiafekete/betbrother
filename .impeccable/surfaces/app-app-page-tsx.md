---
version: 1
slug: "app-app-page-tsx"
primary_target: "app/(app)/page.tsx"
related_targets: ["app/(app)/layout.tsx"]
---

# Surface brief: Mai meccsek (slate) and app shell

Scope: the app shell (top navigation, quota counter) and the "Mai meccsek" slate page. Mode: Operate.
Audience and job: the owner, on phone and laptop equally, compares tonight's NBA games, reads model chance / value / stake, types in Tippmix handicap or total lines, and logs bets.
Constraints: Hungarian copy, decimal-comma odds, HUF, Budapest time; model view opens first; data freshness and request count always visible.
Unresolved: chart treatment for Statisztika (later task).

## Direction contract

THESIS: The slate is a race-day programme: each game is an entry with its time as the race number, both teams carrying form figures, and the price column set big. It refuses the sportsbook default of dark navy, green odds buttons and promo chrome.

OWN-WORLD: Pale green-grey programme stock (light) or deep ink-navy night edition (dark, follows system); navy ink; condensed heavy numerals (Archivo, width axis) for times, odds and form, normal-width Archivo for text. Silk colours do state jobs: value green, back-to-back amber, low data hatched grey. Red biro is reserved for the bettor's own marks (picks, logged bets) and is used nowhere else.

STORY: The owner sees which games the model rates above Tippmix, how sure the model is, what to stake, and how fresh the data is, then logs a bet from the row.

FIRST VIEWPORT: Top bar: BetBrother wordmark left, five nav links, quota "Mai API-kérések: N / 1000" and last update right. Below: view tabs (Modell | Tippmix), "csak value" filter, Frissítés button. Then the slate table: time block | teams with form figures | model % | model fair | Tippmix odds (large) | EV | stake | action. On phone each game is a two-line entry, odds and EV right-aligned.

FORM: Race-day programme, candidate 7 of 7 on my ordered list; seed: b4828fa24ea305f8.
Raise (from Ikeda datamatics, declined): every number in one tabular face at true data density, no decorative numerals.
Raise (from botanical folio, declined): all bars and probability marks drawn at one fixed scale so games compare directly.
Raise (from doujin catalog, declined): marked state is the bettor's own hand mark, a red biro ring on chosen selections.
Declined without raise: orienteering map (reserved-ink rule already held by red biro), Emigre bitmap, Saville catalog.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
