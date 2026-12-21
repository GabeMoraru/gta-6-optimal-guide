---
name: Leonida Route
description: The spoiler-safe GTA 6 route as a scratch-off ticket book printed on night stock.
colors:
  stock: '#0a1214'
  stock-surface: '#101b1e'
  stock-raised: '#172528'
  stock-pressed: '#1f3135'
  print-text: '#eef4ee'
  print-muted: '#9db1ab'
  print-faint: '#80948b'
  sun-yellow: '#ffd23f'
  on-sun-yellow: '#1d1600'
  flamingo-coral: '#ff6b5e'
  lime: '#a6e34b'
  on-lime: '#142000'
  jason-orange: '#ff9a3c'
  lucia-cyan: '#4fd3e8'
  secret-violet: '#c39bff'
  money-mint: '#7be0a0'
  chapter-teal: '#19b394'
  chapter-sky: '#3fa7ff'
  chapter-pink: '#ff4fa3'
  chapter-orange: '#ff8f2e'
  chapter-violet: '#9b6bff'
  chapter-extra-gold: '#d9c27a'
  foil-light: '#eef2f3'
  foil-mid: '#b9c3c6'
  foil-shadow: '#7d888c'
typography:
  large-title:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 42px
    fontWeight: 900
    lineHeight: 1
    letterSpacing: 0.01em
  ticket:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 40px
    fontWeight: 900
    lineHeight: 0.94
    letterSpacing: 0.01em
  title:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 26px
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: 0.01em
  serial:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 15px
    fontWeight: 800
    lineHeight: 1
    letterSpacing: 0.02em
    fontFeature: tnum
  display-5xl:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 64px
    fontWeight: 900
    lineHeight: 0.85
  display-4xl:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 52px
    fontWeight: 900
    lineHeight: 0.92
  display-2xl:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 34px
    fontWeight: 900
    lineHeight: 1
  display-l:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 22px
    fontWeight: 800
    lineHeight: 1.02
  display-m:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 17px
    fontWeight: 800
    lineHeight: 1
  display-xs:
    fontFamily: "'Big Shoulders Display', 'Arial Narrow', sans-serif"
    fontSize: 12px
    fontWeight: 800
    lineHeight: 1
  headline:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.42
  callout:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.38
  footnote:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.35
  caption:
    fontFamily: '-apple-system, system-ui, sans-serif'
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.3
rounded:
  2xs: 2px
  xs: 4px
  small: 8px
  medium: 12px
  large: 18px
  sheet: 28px
  pill: 999px
spacing:
  space-1: 4px
  space-2: 8px
  space-3: 12px
  space-4: 16px
  space-5: 20px
  space-6: 24px
  space-8: 32px
components:
  button:
    backgroundColor: '{colors.stock-raised}'
    textColor: '{colors.print-text}'
    typography: '{typography.headline}'
    rounded: '{rounded.medium}'
    padding: 0 20px
    height: 50px
  button-pressed:
    backgroundColor: '{colors.stock-pressed}'
  button-primary:
    backgroundColor: '{colors.sun-yellow}'
    textColor: '{colors.on-sun-yellow}'
    typography: '{typography.headline}'
    rounded: '{rounded.medium}'
    height: 50px
  ticket:
    backgroundColor: '{colors.stock-surface}'
    rounded: '{rounded.large}'
  tag:
    textColor: '{colors.print-muted}'
    typography: '{typography.caption}'
    rounded: '{rounded.xs}'
    padding: 0 7px
    height: 20px
  tag-missable:
    textColor: '{colors.flamingo-coral}'
  tag-done:
    textColor: '{colors.lime}'
  field:
    backgroundColor: '{colors.stock-raised}'
    textColor: '{colors.print-text}'
    rounded: '{rounded.medium}'
    padding: 12px 16px
    height: 52px
---

# Design System: Leonida Route

<!-- impeccable:design-map -->

Name: Leonida Route
Colors: primary: sun-yellow #ffd23f; secondary: flamingo-coral #ff6b5e; tertiary: jason-orange #ff9a3c; neutral: stock #0a1214; primary: on-sun-yellow #1d1600; secondary: lime #a6e34b (+19 more in the sidecar)
Fonts: Big Shoulders Display (large-title, ticket, title, serial, display-5xl, display-4xl, display-2xl, display-l, display-m, display-xs); -apple-system (headline, body, callout, footnote, caption)
Type sizes: large-title 42px, ticket 40px, title 26px, serial 15px, display-5xl 64px, display-4xl 52px, display-2xl 34px, display-l 22px, display-m 17px, display-xs 12px, headline 17px, body 17px (+3 more in the frontmatter)
Spacing: space-1 4px, space-2 8px, space-3 12px, space-4 16px, space-5 20px, space-6 24px, space-8 32px
Radius: 2xs 2px, xs 4px, small 8px, medium 12px, large 18px, sheet 28px, pill 999px
North Star: "The Scratch-off Ticket Book"
Rules:

- The One Job Rule. Each process ink means one thing; a color used for decoration where it does not carry its meaning
- The Full Ink Rule. Only the current step and the one main action print in full ink; other rows stay in muted print.
- The Foil Rule. Silver foil appears only over something hidden; never as a decorative metallic.
  Don't:
- Don't use foil, or a metallic gradient, over anything that is not hidden.
- Don't give an ink a second job (coral for decoration, yellow for a secondary action).
- Don't print resting rows in full ink; only the current step gets it.
- Don't blur spoilers instead of foiling them; blur only shows while foil is clearing.
- Don't set reading text in the display face.
  Do:
- Do read every color, radius, shadow and curve from `theme.css`; set a chapter's ink through `chapterInk`.
- Do keep one sun-yellow action per view.
- Do set ticket titles in display type, upper case, balanced; counts and step numbers in serial numerals.
- Do commit chapter color at region scale (stub, band), flat.
- Do keep every interactive target at 44px or more and use `:active`, never hover.
  Components (23): Buttons, Ticket, Stamp, Who chip, Tag, Check, Grouped lists, Fields, Segmented, Bullets, Meter, Foil, Done bar, Tear strip, Way ahead, Map key, Primary Button, Button, Who Chip, Field, Done Bar, Tear Strip, Map Key
  Map: src/styles/theme.css
  Map: test/conventions.js
  Map: src/styles/components.css
  Map: app.config.ts
  Full: .impeccable/design-full.md (read a section when you need its detail)
