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

- `src/app/(app)/`: pages requiring login (dashboard, transactions, reports)
- `src/app/login/`: public pages for login page
- `src/app/register/`: public pages for register page
- `src/components/ui/`: basic components (Button, Card, Badge), each type of components should be put on specified folder
- `src/components/widgets/`: dashboard bento cards, one file per widget
- `src/lib/`: pure helpers (formatting, cycle calculations, aggregation)
- `src/types/`: shared types (Transaction, Category, Cycle)

## Conventions

- Default Server Component; use `“use client”` only if state or events are required
- Component filenames use PascalCase; helper filenames use camelCase
- Currency is stored as an integer in Rupiah (no decimals); use `formatRupiah()` for formatting
- Dates use the helper in `src/lib/cycle.ts`; do not calculate manually
- Colors and radii follow the tokens in `tailwind.config` / `globals.css`; do not hardcode hex values

## Design pattern

Baseline taken from the dashboard. Reuse these values before introducing new ones.
Soft and flat: tinted surfaces, large radii, no borders or shadows on cards.

### Color

Token values live in `globals.css` (`@theme`, dark values in `.dark`). Avoid Tailwind palette colors (`slate-*`, `gray-*`). Use `panel` / `fg` instead of `white` / `black`; literal `white` / `black` only on surfaces that never change (`rail`, `accent`).

| Role                                                                                 | Class                                             |     |
| ------------------------------------------------------------------------------------ | ------------------------------------------------- | --- |
| Page background / main panel, popover, icon tile, track                              | `bg-canvas` / `bg-panel`                          |     |
| Primary text                                                                         | `text-fg` (body default, no class needed)         |     |
| Inverse (selected chip, active segment, avatar)                                      | `bg-fg text-panel`                                |     |
| Secondary text: on the white panel / on tinted cards                                 | `text-muted` / `text-ink`                         |     |
| Control background / hover                                                           | `bg-subtle` / `hover:bg-subtle-hover`             |     |
| Dark surface (sidebar, dark card, avatar)                                            | `bg-rail text-white`                              |     |
| On dark: secondary text / divider                                                    | `text-rail-muted` / `border-rail-line`            |     |
| Sidebar item: idle / hover / active                                                  | `text-rail-icon` / `bg-rail-active` / `bg-accent` |     |
| Hue family (each has `-subtle` surface / base soft fill / `-strong` icon + emphasis) | `orange`, `blue`, `mint`, `lilac`, `butter`       |     |
| Semantic hues: expense / income (only where money direction matters)                 | `orange` / `blue`                                 |     |
| Decorative hues: analytical cards, no meaning; neighbours must differ                | `mint`, `lilac`, `butter`                         |     |
| Amount on dark: zero or above / negative                                             | `text-positive` / `text-warning`                  |     |

- Each card uses one hue: subtle surface, strong accent for its icon and bars
- Shades within a category come from opacity (`bg-blue`, `bg-blue/60`, `bg-blue/30`), not new colors
- `positive` and `warning` are pale: dark surfaces only
- Text on pastel is always black or `text-ink`; never use a soft hue for text
- Bars whose length is the data use `-strong` or `-strong/70` (≥ 3:1); soft fills only for composition with white gaps and a legend that states the values
- Multi-series cards (e.g. Spending mix) sit on neutral `bg-subtle`; each series keeps its own fixed hue

### Radius

| Class                  | Use                            |
| ---------------------- | ------------------------------ |
| `rounded-panel` (32px) | App shell: sidebar, main panel |
| `rounded-card` (28px)  | Widget cards                   |
| `rounded-3xl` (24px)   | Popovers, sidebar items        |
| `rounded-xl` (12px)    | Icon tile inside a card        |
| `rounded-full`         | Buttons, pills, avatar, bars   |
| `rounded-[2px]`        | Legend swatch                  |

### Spacing

Use `gap` on flex/grid for spacing between siblings. Margin is for exceptions: `mt-auto` pins card footers to the bottom, small `mt`/`mb` inside popovers.

| Where                            | Classes                                                                       |
| -------------------------------- | ----------------------------------------------------------------------------- |
| App shell                        | `gap-4 p-4 sm:p-6`                                                            |
| Main panel                       | `px-5 py-6 sm:px-8 sm:py-7`                                                   |
| Page sections (header → content) | `flex flex-col gap-6`                                                         |
| Page header                      | `flex-wrap items-center justify-between gap-4`, controls `gap-2`              |
| Widget grid                      | `grid grid-cols-12 gap-4`                                                     |
| Card                             | `p-6 gap-[18px] min-h-[250px]`                                                |
| Card header (icon tile + title)  | `gap-3`                                                                       |
| Inside a card block              | `gap-2` (`gap-3` bar to legend, `gap-2.5` legend rows, `gap-1` label + value) |
| Sidebar                          | `p-3 gap-3`, items `p-4`                                                      |
| Popover                          | `p-4`, `mt-2` from its trigger                                                |

### Typography

Plus Jakarta Sans (`font-sans`).

| Use              | Classes                                                               |
| ---------------- | --------------------------------------------------------------------- |
| Page title       | `text-title font-extrabold`                                           |
| Card title       | `font-bold` (16px)                                                    |
| Hero amount      | `text-4xl font-extrabold tracking-[-0.03em] leading-[1.05]`           |
| Secondary amount | `text-xl font-bold`                                                   |
| Control label    | `text-sm font-semibold`                                               |
| Card body        | `text-[13px] text-ink`, key figures in `<strong className="text-fg">` |
| Caption          | `text-xs`                                                             |

Always add `tabular-nums` to amounts and to percentages that stand out as figures.

### Components

- Card: use `Card` from `components/ui/Card.tsx` (shell, icon tile, title). The widget passes the surface color via `className` and the emphasis color via `iconClassName`; the page passes the grid span, default `col-span-12 md:col-span-6 xl:col-span-4`
- Header control: `h-12 rounded-full bg-subtle`, `px-4`; icon-only is `size-12`
- Small icon button (popover): `size-9 rounded-full`
- Bars: `h-2.5 rounded-full`, white track on tinted cards; use `ProgressBar` / `StackedBar`
- Popover: `rounded-3xl bg-panel shadow-xl ring-1 ring-black/5`, the only elevated surface
- Icons: `lucide-react`, `size={18}` (sidebar `size={20}`)
- Motion: `transition-colors` on hover; popovers fade and scale from 95% over 200ms `ease-out`
- Loading: `Suspense` fallback with `animate-pulse`, matching the final element's size and radius

## Rules

1. Always hold a You Arent Gonna Need it mentality. Do not overengineer. Never create a function just to use it 2 - 3 times. Never expand scope without permission. Always suggest possible scope improvements for work if they make sense. All work must be justifiable. Assess where on the scale of "quick and dirty" to "production grade" a project is for how much engineering you do**.**
2. Never write directly into the codebase if the changes will alter system flow. The only permissable direct alteration of files are only to change styling of the UI, mock data, or small tweak (refactor) of functions/declarations that will saves time instead of writing it manually.
3. For big alteration (the one mentioned in point 2), list what file should the programmer alter/add, what's the code added/altered, what will the code do, and why should we add those into the projects. Do it step by step, in detail, to make sure the programmer won't have to ask for clarification and won't have any struggle in doing it themself, and understand why should the alteration be in the first place.
