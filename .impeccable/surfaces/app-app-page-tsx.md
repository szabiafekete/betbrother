---
version: 1
slug: "app-app-page-tsx"
primary_target: "app/(app)/page.tsx"
related_targets: ["app/(app)/layout.tsx"]
---

# Surface brief: app shell and all pages

Scope: the shadcn sidebar shell and every page (Mai meccsek, Fogadásaim, Statisztika, Stratégiák, Beállítások, Belépés). Mode: Operate.
Audience and job: the owner, on phone and laptop equally, compares tonight's NBA games, reads model chance, value and stake, types in Tippmix handicap or total lines, logs and settles bets, and checks which strategy works.
Constraints: Hungarian copy, decimal-comma odds, HUF, Budapest time; model view opens first; data freshness and request count always visible.

## Direction contract

THESIS: A standard shadcn/ui dashboard, played straight, so the owner knows where everything is before noticing the look. It refuses custom chrome and decorative colour: numbers and state carry the screen.

OWN-WORLD: shadcn default theme (radix-nova, neutral oklch greys, Geist and Geist Mono, Lucide icons, rounded cards and borders), light, dark and system modes. Colour only in small badges: value (emerald-700, white text), back-to-back (amber-400, dark text), logged (secondary), won (primary), lost (destructive outline).

STORY: The owner sees how many games, value tips and open bets there are, which games the model rates above Tippmix, how much to stake, and how fresh the odds are, then puts picks on the slip and logs the bet.

FIRST VIEWPORT: Left sidebar (BetBrother, five pages, API usage and theme switch at the bottom; a drawer on phones). Header with the sidebar toggle and page title. On Mai meccsek: four summary cards, then a row with the Modell/Tippmix toggle, "Csak value" and Frissítés, then the games table per night (kick-off, team with form and badges, model %, fair, Tippmix odds, value, stake, add button). The slip opens as a sheet from a floating "Szelvény (n)" button.

FORM: user-pinned (owner chose "plain shadcn default" and "sidebar dashboard"), replacing the earlier rolled direction seed:b4828fa24ea305f8.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
