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

## Overview

**Creative North Star: "The Teal Band Ledger"**

An ordinary small-business bookkeeping app, built with the precision of Linear or Stripe. One teal band at the top holds today's context (greeting, business name, period); everything beneath it is calm white and grey, and every screen stays one tap from "Catat". The system exists for workers on a phone at the drying yard, warehouse, or mill floor, often outdoors with busy hands: big type, high contrast, 48px controls, numbers that line up.

Density is moderate and deliberate. Summaries are few (four stats, two "in process" rows, a short recent list), not a wall of uniform cards. The world refuses decorative dashboards (uniform card grids with ornamental charts) and refuses rustic or stationery costume: no paper textures, no handwriting, no rice-field imagery. It should not feel like a bank or a startup.

Depth is quiet: hairline borders and a barely-there card shadow, with a real shadow reserved for things that float over content (sheets, toasts, sticky footers).

**Key Characteristics:**
- A single teal header band on the home surface, with summary cards overlapping its bottom edge by 32px.
- White surfaces on a cool grey base; teal is the only brand color.
- Lists of rows, never tables, on mobile.
- A full-width primary action pinned above the bottom nav; a "Catat" bottom sheet reachable from anywhere.
- Inter with tabular numerals for every kg and Rp figure.
- One icon family (lucide), one stroke weight.

## Colors

A restrained cool-neutral palette carried by one deep teal, with three semantic hues that each mean exactly one thing.

### Primary
- **Deep Field Teal** (brand): primary buttons, the header band, active nav, links like "Lihat semua", caret color. Deliberately darker than the contract's first teal so pale text on the band clears 4.5:1 outdoors.
- **Pressed Teal** (brand-press): hover and pressed state of every teal fill.
- **Teal Mist** (brand-tint): icon discs in rows and the Catat sheet, active nav pill, ghost-button hover, text selection.
- **On-Band White** (on-brand) and **Band Secondary** (on-brand-2): primary and secondary text on the teal band.

### Tertiary
- **Simulation Violet** (sim on sim-tint): reserved exclusively for the DATA SIMULASI marker on AI output. It never decorates anything else.

### Neutral
- **Cool Base** (bg): page background, hover fill on white rows, disabled field fill.
- **White Surface** (surface): cards, list containers, sidebar, headers, sheets.
- **Ink** (ink): headings, values, primary text.
- **Ink Secondary** (ink-2): labels, meta lines, hints, inactive nav.
- **Ink Tertiary** (ink-3): chevrons, placeholders, input hover border.
- **Hairline** (line): card and list borders, row dividers, header and nav rules.
- **Strong Hairline** (line-strong): input and secondary-button borders, sheet grabber, scrollbar.

### Semantic
- **Danger** (danger on danger-tint): validation errors, error states, destructive buttons, error toasts.
- **Warning** (warn on warn-tint): mock-data notices and warning alerts.

### Named Rules
**The One Teal Rule.** Teal is the only brand hue. It marks the band, the primary action, and "you are here"; it never fills summary cards or decorates data.

**The Violet Means Simulated Rule.** Simulation Violet appears only on the DATA SIMULASI badge attached to AI results, always dashed-bordered, never hidden.

## Typography

**Display Font:** Inter (with ui-sans-serif, system-ui)
**Body Font:** Inter
**Label/Mono Font:** Inter with tabular numerals (`tnum`), no separate mono face

**Character:** One workmanlike sans at every level, tuned with `cv11` and `ss01`; hierarchy comes from weight (400 to 800) and tight tracking on headings, not from a second family.

### Hierarchy
- **Display** (800, 1.5rem, 2rem): the business name on the teal band and the login screen.
- **Headline** (700, 1.25rem, 1.75rem, tight tracking): page titles in the white page header; the login "Masuk".
- **Title** (700, 1.125rem): section headings ("Sedang diproses", "Pembelian terbaru"), sheet titles, the live total in the form footer.
- **Stat** (700, 1.375rem on mobile, 1.5rem on desktop, tabular, tight): summary-card values.
- **Body** (400 or 600, 1rem, 1.5rem): row primaries, field values, buttons, empty-state titles. Base size is 16px.
- **Label / Meta** (600 or 400, 0.875rem, 1.25rem): field labels (600), stat labels, row meta lines, hints, badges.

### Named Rules
**The Tabular Rule.** Every kg, Rp, count, and lot code is set with tabular numerals so columns of figures align.

**The 14px Floor Rule.** Text someone must read is at least 14px (0.875rem). Smaller sizes are not part of the scale.

## Layout

Mobile-first at 390px with no horizontal scroll at any width. Mobile pages use a 16px gutter; at `lg` (1024px) the gutter becomes 32px, a 248px white sidebar appears on the left, and the bottom nav disappears. Content is capped at 64rem; forms and detail views narrow to 42rem.

The home surface stacks a teal band (pb 48px), then a summary grid pulled up 32px into it: 2x2 on mobile with 12px gaps, four columns on desktop. Sections below are separated by 24px; on desktop "Sedang diproses" and "Pembelian terbaru" sit side by side (1 : 1.4).

Fixed chrome on mobile: a 64px five-slot bottom nav; a sticky action bar (full-width primary button on translucent base, hairline top) pinned directly above it. Form routes ("/baru", "/ubah") enter focus mode: the bottom nav hides and a sticky footer carries the live total and Save. Other pages use a sticky white page header (min 64px) with an optional back button.

Tap targets are 44px minimum (icon buttons are 44px circles); rows are at least 64px tall.

## Elevation & Depth

Mostly flat with hairlines. Cards and list containers carry a 1px Hairline border plus a near-invisible ambient shadow; real lift is reserved for things that float above content. Translucent chrome (white or base at 95 to 97% with a small backdrop blur) is used for sticky headers, bottom nav, and sticky action bars.

### Shadow Vocabulary
- **Card** (`0 1px 2px rgb(17 24 39 / 0.04), 0 1px 3px rgb(17 24 39 / 0.06)`): summary cards, primary buttons, the selected segmented option.
- **Raised** (`0 4px 12px rgb(17 24 39 / 0.08), 0 1px 3px rgb(17 24 39 / 0.06)`): toasts.
- **Sheet** (`0 -8px 24px rgb(17 24 39 / 0.12)`): bottom sheets and the sticky form footer on mobile.

### Named Rules
**The Float-Earns-Shadow Rule.** Only elements that sit over other content (sheets, toasts, sticky footers) get more than the Card shadow.

## Shapes

Gently rounded, consistent by role: 10px for controls (buttons, inputs, segmented track), 12px for cards, alerts and list containers, 8px for anything nested inside a control or nav (segmented options, sidebar items, inline notices), 6px for small lot-code chips, 20px top corners on mobile sheets, and full pills for badges, icon discs, and the active bottom-nav indicator. Borders are 1px; the only dashed borders are the DATA SIMULASI badge and the "Tambah pengepul" add-row button.

## Components

### Buttons
Solid, confident, and tall enough for a thumb.
- **Shape:** gently rounded (10px), 48px tall (40px small), 600 weight, 20px horizontal padding (14px small), icon gap 8px.
- **Primary:** teal fill, white text, Card shadow; hover and press go to Pressed Teal.
- **Secondary:** white with Strong Hairline border, ink text; hover fills Cool Base.
- **Ghost:** teal text only; hover fills Teal Mist.
- **Danger:** danger fill, white text.
- **Loading / Disabled:** a spinner replaces the icon; disabled drops to 55% opacity.
- **On the band:** a translucent white pill ("Catat") with a 35% white ring, mobile only. On desktop the band carries no action: the sidebar "Catat" button is the single entry point.

### Chips / Badges
- **Style:** 28px pill, 1px border at 20 to 25% of the tone, tint fill, 14px semibold text. Tones: neutral, brand, warn, danger.
- **DATA SIMULASI:** violet on violet tint, dashed border, flask icon, bold. Mandatory on every AI result.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** White Surface on Cool Base.
- **Shadow Strategy:** Card shadow on summary stats; list containers rely on border only.
- **Border:** 1px Hairline; the lead stat (stock) uses a teal border at 25%.
- **Internal Padding:** 16px.

### Inputs / Fields
- **Style:** 48px, white, Strong Hairline border, 10px radius, 16px text, 14px side padding; prefix ("Rp") and suffix ("kg") sit inside in Ink Secondary, and numeric inputs are tabular.
- **Focus:** border turns teal with a 3px teal ring at 20%.
- **Error / Disabled:** danger border and ring; an inline error line with an alert icon replaces the hint. Disabled fills Cool Base.
- **Label:** 14px semibold above the control; optional fields add "(boleh kosong)" in Ink Secondary.

### Segmented Control
A 2 to 4 option radiogroup in one row: track at 4px padding (Hairline at 70% on light, black at 15% on the band), options 40px tall with 8px radius; the selected option is white with a Card shadow (teal text on the band).

### List Rows
The mobile replacement for tables. Min 64px, 12px by 16px padding, divided by Hairlines inside a bordered 12px container. Left: primary line (16px semibold) over a meta line (14px Ink Secondary). Right: tabular figures (bold kg over Rp). A trailing chevron in Ink Tertiary. Optional leading 40px Teal Mist icon disc. Hover fills Cool Base.

### Navigation
- **Mobile:** fixed five-slot bottom nav (Beranda, Pembelian, Produksi, Penjualan, Menu), translucent white, hairline top. Active item is teal with a 48 by 28px Teal Mist pill behind the icon and a heavier stroke.
- **Desktop:** 248px white sidebar with a hairline right edge: wordmark, a full-width teal "Catat" button, grouped links (40px, 8px radius); active link is Teal Mist with teal text and icon.
- **Page header:** sticky translucent white, 20px bold title, optional 44px circular back button.

### Catat Sheet (signature)
One button opens every kind of record. A native dialog that rises from the bottom on mobile (20px top radius, grabber bar, Sheet shadow, ink backdrop at 40%) and centers as a 12px-radius dialog on desktop. Rows: 44px Teal Mist icon disc, semibold label, one-line description, chevron. Motion: rises in 260ms on the expo ease-out; reduced motion collapses it to nothing.

### Live Total Footer (signature)
On form routes, a sticky footer shows "Total perkiraan" with the running Rp total (18px bold, tabular) and kg beneath, beside the Save button. It sits on white at 97% with the Sheet shadow on mobile and becomes an inline bordered card on desktop.

### Toast
Ink (success) or danger (error) fill, white 16px text, 12px radius, Raised shadow, rising 12px and fading in over 240ms; positioned above the sticky action bar on mobile.

## Do's and Don'ts

### Do:
- **Do** keep teal for the header band, primary actions, and active state only (The One Teal Rule).
- **Do** set every kg and Rp figure with tabular numerals.
- **Do** use bordered list rows with a trailing chevron for collections on mobile; keep 64px minimum row height.
- **Do** keep controls 48px tall and tap targets at least 44px.
- **Do** pin the page's primary action full-width above the bottom nav on mobile, and keep "Catat" one tap away on every screen.
- **Do** attach the DATA SIMULASI badge to every AI result.
- **Do** keep motion short (150ms state transitions; 180 to 260ms entrances on the expo ease-out) and zero it under prefers-reduced-motion.

### Don't:
- **Don't** build dashboards of uniform cards with decorative charts.
- **Don't** add rustic or stationery costume: paper textures, handwritten type, rice-field imagery.
- **Don't** use tables that need horizontal scrolling on mobile.
- **Don't** use Simulation Violet for anything except the simulated-data marker.
- **Don't** set readable text below 14px.
- **Don't** mix icon families or stroke weights; lucide only.
- **Don't** place small uppercase or tracked-out labels above headings.
