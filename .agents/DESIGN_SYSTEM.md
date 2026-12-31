# JY School ERP — Lovable-Level Design System & Blueprint

> **Mandatory Reference for Every New or Redesigned Web Page (`frontend/src/`)**
> Whenever creating or upgrading any page in the JY School Web ERP, follow every rule in this document strictly. The visual bar is **Linear / Stripe / Notion / Lovable AI** — calm neutral surfaces, crisp 1px borders, clear typography hierarchy, generous whitespace, smooth micro-motion, and layout variety tailored to the data.

---

## 1. Golden Rules (Zero Exceptions)

1. **English-Only UI:** Every visible label, button, placeholder, badge, tooltip, toast, and empty state in `frontend/`, `backend/`, and `flutter_mobile/` MUST be clear, professional English.
2. **Real API Data Only:** Never ship fake/hardcoded placeholder data for production views. Every stat, chart, list, and badge must come from real API endpoints (with clean `Skeleton` loading and `EmptyState` fallbacks).
3. **Standard Unified Header + Rich, Dimensional Bento Canvas (NOT Flat Wireframes!):**
   - **Header Consistency (Strict User Preference):** ALWAYS use the standard **`<PageHeader />`** (`from-[#0E2666] via-[#0B1F54] to-[#081742]`, matching the navy sidebar across every page in the ERP) unless the user explicitly asks for a custom header. Place crisp primary white action buttons and translucent glass secondary buttons inside `<PageHeader action={...} />`.
   - Use `.ds-canvas` (`#F8FAFC` light / `#0B1120` dark) for the workspace canvas — clean enough for cards to pop, **but NEVER make cards look like flat black-and-white wireframes!**
   - Give KPI tiles and spotlight cards **rich visual depth**: soft tinted gradient washes, glossy gradient icon squares with colored drop shadows, crisp hover lift, bold `ds-tabular` numbers, and micro-status pills.
   - **Zero Dead Empty Space:** Never strand 1–2 cards alone in a 4-column grid! Use **asymmetric Bento layouts** (e.g., Featured Hero Spotlight on the left + Live Upcoming / Quick Insights / `Recharts` real-data mini chart on the right) so every viewport feels full, intentional, and executive-grade.
4. **Use the Shared Design System Primitives:**
   - Always import from `frontend/src/components/design-system` using **relative paths** (e.g., `../../components/design-system`).
   - **NO `@/` alias** exists in `tsconfig.app.json` / `vite.config.ts`.
   - **`verbatimModuleSyntax: true`:** Always use `import type { ... }` for type-only imports.
5. **Single Toast & Dialog System:**
   - Use **`toast` from `'sonner'`** (`SonnerToaster` is already mounted globally in `App.tsx`). **DO NOT** use `react-hot-toast` or browser `alert()` in new/upgraded pages.
   - Use **`<ConfirmDialog />`** (`@radix-ui/react-alert-dialog`) instead of `window.confirm()`.
   - Use **`<Dialog />`** / **`<Sheet />`** (`vaul` drawer or slide-over) instead of `react-modal` or full-page reloads for quick details/forms.
6. **Vite 8 (Rolldown) + React 19 Safety:**
   - **NEVER** import `react-countup` (causes `Minified React error #130` in production!). Always use `<AnimatedNumber />` from `components/design-system` (built natively with `framer-motion` `animate`).
7. **Phone Simulator Embed Compatibility:**
   - `<SaaSPageHeader />` automatically hides itself when `?embed=1` or `window.name === 'jy-phone-preview'` is active, matching `PageHeader.tsx`.
8. **Zero Regression Protection:**
   - **NEVER** modify or break the MCQ Paper Generator (`printPaper`, `LiveLatexPreview`, `/api/generated-papers/${paperId}`) or any existing API contract while upgrading UI.
   - Do **NOT** touch legacy pages unless explicitly requested; apply this design system to **all new pages** and any page scheduled for redesign.

---

## 2. Semantic Design Tokens (`frontend/src/index.css`)

All semantic CSS variables are defined for both Light (`:root`) and Dark (`.dark`) modes:

| Token | Light | Dark | Purpose |
| :--- | :--- | :--- | :--- |
| `--ds-bg` | `#F8FAFC` | `#0B1120` | Calm app canvas |
| `--ds-surface` | `#FFFFFF` | `#111827` | Cards, drawers, modals, inputs |
| `--ds-surface-muted` | `#F1F5F9` | `#1E293B` | Subtle chips, table headers, skeleton base |
| `--ds-surface-hover` | `#F8FAFC` | `#1E293B` | Hover surface for rows/list items |
| `--ds-border` | `#E2E8F0` | `#1E293B` | Crisp `1px` default card/divider border |
| `--ds-border-strong` | `#CBD5E1` | `#334155` | Hover/focused borders |
| `--ds-fg` | `#0F172A` | `#F8FAFC` | Primary headings & data text |
| `--ds-fg-muted` | `#64748B` | `#94A3B8` | Subtitles, metadata, helper copy |
| `--ds-fg-subtle` | `#94A3B8` | `#64748B` | Placeholders, disabled labels |
| `--ds-primary` | `#4F46E5` | `#6366F1` | Brand accent (1–2 key actions per screen) |
| `--ds-primary-hover` | `#4338CA` | `#818CF8` | Primary hover state |
| `--ds-primary-soft` | `#EEF2FF` | `rgba(99,102,241,0.16)` | Active pill tint / soft icon badge |
| `--ds-ring` | `rgba(79,70,229,0.28)` | `rgba(129,140,248,0.35)` | Accessible focus ring |
| `--ds-shadow-xs` | `0 1px 2px rgba(15,23,42,0.04)` | subtle dark shadow | Resting cards |
| `--ds-shadow-sm` | `0 2px 6px rgba(15,23,42,0.06)` | subtle dark shadow | Hover cards / dropdowns |
| `--ds-shadow-md` | `0 10px 30px -12px rgba(15,23,42,0.14)` | deeper dark shadow | Modals / floating popovers |

### Helper Utility Classes (in `index.css`)
- `.ds-canvas` — Sets background `var(--ds-bg)` and text `var(--ds-fg)`.
- `.ds-card` — White/dark surface, `1px solid var(--ds-border)`, `rounded-2xl`, `--ds-shadow-xs`.
- `.ds-card-interactive` — `.ds-card` plus smooth hover border & lift transition.
- `.ds-dot-grid` — Subtle designer dot-grid canvas for studio/preview panels.
- `.ds-tabular` — Applies `font-variant-numeric: tabular-nums` (use on ALL numbers, fees, ranks, counts, dates).
- `.ds-skeleton` — Smooth neutral shimmer gradient animation.

> **Important Legacy CSS Note:** `frontend/src/index.css` contains a global desktop media query that reduces `.p-6` → `1rem !important`, `.p-8` → `1.25rem !important`, and `.gap-6` → `1rem !important` at `>= 1024px`. Use `p-5` / `gap-4` / `gap-5` (or explicit arbitrary classes like `p-[22px]` / `gap-[20px]`) inside new design-system components when exact Lovable-style breathing room is desired.

---

## 3. Typography & Spacing Discipline

- **Font Family:** `Plus Jakarta Sans` (already loaded via `@theme --font-sans`).
- **Avoid `font-black` overuse!** Reserve heavy weights strictly for big hero KPI figures or rare display numbers.

| Role | Classes | Example |
| :--- | :--- | :--- |
| Page Title | `text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50` | `Announcements` |
| Page Subtitle | `text-sm text-slate-500 dark:text-slate-400` | `Schedule notices & track parent delivery` |
| Section Heading | `text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100` | `Recent Activity` |
| Micro Label / Eyebrow | `text-[11px] font-semibold uppercase tracking-wider text-slate-500` | `TOTAL COLLECTED` |
| KPI Value | `text-2xl sm:text-3xl font-bold tracking-tight ds-tabular` | `₹4,82,500` |
| Body Copy | `text-sm leading-relaxed text-slate-600 dark:text-slate-300` | Card descriptions |
| Badges / Pills | `text-[11px] font-medium` | `Published`, `+12.4%` |

- **Spacing Rhythm:**
  - Page container: `PageContainer` (`max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5`)
  - Card internal padding: `p-5` (or `p-[22px]` for spacious hero cards)
  - Section vertical spacing: `space-y-5`
  - Grid gap: `gap-4` (compact) or `gap-[20px]` (editorial bento)
  - Border radius: `rounded-2xl` (cards/modals), `rounded-xl` (buttons/inputs/inner items), `rounded-full` (status pills/avatars)

---

## 4. Reusable Component Library (`frontend/src/components/design-system/`)

Import with a **relative path** to `components/design-system`:

| Component | Powered By | Key Props / Variants |
| :--- | :--- | :--- |
| `Button` | `cva` + `lucide-react` | `variant`: `primary \| secondary \| outline \| ghost \| destructive \| link`; `size`: `sm \| md \| lg \| icon`; `loading?: boolean` |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | Semantic `.ds-card` | `interactive?: boolean` |
| `StatCard` | `Card` + `AnimatedNumber` + trend pill | `label`, `value`, `prefix`, `suffix`, `trend`, `trendDirection`, `icon`, `tone` |
| `Badge` | `cva` | `variant`: `default \| primary \| success \| warning \| destructive \| info \| outline`, optional `dot?: boolean` |
| `Input`, `Textarea`, `Label`, `SearchInput` | Clean accessible inputs | `SearchInput` supports instant clear button & `shortcut` hint (e.g. `Ctrl K`) |
| `Skeleton`, `SkeletonCard`, `SkeletonTable` | `.ds-skeleton` shimmer | Use instead of centered spinning text during loads |
| `EmptyState` | Crisp icon badge + CTA | `icon`, `title`, `description`, `action`, `compact?: boolean` |
| `Tabs` | `framer-motion` `layoutId` | `variant`: `pill \| underline`; smooth gliding active indicator |
| `Tooltip` | `@radix-ui/react-tooltip` | `content`, `side`, `delayDuration` (auto-wrapped in `TooltipProvider`) |
| `Dialog` / `ConfirmDialog` | `@radix-ui/react-dialog` & `react-alert-dialog` | Branded accessible modals & destructive confirmation |
| `Sheet` | `framer-motion` slide-over drawer | `side`: `right \| left \| bottom`; ESC close, backdrop blur, body scroll lock |
| `AnimatedNumber` | `framer-motion` `animate()` | **Safe replacement for `react-countup`**; renders `ds-tabular` numbers |
| `SaaSPageHeader` | Clean sticky top bar | `title`, `subtitle`, `icon`, `breadcrumb`, `badge`, `actions` (auto-hides in phone embed mode) |
| `PageContainer` | Responsive shell wrapper | `size`: `default \| wide \| full` |

---

## 5. Approved Installed Libraries (Use — Don't Add AntD / MUI!)

| Need | Use (Already Installed in `frontend/package.json`) | Avoid |
| :--- | :--- | :--- |
| Components / Accessibility | `@radix-ui/*` + `class-variance-authority` + `clsx` + `tailwind-merge` | `antd`, `@mui/material`, `react-modal` |
| Animations & Number Counters | `framer-motion` + `<AnimatedNumber />` | `react-countup` (breaks in Vite 8 prod!) |
| Data Tables | `@tanstack/react-table` | Raw unstyled `<table>` for complex lists |
| Charts & Sparklines | `recharts` | Hand-drawn SVG bars / ApexCharts |
| Slide-over Drawers / Sheets | `<Sheet />` (`framer-motion`) or `vaul` (mobile bottom sheets) | Full-page jumps for quick edits |
| Command Palette (`Ctrl+K`) | `cmdk` | Browser `prompt()` |
| Drag & Drop | `@dnd-kit/core`, `@dnd-kit/sortable` | Legacy HTML5 drag hacks |
| Icons | `lucide-react` (`strokeWidth={1.75}`–`2`) | Mixed icon packs / raw emojis as primary UI icons |
| Toasts | `sonner` (`toast.success / error / loading`) | `react-hot-toast` |
| Rich Empty/Success Illustrations | `lottie-react` (sparingly) | Heavy GIFs |

---

## 6. The 4 Lovable Layout Archetypes (Break the Cookie-Cutter Pattern!)

Pick the layout that best fits each module's task — **never** force every page into `Dark Header → White Box → Plain Table`:

1. **Executive Bento Dashboard** *(Dashboard, Finance Overview, Attendance Summary)*
   - Row 1: 4 equal `StatCard` KPIs (`grid-cols-2 lg:grid-cols-4 gap-4`).
   - Row 2: Asymmetric Bento (`lg:grid-cols-12 gap-[20px]`) → `col-span-8` primary `Recharts` area/bar chart card + `col-span-4` live feed / quick actions / breakdowns.
   - Row 3: Compact sortable recent activity table or upcoming schedule strip.
2. **Pro Directory + Slide-over Detail** *(Students, Teachers, Classes, Fees Ledger, Announcements)*
   - Clean `SaaSPageHeader` with primary CTA (`+ Add ...`) + secondary action (`Export`).
   - Inline toolbar card: `SearchInput` + animated `Tabs` or filter chips + view toggle (`List / Grid`).
   - `@tanstack/react-table` crisp table (sticky subtle header, `ds-tabular` numeric columns, status `Badge`, hover highlight).
   - Clicking a row opens a **`<Sheet />` right-side detail/edit drawer** — fast, fluid, zero context loss!
3. **Split Full-Height Studio Workspace** *(App Module Icon Studio, Website Builder, Report Designer, Paper Preview)*
   - Desktop left sidebar auto-hidden (toggleable button in header).
   - Full viewport height (`lg:h-screen flex flex-col overflow-hidden`).
   - Left/Center scrollable editor controls + Right `.ds-dot-grid` live interactive preview canvas.
4. **Pipeline / Action Board** *(Admissions Enquiries, Leave Approvals, Fee Follow-ups, Gate Pass)*
   - Top KPI strip + search/filter bar.
   - Clean horizontal columns (`New → Contacted → Review → Approved`) or priority card grid with 1-click quick actions and status `Badge` dots.

---

## 7. Mandatory States & Polish Checklist

Every new or redesigned page MUST include:
- [ ] **Loading State:** `<SkeletonCard />` / `<SkeletonTable />` (no blank screen or plain `"Loading..."`).
- [ ] **Empty State:** `<EmptyState />` with helpful copy and primary CTA button.
- [ ] **Error State:** Clear inline error card with a `Retry` button + `toast.error(...)` via `sonner`.
- [ ] **Success Feedback:** Crisp `toast.success(...)` via `sonner` on create/update/delete.
- [ ] **Destructive Safety:** `<ConfirmDialog />` for delete/reset actions (never `window.confirm()`).
- [ ] **Tabular Numbers:** `ds-tabular` on all counts, fees, percentages, IDs, dates.
- [ ] **Mobile Responsiveness:** Stack cleanly at `360px–390px`, touch-friendly buttons (`min-h-[36px]–[40px]`), horizontal table scroll wrapper (`overflow-x-auto`).
- [ ] **Dark Mode Parity:** Use semantic classes (`bg-[var(--ds-surface)]`, `border-[var(--ds-border)]`, `text-[var(--ds-fg)]`, or paired `dark:` utilities).
- [ ] **Subtle Motion:** Gentle staggered entrance (`framer-motion` `initial={{ opacity: 0, y: 8 }}` `animate={{ opacity: 1, y: 0 }}`), crisp `150ms–220ms` transitions, no flashy/distracting bouncing.

---

## 8. Copy-Paste Starter Template (Lovable-Style Page)

```tsx
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Users, TrendingUp, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  StatCard,
  Badge,
  SearchInput,
  Tabs,
  Sheet,
  EmptyState,
  SkeletonCard,
  SaaSPageHeader,
  PageContainer,
} from '../../components/design-system';

export const ExampleModulePage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const loading = false;

  return (
    <div className="ds-canvas min-h-full">
      <SaaSPageHeader
        title="Module Title"
        subtitle="Clear one-line summary of what staff manage here."
        icon={<Users className="w-4 h-4" />}
        badge={<Badge variant="primary" dot>Live</Badge>}
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setDrawerOpen(true);
              toast.success('Ready to create a new record');
            }}
          >
            <Plus className="w-4 h-4" />
            Add New
          </Button>
        }
      />

      <PageContainer>
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="space-y-5"
          >
            {/* Row 1: Bento KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Total" value={1240} icon={<Users className="w-4 h-4" />} tone="primary" trend="+8.2%" trendDirection="up" />
              <StatCard label="Active" value={1198} icon={<CheckCircle2 className="w-4 h-4" />} tone="success" trend="96.6%" trendDirection="up" />
              <StatCard label="Pending" value={42} icon={<Clock className="w-4 h-4" />} tone="warning" trend="-4" trendDirection="down" />
              <StatCard label="Growth" value={14.5} decimals={1} suffix="%" icon={<TrendingUp className="w-4 h-4" />} tone="info" />
            </div>

            {/* Row 2: Filter Toolbar + Main Card */}
            <Card>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle>Directory</CardTitle>
                  <CardDescription>Search, filter, and inspect records in a quick drawer.</CardDescription>
                </div>
                <div className="flex items-center gap-2.5">
                  <Tabs
                    value={tab}
                    onValueChange={setTab}
                    layoutId="example-tabs"
                    items={[
                      { value: 'all', label: 'All' },
                      { value: 'active', label: 'Active' },
                      { value: 'pending', label: 'Pending' },
                    ]}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <SearchInput
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onClear={() => setSearch('')}
                  placeholder="Search records..."
                  className="max-w-sm"
                />
                <EmptyState
                  icon={<Users className="w-5 h-5" />}
                  title="No records found"
                  description="Connect this state to your real API response and adjust filters."
                  action={<Button variant="outline" size="sm" onClick={() => setSearch('')}>Clear filters</Button>}
                />
              </CardContent>
            </Card>
          </motion.div>
        )}
      </PageContainer>

      <Sheet
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Quick Action Drawer"
        description="Edit or create records without leaving the list."
      >
        <p className="text-sm text-[var(--ds-fg-muted)]">Drawer form content goes here.</p>
      </Sheet>
    </div>
  );
};
```

---

## 9. Pre-Flight Code Verification Checklist

Before finishing any UI task:
1. All imports use **relative paths** (never `@/`).
2. All type-only imports use **`import type { ... }`** (`verbatimModuleSyntax: true`).
3. No `react-countup`, no `react-hot-toast`, no `window.confirm()`, no Telugu visible text.
4. Balanced JSX tags, commas, quotes, and no missing `lucide-react` imports.
5. Numeric values use `ds-tabular` / `<AnimatedNumber />`.
6. Tested layout mentality for both `390px` mobile and `1440px` desktop + dark mode.
7. MCQ Paper Generator (`printPaper`, `LiveLatexPreview`, `/api/generated-papers/${paperId}`) completely untouched.
