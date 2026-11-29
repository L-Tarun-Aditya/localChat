---
name: Serene Breath
colors:
  surface: '#fdf8f6'
  surface-dim: '#ddd9d7'
  surface-bright: '#fdf8f6'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f7f3f0'
  surface-container: '#f2edeb'
  surface-container-high: '#ece7e5'
  surface-container-highest: '#e6e2df'
  on-surface: '#1c1b1a'
  on-surface-variant: '#404943'
  inverse-surface: '#31302f'
  inverse-on-surface: '#f4f0ee'
  outline: '#707973'
  outline-variant: '#bfc9c1'
  surface-tint: '#2c694d'
  primary: '#115238'
  on-primary: '#ffffff'
  primary-container: '#2e6b4f'
  on-primary-container: '#a9e9c6'
  inverse-primary: '#95d4b2'
  secondary: '#994619'
  on-secondary: '#ffffff'
  secondary-container: '#ff9561'
  on-secondary-container: '#752d00'
  tertiary: '#3c4c43'
  on-tertiary: '#ffffff'
  tertiary-container: '#54645b'
  on-tertiary-container: '#cee0d4'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#b0f1cd'
  primary-fixed-dim: '#95d4b2'
  on-primary-fixed: '#002113'
  on-primary-fixed-variant: '#0e5137'
  secondary-fixed: '#ffdbcc'
  secondary-fixed-dim: '#ffb694'
  on-secondary-fixed: '#351000'
  on-secondary-fixed-variant: '#7a2f01'
  tertiary-fixed: '#d5e7db'
  tertiary-fixed-dim: '#b9cbbf'
  on-tertiary-fixed: '#101f17'
  on-tertiary-fixed-variant: '#3a4a42'
  background: '#fdf8f6'
  on-background: '#1c1b1a'
  surface-variant: '#e6e2df'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '600'
    lineHeight: 52px
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '500'
    lineHeight: 32px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 30px
    letterSpacing: 0em
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
    letterSpacing: 0em
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.03em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.5rem
  space-xs: 0.375rem
  space-sm: 0.75rem
  space-md: 1.25rem
  space-lg: 1.75rem
  space-xl: 2.5rem
---

## Brand & Style

This design system establishes an ultra-minimalist, quiet, and deeply humane mobile companion interface. Built around principles of restraint, warmth, and breathing room, the aesthetic eliminates visual noise, technical jargon, and industrial density in favor of calm hospitality.

### Emotional Disposition
- **Quiet Reassurance:** The interface never screams, alerts aggressively, or forces urgency. Interactions feel deliberate, gentle, and unhurried.
- **Approachable Companion:** Replaces cold, mechanical AI visual tropes (glowing neon gradients, robotic brackets, dense telemetry) with natural, tactile, organic calm reminiscent of handmade paper, warm stone, and earthen pigments.
- **Cultural Rootedness:** Subtly infused with an Indian warmth through earthy terracotta and herbal sage notes, avoiding cliché decorative motifs while retaining a hospitable, mindful aura.

### Design Movement
**Organic Warm Minimalism:** Uncluttered layouts with generous negative space, gentle tonal surfaces, pure organic pill geometry, and soft, low-contrast boundaries that let thought and conversation take center stage.

## Colors

The palette is rooted in muted organic tones that honor warm natural light and calm botanical notes.

### Core Roles
- **Base Canvas (`#FAF8F5`):** A soft, warm off-white that creates comfort and prevents ocular fatigue. Avoid stark `#FFFFFF` anywhere on large structural surfaces.
- **Surface Elevated (`#FFFFFF` with 70% opacity or pure solid `#F3EFEA`):** Tonal substrate for nested cards and conversational bubbles.
- **Primary Herb / Sage (`#2E6B4F`):** Deep botanical green used for focal affirmative actions, primary conversational indicators, and active state highlights.
- **Primary Container (`#DCEEE2`):** Soft herbal mint wash for pill containers, subtle chip backgrounds, and highlighted response cards.
- **Secondary Terracotta (`#D97746`):** Grounded clay warmth reserved for delicate expressive accents, gentle alert prompts, or time-sensitive reminders.
- **Secondary Container (`#FCE8DC`):** Warm peach-tinted neutral surface for non-intrusive notices or supportive prompt pills.
- **Typography & Structural Contrast (`#1A1918`):** Deep charcoal ink, significantly softer than pure `#000000`, preserving high contrast legibility while retaining warmth.
- **Muted Ink (`#6E6B65`):** Secondary editorial metadata, subtext, and calm guidance notes.
- **Hairline Border (`rgba(26, 25, 24, 0.06)`): Ultra-whisper delineator used only when structural clarity strictly requires containment.

## Typography

The type system utilizes Plus Jakarta Sans exclusively across all levels to create an open, rhythmic, and welcoming voice. 

### Editorial Guidelines
- **Generous Leading:** Line heights are deliberately expanded (body text operates at ~1.65× ratio) to deliver an unhurried, book-like pacing.
- **No Mechanical Syntax:** Strictly eliminate decorative brackets (`[ ]`, `< >`), raw numeric IDs, status codes, or repetitive bilingual boilerplate stacked on labels.
- **Natural Phrasing:** Titles speak in soft, human cadences (e.g., "Good morning, Aarav" or "What would you like to explore?") rather than system actions ("INITIALIZE QUERY").
- **Weight Restraint:** Never exceed weight 600. Boldness is reserved solely for focal headings to maintain lightness.

## Layout & Spacing

Layouts in this design system breathe effortlessly. Negative space is treated as an active design element rather than empty canvas.

### Layout Mechanics
- **Device Orientation:** Mobile-first vertical flow with a fluid single-column structure centered on larger viewports (max-width `540px` on desktop for focused zen interactions).
- **Edge Cushion:** Standard screen horizontal margins range between `24px` and `32px` (`1.5rem` to `2rem`), shielding elements from glass edges and imparting sanctuary-like containment.
- **Breathing Intervals:** Stacked conversation modules maintain an airy minimum of `20px` to `28px` vertical gap.
- **Bottom Clearance:** A persistent bottom clearance of `96px` guarantees that floating interaction docks or voice controls never obscure conversation threads.

## Elevation & Depth

Spatial layering relies entirely on tonal distinction and whisper-soft diffused lighting. Heavy drop shadows and sharp borders are avoided.

### Techniques
- **Surface Nesting:** Depth is conveyed by positioning pure tone `#FFFFFF` or pale mint `#DCEEE2` pills over the warm base canvas `#FAF8F5`.
- **Soft Ambient Light:** When elevation is necessary for floating inputs or floating docks, use an ultra-diffused multi-tier shadow:
  - `0 4px 20px -2px rgba(26, 25, 24, 0.04), 0 12px 32px -4px rgba(26, 25, 24, 0.06)`
- **Low-Contrast Framing:** Container definitions use hair-thin boundaries: `1px solid rgba(26, 25, 24, 0.06)`. Never employ dense or opaque stroke borders.

## Shapes

The form language is fully rounded, organic, and soft. Sharp angles and utilitarian bevels are strictly omitted to sustain a friendly, non-threatening persona.

### Shape Expression
- **Pill Paradigm:** Interactive buttons, quick-reply chips, floating input capsules, and audio status indicators employ full pill geometries (`border-radius: 9999px`).
- **Cards and Dialog Surfaces:** Large content containers use smooth curvature (`rounded-xl` at `2rem` / `32px` to `3rem` / `48px`), softening the presentation of data summaries and responses.

## Components

### Buttons & Action Triggers
- **Primary Pill:** Background in Deep Sage (`#2E6B4F`) with Crisp Chalk (`#FAF8F5`) text. Fully rounded pill geometry, height `52px`, padding `0 28px`. No internal icon unless expressing voice/mic action.
- **Secondary Pill:** Background in Terracotta Wash (`#FCE8DC`) with Terracotta Ink (`#D97746`). 
- **Ghost Action:** Deep Charcoal (`#1A1918`) text, transparent background, subtle hover/pressed tint of `rgba(26, 25, 24, 0.04)`.

### Conversational Cards
- **AI Response Bubble:** Minimal or borderless white container (`#FFFFFF`) with generous internal padding (`24px` to `28px`), `28px` corner radius, and `body-md` typography in `#1A1918`.
- **User Prompt Bubble:** Tonal Sage Wash (`#DCEEE2`) or soft tinted pill, right-aligned or balanced full-width layout with restrained typography.

### Input Dock & Voice Bar
- **Floating Pill Bar:** Elevated floating container positioned `16px` above the bottom safe area. Capsule shape with subtle ambient shadow, white substrate, containing:
  - Gentle placeholder text ("Ask anything or speak...") in `#6E6B65`.
  - Minimal circular or pill microphone trigger in `#2E6B4F` with a soft mint glow on active listening.

### Suggested Chips & Topics
- Single-line horizontal scroll with `8px` gap.
- Background in Warm Tint (`rgba(26, 25, 24, 0.04)`) or Mint Wash (`#DCEEE2`), text in `label-md` (`#2E6B4F` or `#1A1918`), height `38px`, padding `0 18px`. Fully pill-shaped with no harsh outlines.

### Selection Controls
- **Radio & Check:** Smooth circular rings tinted with `#2E6B4F` fill upon selection; empty states use soft hairline border `rgba(26, 25, 24, 0.2)`. No square box indicators.