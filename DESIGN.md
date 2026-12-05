---
name: BetBrother
description: A private NBA odds calculator and bet tracker for one Tippmix bettor, on the plain shadcn/ui default theme.
colors:
  primary: "oklch(0.205 0 0)"
  primary-foreground: "oklch(0.985 0 0)"
  background: "oklch(1 0 0)"
  foreground: "oklch(0.145 0 0)"
  card: "oklch(1 0 0)"
  muted: "oklch(0.97 0 0)"
  muted-foreground: "oklch(0.556 0 0)"
  border: "oklch(0.922 0 0)"
  ring: "oklch(0.708 0 0)"
  sidebar: "oklch(0.985 0 0)"
  destructive: "oklch(0.577 0.245 27.325)"
  dark-background: "oklch(0.145 0 0)"
  dark-card: "oklch(0.205 0 0)"
  dark-primary: "oklch(0.922 0 0)"
  dark-primary-foreground: "oklch(0.205 0 0)"
  dark-muted: "oklch(0.269 0 0)"
  dark-muted-foreground: "oklch(0.708 0 0)"
  dark-border: "oklch(1 0 0 / 10%)"
  dark-input: "oklch(1 0 0 / 15%)"
  dark-destructive: "oklch(0.704 0.191 22.216)"
  value-green: "oklch(50.8% 0.118 165.612)"
  on-value-green: "oklch(1 0 0)"
  value-green-dark: "oklch(76.5% 0.177 163.223)"
  on-value-green-dark: "oklch(26.2% 0.051 172.552)"
  b2b-amber: "oklch(82.8% 0.189 84.429)"
  on-b2b-amber: "oklch(27.9% 0.077 45.635)"
typography:
  display:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
    fontFeature: "\"tnum\""
  title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.375
  heading-small:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4286
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4286
  figure:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
    fontFeature: "\"tnum\""
  label:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.3333
  mono-time:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4286
    fontFeature: "\"tnum\""
  mono-form:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.3333
    fontFeature: "\"tnum\""
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  4xl: "26px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.heading-small}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "oklch(0.205 0 0 / 80%)"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "28px"
  button-outline-hover:
    backgroundColor: "{colors.muted}"
  button-ghost-icon:
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    size: "28px"
  button-slip-add:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    size: "32px"
  button-slip-add-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
  button-slip-floating:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "36px"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "4px 10px"
    height: "32px"
  input-odds:
    typography: "{typography.figure}"
    width: "5.5rem"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
    padding: "16px"
  card-summary:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.xl}"
    padding: "24px"
  table-header:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    typography: "{typography.heading-small}"
    height: "40px"
  table-cell:
    typography: "{typography.body}"
    padding: "8px"
  badge-value:
    backgroundColor: "{colors.value-green}"
    textColor: "{colors.on-value-green}"
    typography: "{typography.label}"
    rounded: "{rounded.4xl}"
    padding: "2px 8px"
    height: "20px"
  badge-value-dark:
    backgroundColor: "{colors.value-green-dark}"
    textColor: "{colors.on-value-green-dark}"
  badge-b2b:
    backgroundColor: "{colors.b2b-amber}"
    textColor: "{colors.on-b2b-amber}"
    typography: "{typography.label}"
    rounded: "{rounded.4xl}"
    padding: "2px 8px"
    height: "20px"
  badge-logged:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.4xl}"
    height: "20px"
  badge-won:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.4xl}"
    height: "20px"
  badge-lost:
    textColor: "{colors.destructive}"
    typography: "{typography.label}"
    rounded: "{rounded.4xl}"
    height: "20px"
  badge-outline:
    textColor: "{colors.foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.4xl}"
    height: "20px"
  sidebar:
    backgroundColor: "{colors.sidebar}"
    textColor: "{colors.foreground}"
    width: "16rem"
  sidebar-item-active:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
  site-header:
    backgroundColor: "{colors.background}"
    typography: "{typography.title}"
    height: "48px"
---

# Design System: BetBrother

## Overview

**Creative North Star: "The Plain Ledger"**

BetBrother is the stock shadcn/ui dashboard played straight: radix base, the nova preset, neutral greys, Geist, Lucide icons and the dashboard-01 inset sidebar layout, with no custom chrome laid on top. The owner made this choice on purpose (PRODUCT.md, Brand Commitments). The point is that the owner knows where everything is before noticing the look. Personality comes from the content: Tippmix odds, model chances, value and stakes in Hungarian number formats, set in tables and summary cards that read like a well-kept ledger.

Density is a working dashboard's density. Body copy is 14px, tables use 8px cells, and the page runs on a 4px rhythm. Every number is in tabular figures so columns line up. Kick-off times and recent-form figures are set in Geist Mono. The screen is greyscale until a game or bet has a state worth flagging, and then a small badge carries it. Light, dark and system modes are all first-class, switched from the sidebar footer.

Rejected by decision: any custom brand colour, logo artwork, decorative gradient or illustrative imagery (no logo or brand colour exists, and none is wanted). The earlier "race-day programme" direction was replaced by this system and does not come back.

**Key Characteristics:**
- Stock shadcn/ui radix-nova theme, neutral base colour, CSS variables in OKLCH, no overrides to the stock tokens.
- Greyscale surfaces. Colour is reserved for state: value (emerald), attention (amber), loss and error (destructive red).
- Tabular figures everywhere a number appears, Geist Mono for times and form figures.
- Hungarian formats throughout: decimal-comma odds (1,85), grouped forints (6 100 Ft), a real minus sign (−5,2%), Budapest time.
- Dashboard-01 shell: inset sidebar, 48px header with the page title, a summary card row, then tables.
- Phone and laptop are equal: phones get a trimmed table and the slip as a bottom sheet, desktop gets a right-side sheet.

## Colors

A neutral grey ramp with no hue (chroma 0) carries every surface, line and text colour; two small state hues and the stock destructive red are the only colour.

### Primary
- **Ink Black** (`primary`, oklch(0.205 0 0)): solid buttons, the "won" badge, the active "added to slip" button, the floating Szelvény button, the BB monogram tile, the quota bar fill and the single series of every chart. In dark mode it flips to **Pale Ink** (`dark-primary`, oklch(0.922 0 0)) with ink text (`dark-primary-foreground`).

### Secondary
- **Value Green** (`value-green`, emerald-700): the value badge, shown when a side's EV meets the owner's threshold, with white text (`on-value-green`). In dark mode it becomes **Bright Value Green** (`value-green-dark`, emerald-400) with deep green text (`on-value-green-dark`, emerald-950), so the badge keeps contrast on dark tables.

### Tertiary
- **Back-to-Back Amber** (`b2b-amber`, amber-400) with deep amber text (`on-b2b-amber`, amber-950): the B2B badge for a team that played the day before, and the "lejárt, ellenőrizd" (overdue, check it) badge on bets not settled in time. It is the same in both modes.

### Neutral
- **Paper White** (`background`, `card`): page and card surfaces in light mode. Dark mode uses **Night** (`dark-background`, oklch(0.145 0 0)) for the page and **Raised Night** (`dark-card`, oklch(0.205 0 0)) for cards and the sidebar.
- **Ink** (`foreground`, oklch(0.145 0 0)): all primary text, table headings and odds figures.
- **Mist** (`muted`, oklch(0.97 0 0)): table header bands, the active sidebar item, secondary badges ("Rögzítve", logged), card footers at 50%. Dark: `dark-muted` (oklch(0.269 0 0)).
- **Pencil Grey** (`muted-foreground`, oklch(0.556 0 0)): metric labels, card footers, night headings above tables, fair odds, negative EV, helper text, chart axes and reference lines. Dark: `dark-muted-foreground`.
- **Hairline** (`border`, oklch(0.922 0 0)): table frames, row dividers, the header's bottom rule, input strokes. Dark: `dark-border` (white at 10%), inputs at 15% (`dark-input`).
- **Sidebar Paper** (`sidebar`, oklch(0.985 0 0)): the sidebar and the frame around the inset content panel, one step off white.
- **Focus Grey** (`ring`, oklch(0.708 0 0)): focus rings at 50% opacity, 3px wide.
- **Destructive Red** (`destructive`, oklch(0.577 0.245 27.325); dark `dark-destructive`): the "lost" badge (red text, red border at 40%, no fill), inline form errors, the error alert and the delete confirmation button.

### Named Rules
**The State Colour Only Rule.** Hue never decorates. It appears only to flag a state: value, back-to-back, overdue, won, lost, logged, error. Everything else is neutral grey. A screen with no value bets and no flagged games is entirely greyscale, and that is correct.

**The Badge Carries the Colour Rule.** State hue lives in a small badge (20px tall, pill-shaped, 12px medium text). Won is the primary badge, logged is the secondary badge, lost is the destructive outline badge, so only value and B2B/overdue bring in a hue of their own.

All state hue lives in badges. Three earlier exceptions (emerald text for a small positive EV, emerald text in the priced-line box, an amber wash on overdue bet rows) were removed so the build matches the owner's badge-only commitment: small positive EV is plain text, the priced-line value uses the value badge, and overdue rows carry only the amber "lejárt, ellenőrizd" badge.

**The Stock Token Rule.** The colour tokens are shadcn's neutral defaults, unchanged. Don't retune them, don't add a brand hue, and don't adopt the stock dark-mode `--sidebar-primary` blue that ships in globals.css. No product component uses it.

## Typography

**Display Font:** Geist (via next/font, `--font-sans`, Latin and Latin Extended for Hungarian accents), with ui-sans-serif, system-ui fallback
**Body Font:** Geist
**Label/Mono Font:** Geist Mono (`--font-mono`) for kick-off times and recent-form figures

**Character:** One neutral grotesque does all the work, and its mono sibling marks clock times and score margins so they scan as data. Weight separates levels (400 body, 500 headings and labels, 600 figures). Size does very little.

### Hierarchy
- **Display** (600, 1.5rem rising to 1.875rem when the card is at least 250px wide, 1.2, tabular): the big number in each summary card (Meccsek, Value tippek, Profit, ROI). It is the largest type in the app.
- **Title** (500, 1rem, 1.375): the page title in the header, card titles (Bankroll, A modell ellenőrzése), strategy accordion triggers, the sidebar wordmark (600).
- **Heading Small** (500, 0.875rem): table column heads, the night heading above each games table ("december 5–6., szombat éjjel", in Pencil Grey), field labels, button text.
- **Body** (400, 0.875rem, 1.4286): table cells, descriptions, alerts, sheet content. Explanatory paragraphs cap at `max-w-prose` (65ch). Inputs use 16px on phones (so iOS doesn't zoom) and 14px from 768px up.
- **Figure** (600, 1rem, tabular): Tippmix odds in the games table, typed odds in the slip, combined odds in the slip summary (1.125rem there).
- **Label** (500, 0.75rem): badges, card footers on phones, secondary lines under team names ("Modell 56,0%").
- **Mono Time** (Geist Mono 500, 0.875rem, tabular; 0.75rem on phones): kick-off times like 02:12.
- **Mono Form** (Geist Mono 400, 0.75rem, tabular, Pencil Grey with wins in Ink): the last five point margins under each team, signed with a real minus (−9 −15 +7).

### Named Rules
**The Tabular Figures Rule.** Every number that can sit in a column (odds, percentages, forints, counts, times) uses tabular figures and is right-aligned in tables. A column of odds must line up digit for digit.

**The Hungarian Numerals Rule.** Odds always have two decimals and a decimal comma (1,85). Percentages have one decimal and a comma (3,4%). Money is grouped forints with no decimals (6 100 Ft, 12 500 Ft). Negatives use the real minus sign (−), not a hyphen. Times are 24-hour Budapest time. Never show a decimal point to the user.

**The Mono for Time and Form Rule.** Geist Mono appears in only two places: kick-off times and form figures. Everything else, odds included, stays in Geist with tabular figures.

## Layout

The shell is shadcn's dashboard-01. An inset sidebar 16rem wide (collapsible to a 3rem icon rail, or an 18rem drawer below 768px) holds the BB wordmark, five pages (Mai meccsek, Fogadásaim, Statisztika, Stratégiák, Beállítások), the API-usage meter and the theme switch at the bottom. The content panel sits inset on the sidebar paper. A 48px header with a bottom hairline holds the sidebar toggle, a 16px vertical separator and the page title. Main content pads 16px (24px from 1024px) with a 16px gap between blocks (24px from 768px).

Page grammar: a row of summary cards (two columns, four once the main container reaches 64rem), then a controls row (view toggle, checkbox filter, refresh pushed right), then sections each headed by a small grey heading over a bordered table. Statistics adds two charts side by side at a 3:2 split above 64rem. Settings and Strategies centre in a 48rem column.

Spacing runs on a 4px base. In use: 4px inside badge rows and form figures, 8px table cell padding and label-to-field gaps, 12px between controls and summary cards on phones, 16px block gaps and card padding, 24px card padding and block gaps on desktop, 32px inside empty states.

Responsive behaviour is column-trimming, not reflow. Below 640px the games table drops the kick-off column (the time moves above the home team), shows team nicknames only (Pistons, not Detroit Pistons, with the full name kept for screen readers), and puts the model figure on a small line under the team. Model % appears from 640px, and fair odds and suggested stake from 768px. The bets table trims the same way, with strategy shown only from 1024px. The bet slip opens as a bottom sheet (max 85dvh) below 768px and as a right-side sheet 28rem wide above. A floating "Szelvény (n)" button sits 16px from the bottom-right corner (24px from 768px), and a 64px spacer stops it covering the last row.

## Elevation & Depth

Flat, with hairlines and tonal steps. Cards are outlined by a 1px ring of foreground at 10%, not a shadow. Depth comes from surface steps: white content on the near-white sidebar in light mode, and Night page, Raised Night cards and sidebar in dark mode. All shadows are stock Tailwind and shadcn values, in a small fixed set.

### Shadow Vocabulary
- **Panel lift** (`box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)`): the inset content panel from 768px up (stock dashboard-01 inset), set 8px in from the sidebar paper.
- **Card whisper** (`box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05)`): summary cards in light mode only, together with a faint primary-to-card gradient (primary at 5% at the bottom). Dark mode drops both and uses the flat card surface.
- **Floating action** (`box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): the floating Szelvény button, and the stock sheet that holds the slip.
- **Menu lift** (`box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)`): dropdown menus (theme switch, bet row actions), together with a 10% foreground ring.
- **Tooltip lift** (`box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)`): chart tooltips (stock shadcn chart tooltip).

### Named Rules
**The Ring Not Shadow Rule.** Containers are defined by a hairline ring or border. A shadow means something floats (the slip button, a sheet, a menu, a tooltip). It never means "this is a card". The two stock exceptions, the inset panel and the light-mode summary cards, stay barely visible.

## Shapes

Gently rounded everywhere, all derived from the stock `--radius` of 0.625rem. Buttons, inputs, tables and empty states use 10px. Cards and the inset content panel use 14px. Smaller inner elements (the BB monogram tile, the strategy parameter table, the priced-line result box, sidebar items) use 8px. Badges are full pills (26px radius on a 20px height). The quota meter is a 6px fully rounded bar. Tables clip to their 10px frame (`overflow: hidden`) so the grey header band follows the corner. Empty states use a dashed 1px border at 10px. Nothing is sharp-cornered and nothing is more rounded than a pill.

## Components

### Buttons
Stock shadcn nova buttons: compact, quiet, 500-weight 14px text.
- **Shape:** gently rounded (10px), 32px tall by default (28px small, 36px large, 32px square icon).
- **Primary:** Ink Black fill, white text, 10px side padding. Used for Fogadás rögzítése, Belépés, Mentés and the floating Szelvény button.
- **Hover / Focus:** primary fades to 80%. Outline and ghost gain a Mist fill. Focus shows the ring border plus a 3px Focus Grey ring at 50%. Pressing nudges the button down 1px. Disabled drops to 50% opacity.
- **Outline:** hairline border on the page colour (in dark mode, input-tinted at 30%). Used for Frissítés, Visszaállítás and the add-to-slip "+".
- **Ghost:** no fill until hover. Used for the row-expand chevron, slip-leg remove (×), row action menus and the "Táblázat" toggles under charts.
- **Add-to-slip toggle:** a 32px outline square with a Lucide plus icon. Once the side is on the slip it switches to a solid primary square with a check icon (`aria-pressed`).

### Chips (badges)
- **Style:** 20px pill, 12px medium text, 8px side padding, transparent 1px border.
- **State:** value (Value Green with white text; Bright Value Green with deep green text in dark), B2B and overdue (Back-to-Back Amber with deep amber text), logged "Rögzítve" (secondary Mist), won (primary), lost (destructive text, red border at 40%, no fill), pending (secondary), "kevés adat" (low data) and the home marker "H" (outline; "H" is shrunk to 10px). B2B and low-data badges are focusable and explain themselves in a tooltip.

### Cards / Containers
- **Corner Style:** 14px.
- **Background:** card surface (Paper White; Raised Night in dark).
- **Shadow Strategy:** none at rest; summary cards add the card whisper in light mode (see Elevation & Depth).
- **Border:** 1px ring of foreground at 10%; card footers add a top hairline and a Mist band at 50%.
- **Internal Padding:** 16px (stock nova); summary cards 16px on phones and 24px from 768px, with a Pencil Grey label, a Display number and a muted Lucide icon top-right.

### Inputs / Fields
- **Style:** 32px tall, 10px radius, 1px hairline stroke, transparent fill (input-tinted at 30% in dark), 10px side padding.
- **Focus:** the border turns Focus Grey and a 3px ring at 50% appears.
- **Error / Disabled:** `aria-invalid` gives a destructive border and a 3px destructive ring at 20%. An error message sits below in 14px destructive text, linked by `aria-describedby`. Disabled is 50% opacity on a tinted fill.
- **Odds inputs** are right-aligned, 600 weight, tabular and 5.5rem wide, with `inputMode="decimal"`. They accept "1,85" or "1.85", and the error copy always gives a comma example ("Európai szorzót adj meg, például 1,85.").

### Navigation
- **Sidebar:** Sidebar Paper, 16rem. The BB monogram (a 24px Ink Black tile, 8px radius, 12px bold white "BB") sits next to the 16px semibold wordmark. Nav items are Lucide icon plus 14px label. The active item gets a Mist fill and medium weight, and hover gets the same fill. Collapsing leaves a 3rem icon rail with tooltips. On phones the sidebar is an 18rem drawer that closes when a link is tapped. The footer holds the API-usage meter ("Mai API-kérések 4 / 1000", a 6px bar filled in primary, then "Szorzók frissítve: dec. 6. 00:12") and the Téma dropdown (Világos, Sötét, Rendszer szerint).
- **Header:** 48px, bottom hairline, sidebar toggle, vertical separator, page title in Title type. Header and sidebar have no other actions.

### Games Table (signature)
The core surface. Each night's games sit in their own bordered table under a small grey night heading. The header band is Mist. Each game takes two rows (home, then away) with no divider between them. The kick-off time (Geist Mono) and an expand chevron span both rows. The team cell stacks the name, then the H/B2B/Rögzítve/kevés adat badges, then the mono form line. Odds are 16px semibold tabular. EV shows as a Value Green badge at or above the threshold, and in Pencil Grey otherwise. Rows don't take a hover tint. Expanding a game adds a full-width detail row: expected margin and total, the Tippmix price history, and a small flat card for pricing a handicap or total line, whose result box is a Mist panel at 50%. Two views (Modell / Tippmix) switch through an outline toggle group, and the Tippmix view shows the margin once per game, centred across both rows.

### Bet Slip
A floating Ink Black button ("Szelvény (n) · 2,13") opens a sheet: from the bottom on phones, from the right on desktop. Each leg shows the team, the game and model % in a muted line, an editable odds input, and a ghost remove button. Under a separator, a three-column summary shows combined odds, model chance and value (a value badge when it clears the threshold). Stake, strategy select and note follow. The primary "Fogadás rögzítése" button is pinned in the footer. A negative-EV accumulator gets a plain alert explaining that the margin compounds.

### Charts
Recharts inside shadcn's ChartContainer. Each chart has one series in `var(--primary)`, so it is ink in light mode and pale in dark. The bankroll area fades from 25% to 2% opacity. A dashed (4 4) Pencil Grey reference line marks the starting bankroll or the calibration diagonal. Bankroll uses horizontal grid lines only. Animation is off (`isAnimationActive={false}`). Each chart has a `role="figure"` label and a "Táblázat" collapsible below it with the same data as a table. Axis ticks use Hungarian formats ("112 E Ft", "50%").

### Feedback
Toasts are stock sonner with Lucide icons (success, info, warning, error). They confirm refreshes, logged bets ("Rögzítve: egyes, 2 240 Ft × 2,48."), settlements and deletes. Persistent problems (quota exhausted, API down, model without data) use the stock Alert at the top of the page, destructive only for errors. Empty states are a dashed 10px box with centred 14px Pencil Grey text that says what to do next.

**Team logos.** Every team name in the games table (20 px), the slip (24 px) and the bet list (16 px) carries its ESPN logo, served resized from `a.espncdn.com/combiner/i` (64 px source). Light mode uses the `500` set, dark mode the `500-dark` set. Logos are decorative (`alt=""`): the name always sits next to them. Unknown names and over/under picks show no logo.

## Do's and Don'ts

### Do:
- **Do** build every new screen from stock shadcn/ui components and dashboard-01 blocks on the neutral radix-nova tokens, and leave the token values in `app/globals.css` unchanged.
- **Do** put state colour in a 20px pill badge: value in Value Green (white text; emerald-400 with emerald-950 text in dark), back-to-back and overdue in Back-to-Back Amber with amber-950 text, logged as secondary, won as primary, lost as the destructive outline.
- **Do** use tabular figures and right alignment for every number in a column, and Geist Mono for kick-off times and form figures.
- **Do** format numbers the Hungarian way: odds with a decimal comma (1,85), grouped forints (6 100 Ft), the real minus sign (−), 24-hour Budapest time.
- **Do** trim columns on phones (nickname-only team column, model figure under the team) instead of scrolling the table sideways, and open sheets from the bottom below 768px and from the right above.
- **Do** draw charts in `var(--primary)` on the stock chart setup, with animation off and a "Táblázat" fallback below.
- **Do** keep every page working in light, dark and system modes, and check each state badge in both.

### Don't:
- **Don't** introduce a brand colour, a logo graphic, decorative gradients or illustrations. The BB monogram tile and the stock summary-card gradient are the whole identity.
- **Don't** use hue for anything that isn't a state. No coloured headings, icons, section bands or chart series.
- **Don't** use the stock dark `--sidebar-primary` blue, or any chart colour other than primary, for product UI.
- **Don't** add shadows to ordinary cards or tables. Shadows are for things that float.
- **Don't** show odds with a decimal point, in American or fractional form, or with fewer than two decimals.
- **Don't** animate charts or add motion beyond the stock component transitions (sheets slide and fade over 200ms, menus fade and zoom from 95% over 100ms, the theme switch has no transition). The refresh spinner must stop under reduced motion.
