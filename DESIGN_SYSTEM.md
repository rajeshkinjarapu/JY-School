# JY School ERP — Design System Guide (For Antigravity & Claude)

Follow these standards on every new or redesigned web screen so the entire ERP stays crisp, modern, consistent, and premium (Linear / Stripe / Notion quality).

---

## 1. Installed Core UI Stack
- **Tailwind CSS v4** (`frontend/src/index.css`)
- **Lucide Icons** (`lucide-react`) — never use emoji icons for core UI actions/navigation
- **Motion** (`framer-motion`) — subtle transitions (`duration: 0.25–0.4s`), never heavy distracting loops inside forms/tables
- **shadcn/ui Primitives** (`frontend/src/components/shadcn/`) + `cn()` (`frontend/src/lib/utils.ts`)
- **Sonner Toasts** (`import { toast } from 'sonner'`) — mounted globally in `App.tsx` (existing `react-hot-toast` stays active for backward compatibility)

---

## 2. Typography & Spacing Tokens
- **UI Font:** `Plus Jakarta Sans` (already loaded in `index.css`)
- **Numbers / IDs / Marks / Amounts:** Always apply `tabular-nums` so columns align vertically
- **Page Canvas:** Soft light background (`bg-[#F5F7FF]` or `bg-[#F4F7FC]`), clean white cards (`bg-white/95`)
- **Borders & Radii:** Cards `rounded-2xl` with `ring-1 ring-slate-200/80` (or `border-slate-200/80`); Buttons/Inputs `rounded-xl`; Badges `rounded-full`
- **Padding:** Page container `p-3 sm:p-4 lg:p-5`, Cards `p-5`

---

## 3. Color Semantics
- **Primary / Brand:** `indigo-600` → `violet-600`
- **Success / Paid / Active:** `emerald-600` (`bg-emerald-50 text-emerald-700 ring-emerald-200`)
- **Warning / Pending / Fix:** `amber-600` (`bg-amber-50 text-amber-800 ring-amber-200`)
- **Danger / Delete / Unpaid:** `rose-600` (`bg-rose-50 text-rose-700 ring-rose-200`)
- **Info / Secondary:** `sky-600` (`bg-sky-50 text-sky-700 ring-sky-200`)
- **Neutral Text:** Headings `text-slate-900`, Labels `text-slate-600`, Muted `text-slate-400`

---

## 4. Reusable Primitives (Always Prefer These!)
Import from `frontend/src/components/shadcn`:
- `<Button variant="default | gradient | secondary | outline | ghost | success | destructive" size="sm | default | lg | icon" />`
- `<Card>`, `<CardHeader>`, `<CardTitle>`, `<CardDescription>`, `<CardContent>`, `<CardFooter>`
- `<Badge variant="default | secondary | success | warning | danger | info | outline" />`
- `<Switch checked={...} onCheckedChange={...} />`
- `<ConfirmDialog open={...} onOpenChange={...} title="..." description="..." onConfirm={...} />` — **use instead of `window.confirm()`!**

---

## 5. UX & Layout Rules
- **No overflowing horizontal tab bars** when there are >4 sections — use a **Card Hub grid** (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`) opening dedicated full-screen views with `← Back` + breadcrumb!
- **Public Website / Login / Promo pages only:** Magic UI / Aceternity UI / React Bits visual effects are great here.
- **Daily ERP modules (Students, Fees, Marks, OMR, Settings):** Keep layouts fast, clean, high-contrast, light-theme, and distraction-free (zero 3D/heavy glow clutter).
- **Empty states & loading states:** Always show a clean icon + short action message or `<LoadingSpinner />`.
- **English-only UI strings** across all JSX/TSX/Dart source code.
