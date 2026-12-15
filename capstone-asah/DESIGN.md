---
name: UD Untung Lestari
description: Pencatatan gabah ke beras untuk satu penggilingan, dibaca dan diisi dari ponsel di lapangan.
colors:
  brand: "#0b6e5a"
  brand-press: "#085646"
  brand-tint: "#e4f2ee"
  on-brand: "#ffffff"
  on-brand-2: "#d2ede6"
  bg: "#f6f7f9"
  surface: "#ffffff"
  ink: "#111827"
  ink-2: "#4b5563"
  ink-3: "#6b7280"
  line: "#e5e7eb"
  line-strong: "#d1d5db"
  danger: "#b42318"
  danger-tint: "#fef3f2"
  warn: "#b54708"
  warn-tint: "#fffaeb"
  sim: "#5b3fd1"
  sim-tint: "#f1eefc"
typography:
  display:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: "2rem"
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: "1.75rem"
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: "1.625rem"
  stat:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: "2rem"
    letterSpacing: "-0.025em"
    fontFeature: "\"tnum\""
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: "1.5rem"
    fontFeature: "\"cv11\", \"ss01\""
  body-strong:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: "1.5rem"
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: "1.25rem"
  meta:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
rounded:
  chip: "6px"
  inner: "8px"
  control: "10px"
  card: "12px"
  sheet: "20px"
  full: "9999px"
spacing:
  gutter: "16px"
  gutter-desktop: "32px"
  stack-sm: "12px"
  stack-md: "24px"
  control-h: "48px"
  control-h-sm: "40px"
  row-min-h: "64px"
  nav-h: "64px"
  sidebar-w: "248px"
  content-max: "64rem"
  form-max: "42rem"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.brand-press}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-secondary-hover:
    backgroundColor: "{colors.bg}"
  button-ghost:
    textColor: "{colors.brand}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-ghost-hover:
    backgroundColor: "{colors.brand-tint}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.control}"
    height: "48px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "48px"
  segmented:
    backgroundColor: "{colors.line}"
    rounded: "{rounded.control}"
    padding: "4px"
  segmented-option-on:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.inner}"
    height: "40px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "16px"
  list-row:
    backgroundColor: "{colors.surface}"
    padding: "12px 16px"
    height: "64px"
  badge-brand:
    backgroundColor: "{colors.brand-tint}"
    textColor: "{colors.brand}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    height: "28px"
  badge-simulasi:
    backgroundColor: "{colors.sim-tint}"
    textColor: "{colors.sim}"
    rounded: "{rounded.full}"
    height: "28px"
  header-band:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
  nav-item-active:
    backgroundColor: "{colors.brand-tint}"
    textColor: "{colors.brand}"
    rounded: "{rounded.inner}"
    height: "40px"
---

# Design System: UD Untung Lestari

<!-- impeccable:design-map -->
Name: UD Untung Lestari
Colors: primary: brand #0b6e5a; tertiary: sim #5b3fd1; neutral: bg #f6f7f9; semantic: danger #b42318; primary: brand-press #085646; primary: brand-tint #e4f2ee; primary: on-brand #ffffff (+11 more in the sidecar)
Fonts: Inter (display, headline, title, stat, body, body-strong, label, meta)
Spacing: gutter 16px, gutter-desktop 32px, stack-sm 12px, stack-md 24px, control-h 48px, control-h-sm 40px, row-min-h 64px, nav-h 64px, sidebar-w 248px, content-max 64rem, form-max 42rem
Radius: chip 6px, inner 8px, control 10px, card 12px, sheet 20px, full 9999px
North Star: "The Teal Band Ledger"
Rules:
- The One Teal Rule. Teal is the only brand hue.
- The Violet Means Simulated Rule. Simulation Violet appears only on the DATA SIMULASI badge attached to AI results, always dashed-bordered, never hidden.
- The Tabular Rule. Every kg, Rp, count, and lot code is set with tabular numerals so columns of figures align.
- The 14px Floor Rule. Text someone must read is at least 14px (0.875rem).
- The Float-Earns-Shadow Rule. Only elements that sit over other content (sheets, toasts, sticky footers) get more than the Card shadow.
Elevation:
- Card: 0 1px 2px rgb(17 24 39 / 0.04), 0 1px 3px rgb(17 24 39 / 0.06)
- Raised: 0 4px 12px rgb(17 24 39 / 0.08), 0 1px 3px rgb(17 24 39 / 0.06)
- Sheet: 0 -8px 24px rgb(17 24 39 / 0.12)
Don't:
- Don't build dashboards of uniform cards with decorative charts.
- Don't add rustic or stationery costume: paper textures, handwritten type, rice-field imagery.
- Don't use tables that need horizontal scrolling on mobile.
- Don't use Simulation Violet for anything except the simulated-data marker.
- Don't set readable text below 14px.
- Don't mix icon families or stroke weights; lucide only.
- Don't place small uppercase or tracked-out labels above headings.
Do:
- Do keep teal for the header band, primary actions, and active state only (The One Teal Rule).
- Do set every kg and Rp figure with tabular numerals.
- Do use bordered list rows with a trailing chevron for collections on mobile; keep 64px minimum row height.
- Do keep controls 48px tall and tap targets at least 44px.
- Do pin the page's primary action full-width above the bottom nav on mobile, and keep "Catat" one tap away on every screen.
- (+2 more)
Full: .impeccable/design-full.md (read a section when you need its detail)
