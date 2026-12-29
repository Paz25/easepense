# Money Dashboard

Personal finance dashboard: summary of income and expenses from account transactions,
budget by category, monthly cycle with a custom start date.

## Stack

- Next.js (App Router), strict TypeScript, Tailwind CSS
- All code in `src/`, alias `@/*` → `src/*`
- Package manager: npm

## Commands

- `npm run dev`: dev server
- `npm run build`: production build
- `npm run lint`: ESLint
- `npx tsc --noEmit`: type checking

## Structure

- `src/app/(app)/`: pages requiring login (dashboard, transactions, wallets, reports); a page's server actions sit next to it in `actions.ts`. The wallets page also manages categories (per type, stored in the `categories` table; transactions point at one by `category_id`)
- `src/app/(auth)/login/`, `src/app/(auth)/register/`: public auth pages; `src/proxy.ts` sends logged-out users here
- `src/app/api/notifications/`: receives bank/wallet notifications from the phone; `src/lib/parseNotification.ts` turns them into transactions (unreadable ones answer 422 and aren't stored); no login session, checks `NOTIFICATION_TOKEN` itself (server env: also `SUPABASE_SECRET_KEY`, `NOTIFICATION_USER_ID`)
- `src/app/api/emails/`: receives BCA transaction emails from the Gmail Apps Script in `scripts/forwardEmails.gs`, `src/lib/parseEmail.ts` gives their name and exact time to the transaction the notification created (same day and amount, within 10 min); same token and env as notifications
- `supabase/migrations/`: the database schema (tables, `wallet_summaries` view, RLS); every schema change is a new file here
- `src/components/ui/`: basic components (Button, Card, Badge), each type of components should be put on specified folder
- `src/components/widgets/`: dashboard bento cards, one file per widget
- `src/components/<feature>/`: components used by one page (`transactions/`, `wallets/`)
- `src/lib/data/`: the data layer (async functions over the in-memory mock store); only these change when moving to a database
- `src/lib/`: pure helpers (formatting, cycle calculations, aggregation)
- `src/types/`: shared types (Transaction, Category, Cycle)

## Conventions

- Default Server Component; use `“use client”` only if state or events are required
- Component filenames use PascalCase; helper filenames use camelCase
- Currency is stored as an integer in Rupiah (no decimals); use `formatRupiah()` for formatting
- Dates use the helper in `src/lib/cycle.ts`; do not calculate manually
- Each database round trip is slow when far from Supabase: don't read rows just to validate a save. Ownership of a transaction's wallets and category is enforced by foreign keys that include `user_id`; actions check id format (`isUuid`) and turn `InvalidReferenceError` into a field error
- The saved date range is read from a per-device cookie (`getSavedPeriod`), the database only on a device's first visit
- Colors and radii follow the tokens in `tailwind.config` / `globals.css`; do not hardcode hex values

## Design pattern

Soft and flat: tinted surfaces, large radii, no borders, shadows only on floating layers.
Use only the values in this section. If a design truly needs a new one, add it here
(and to `globals.css` if it is a token) in the same change.

### Scales

Every size comes from one of these scales.

| Scale          | Allowed values                                                                                                                                                        |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spacing        | `1` 4px · `1.5` 6px · `2` 8px · `2.5` 10px · `3` 12px · `4` 16px · `4.5` 18px (card only) · `5` 20px · `6` 24px · `7` 28px · `8` 32px |
| Control height | `h-9` 36px compact (filters, chips, segments, icon buttons in popovers) · `h-12` 48px default (header, forms, floating bar)                                      |
| Radius         | see Radius                                                                                                                                                            |
| Icon           | `size={18}` everywhere · `size={20}` sidebar only                                                                                                                |
| Leading circle | `size-7` inline (dropdown rows/triggers) · `size-9` icon tile in a card · `size-10` list row                                                                  |
| Layers         | `z-10` floating bar · `z-20` popover / dropdown list · `z-30` dialog (side panel)                                                                             |

### Color

Token values live in `globals.css` (`@theme`, dark values in `.dark`); never hex in components.
Avoid Tailwind palette colors (`slate-*`, `gray-*`, `red-*`). Use `panel` / `fg` instead of
`white` / `black`; literal `white` / `black` only where the surface never changes
(`rail`, `accent`, the dialog scrim).

**Surfaces**, from back to front:

| Layer                                           | Class                                          |
| ----------------------------------------------- | ---------------------------------------------- |
| Page background                                 | `bg-canvas`                                  |
| Main panel, sidebar-free panels, popover        | `bg-panel`                                   |
| Neutral card on the panel (multi-series charts) | `bg-surface`                                 |
| Control, list row, skeleton on the panel        | `bg-subtle`, hover `hover:bg-subtle-hover` |
| Transparent button on the panel                 | hover `hover:bg-subtle`                      |
| Control / track / icon tile on a tinted card    | `bg-panel`                                   |
| Dark surface (sidebar, dark card)               | `bg-rail text-white`                         |
| Dialog scrim                                    | `bg-black/50`                                |

**Text:**

| Role                                     | Class                                       |
| ---------------------------------------- | ------------------------------------------- |
| Primary                                  | `text-fg` (body default, no class needed) |
| Secondary on panel / subtle              | `text-muted`                              |
| Secondary on tinted or surface cards     | `text-ink`                                |
| On dark: secondary / divider             | `text-rail-muted` / `border-rail-line`  |
| Amount on dark: zero or above / negative | `text-positive` / `text-warning`        |

**States:**

| State                              | Class                                                                                          |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| Selected (chip, segment)           | `bg-fg text-panel`                                                                           |
| Focus (every interactive)          | `focus-ring`; on dark surfaces `focus-ring-rail`; on a wrapper around a text field `focus-ring-within` (utilities in `globals.css`); on a swatch wrapping a hidden radio (icon / colour pickers) `has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-fg/50`, selected `ring-2 ring-fg ring-offset-2 ring-offset-panel`            |
| Disabled                           | `disabled:opacity-50`                                                                        |
| Not built yet (placeholder)        | `aria-disabled="true" cursor-not-allowed text-muted`, no hover                               |
| Error text / destructive           | `text-danger-strong`, hover `hover:bg-danger-subtle`                                       |
| Sidebar item idle / hover / active | `text-rail-icon` / `hover:bg-rail-active` / `bg-accent text-black hover:bg-accent-hover` |

**Hues.** Each family has `-subtle` (surface), base (soft fill) and `-strong` (icon, emphasis, data bars).

| Family                                      | Use                                                              |
| ------------------------------------------- | ---------------------------------------------------------------- |
| `orange` / `blue`                       | Semantic: expense / income, only where money direction matters   |
| `mint`, `lilac`, `butter`             | Decorative: analytical cards, no meaning; neighbours must differ |
| `cat-*` (`-subtle` / `-strong` only)  | Category icon circles only (`CategoryIcon`)                    |
| `danger` (`-subtle` / `-strong` only) | Errors and destructive actions; never for expenses               |
| `accent`                                  | Brand: active nav item, primary buttons                          |

- Each card uses one hue: `-subtle` surface, `-strong` for its icon and bars
- Shades within a hue come from opacity (`bg-blue`, `bg-blue/60`, `bg-blue/30`), not new colors
- `positive` and `warning` are pale: dark surfaces only
- Text on pastel is `text-fg` or `text-ink`; never a soft hue for text
- Bars whose length is the data use `-strong` or `-strong/70` (≥ 3:1); soft fills only for composition with white gaps and a legend that states the values
- Multi-series cards sit on `bg-surface`; each series keeps its own fixed hue

### Radius

| Class                    | Use                                                           |
| ------------------------ | ------------------------------------------------------------- |
| `rounded-panel` (32px) | App shell: sidebar, main panel, side panel                    |
| `rounded-card` (28px)  | Widget cards, empty states                                    |
| `rounded-3xl` (24px)   | Popovers, floating bar, list rows, sidebar items, textareas   |
| `rounded-xl` (12px)    | Icon tile inside a card                                       |
| `rounded-md` (6px)     | Chart bars and chart labels only                              |
| `rounded-full`         | Buttons, inputs, selects, chips, pills, avatar, circles, bars |
| `rounded-[2px]`        | Legend swatch                                                 |

Rows inside a rounded container match its shape: pill rows (`rounded-full`) in menus.

### Spacing

Use `gap` on flex/grid for space between siblings. Margin only for: `mt-auto` (pin a footer
to the bottom), `ml-auto` (push one item right), `mt-2`/`mb-2` between a trigger and its popover.

| Where                             | Classes                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------ |
| App shell                         | `gap-4 p-4 sm:p-6`                                                                             |
| Main panel, side panel            | `px-5 py-6 sm:px-8 sm:py-7`                                                                    |
| Page sections (header → content) | `flex flex-col gap-6`                                                                          |
| Page header                       | `flex-wrap items-center justify-between gap-4`, controls `gap-2`                             |
| Filter row                        | `flex-wrap items-center justify-between gap-2`                                                 |
| Widget grid                       | `grid grid-cols-12 gap-4`                                                                      |
| Card                              | `p-6 gap-4.5 min-h-[250px]`                                                                    |
| Card header (icon tile + title)   | `gap-3`                                                                                        |
| Inside a card block               | `gap-2` (`gap-3` bar to legend, `gap-2.5` legend rows, `gap-1` label + value)            |
| List                              | day groups `gap-6`; day header → rows and between rows `gap-2`; header `px-4`             |
| List row                          | `p-4 gap-3`, text block `gap-1`                                                              |
| Form                              | fields `gap-4`; label → control `gap-2`; two fields side by side `grid grid-cols-2 gap-2` |
| Sidebar                           | `p-3 gap-3`, items `p-4` (52px) from `sm`; phone top bar (below `sm`) `p-2 gap-1`, items `p-3` (44px) |
| Popover with content              | `p-4`                                                                                          |
| Menu / dropdown list              | `p-2`, rows `px-3 py-2` (`pl-1.5 py-1.5` with a leading circle)                            |
| Floating bar                      | `p-2 gap-2`, pinned `inset-x-5 bottom-6 sm:inset-x-8 sm:bottom-7` to the main panel          |
| Control padding                   | `px-4` (icon-only: square `size-9` / `size-12`; with leading circle `pl-2`)              |

### Typography

Plus Jakarta Sans (`font-sans`). Weights: `font-semibold` for controls and labels,
`font-bold` for titles and amounts, `font-extrabold` for the page title and hero amount.

| Use                    | Classes                                                                        |
| ---------------------- | ------------------------------------------------------------------------------ |
| Page title             | `text-title font-extrabold`                                                  |
| Page subtitle          | `text-sm text-muted`                                                         |
| Page section title     | `text-xl font-bold` (e.g. "Categories" on the wallets page)                  |
| Dialog title           | `text-xl font-bold`                                                          |
| Card title             | `font-bold` (16px)                                                           |
| Hero amount            | `text-hero font-extrabold` (36px, tight leading and tracking built in)       |
| Secondary amount       | `text-xl font-bold`                                                          |
| List item title        | `font-semibold` (16px); its amount `text-sm font-bold`                     |
| List group header      | `text-sm font-semibold text-muted`                                           |
| Control / field label  | `text-sm font-semibold`                                                      |
| Input text             | `text-sm`                                                                    |
| Card body              | `text-body text-ink` (13px), key figures in `<strong className="text-fg">` |
| Caption, helper, error | `text-xs`                                                                    |
| Chart axis / labels    | `text-[11px]`                                                                |

Always add `tabular-nums` to amounts and to percentages that stand out as figures.

### Components

Reuse these before writing new markup.

| Element             | Recipe                                                                                                                                                                                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Card                | `Card` from `ui/Card.tsx` renders the shell and header: `icon`, `title`, `iconClassName` (the card's `-strong`), optional `action` (right side) and `tileClassName` (dark cards: `bg-rail-line`). Widget passes the surface via `className`, page passes the grid span (default `col-span-12 md:col-span-6 xl:col-span-4`) |
| Control (button)    | `h-12 rounded-full bg-subtle px-4 text-sm font-semibold hover:bg-subtle-hover transition-colors`                                                                                                                                                                                                                                               |
| Text input          | `INPUT_CLASS` from `ui/Field.tsx`, `text-sm` (not semibold); textarea `rounded-3xl p-4`. Money: `AmountInput` from `ui/AmountInput.tsx` (shows `2.500.000`, submits the plain number; `allowNegative` for balances) |
| Form field          | `Field` from `ui/Field.tsx`: label, control, then `error` (danger) or `hint` (muted)                                                                                                                                                                                                                                                     |
| Dropdown            | `Select` from `ui/Select.tsx` (`placement="top"` near the screen bottom, `align="end"` for the last control in a row so the list opens leftwards); never a native `<select>`. `searchable` for long lists in forms (wallets, categories): type to filter, Enter picks the top match |
| URL filter dropdown | `FilterSelect` from `ui/FilterSelect.tsx` (writes `?param=`, keeps other params); `h-9` in filter rows, `h-12 w-full sm:w-auto` in a page header                                                                                                                                                                                       |
| Filter chip         | `h-9 rounded-full px-4 text-sm font-semibold`, idle `bg-subtle`, selected `bg-fg text-panel`                                                                                                                                                                                                                                               |
| Segmented control   | `SegmentedControl` from `ui/SegmentedControl.tsx`                                                                                                                                                                                                                                                                                            |
| Primary button      | `h-12 rounded-full bg-accent px-4 text-sm font-semibold text-black hover:bg-accent-hover` (form submit `px-6`); one per view. `bg-fg text-panel` is for selected states, not buttons                                                                                                                                                       |
| Destructive         | text button `text-danger-strong hover:bg-danger-subtle`, confirm with a second tap                                                                                                                                                                                                                                                             |
| Icon button         | `size-12 rounded-full bg-subtle` in a bar or header; `size-9 rounded-full hover:bg-subtle` in a popover or panel                                                                                                                                                                                                                             |
| Category circle     | `CategoryIcon` (`small` in dropdowns); wallets use it too (same icon and colour keys)                                                                                                                                                                                                                                                        |
| Icon + colour picker | `IconColorPicker` from `ui/IconColorPicker.tsx` in a form: radio groups submitted as `icon` / `color` (categories, wallets) |
| List row            | `rounded-3xl bg-subtle p-4 gap-3 hover:bg-subtle-hover`: leading circle, text block (`flex-1 min-w-0`, truncate), amount                                                                                                                                                                                                                     |
| Bars                | `ProgressBar` / `StackedBar`: `h-2.5 rounded-full`, white track on tinted cards                                                                                                                                                                                                                                                            |
| Popover, menu       | `rounded-3xl bg-panel shadow-xl ring-1 ring-black/5 dark:ring-white/10`                                                                                                                                                                                                                                                                        |
| Floating bar        | same surface as a popover, see Spacing                                                                                                                                                                                                                                                                                                           |
| Side panel (dialog) | `SidePanel` from `ui/SidePanel.tsx` (portal, scrim, slide in/out, Escape). Content is a function of `{ close, closing }`; call `close()` after saving, `close(then)` to run something after the slide-out. URL state `?new=1` / `?edit=<id>`                                                                                       |
| Empty state         | `rounded-card bg-subtle p-6 text-center text-sm text-muted`                                                                                                                                                                                                                                                                                    |
| Loading             | `Suspense` fallback with `animate-pulse bg-subtle`, same size and radius as the final element                                                                                                                                                                                                                                                |

Responsive (mobile first; phones are ~300px of content width, `sm` = 640px):

- Nothing may overflow horizontally. Rows that can't fit become `flex-col` below `sm`, or let one item `flex-1 min-w-0` and truncate
- Header controls go full width on phones (`w-full sm:w-auto`); the date filter is one row: arrows fixed, range button `flex-1`
- Popovers anchored to a full-width control span its row on phones (`inset-x-0`, `sm:left-auto sm:w-80`)
- Popovers anchored to a small trigger (`InfoPopover`) hang `right-0` under it with a fixed width, capped at `max-w-[calc(100vw-5rem)]` so they stay on screen on phones
- Touch targets stay `h-12` / `size-12` for primary input and buttons; secondary dropdowns may drop to `h-9` on phones (`h-9 sm:h-12`)
- Hide decorative icons below `sm` before truncating text (`hidden sm:block`); icon-only buttons keep their label as `sr-only sm:not-sr-only`

Elevation: only floating layers (popover, menu, floating bar, side panel) get `shadow-xl` + ring. Cards and rows stay flat.

Motion: `transition-colors` on hover. Popovers and menus fade and scale from 95% over 200ms
`ease-out`. The side panel slides in 300ms `ease-out` and out 250ms `ease-in`
(`animate-slide-in-right` / `animate-slide-out-right`, scrim `animate-fade-in` / `animate-fade-out`);
with reduced motion, entries are instant and exits run at 1ms so `animationend` still fires.
## Rules

1. Always hold a You Arent Gonna Need it mentality. Do not overengineer. Never create a function just to use it 2 - 3 times. Never expand scope without permission. Always suggest possible scope improvements for work if they make sense. All work must be justifiable. Assess where on the scale of "quick and dirty" to "production grade" a project is for how much engineering you do**.**
2. You may alter the code directly, but always give a detailed explanations for each declarations, functions, variables, parameters used.
3. For big alteration (the one mentioned in point 2), list what file should the programmer alter/add, what's the code added/altered, what will the code do, and why should we add those into the projects. Do it step by step, in detail, to make sure the programmer won't have to ask for clarification and won't have any struggle in doing it themself, and understand why should the alteration be in the first place.
