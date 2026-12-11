# SKD Mastery Tracker — Design System

Version 1.0 · Implementation specification

## 1. Design direction

**Engineering blueprint meets personal learning laboratory.**

Adapt the supplied Buddy Works style reference into a functional CPNS SKD learning workspace. The application should feel like a precise instrument for observing learning performance, not a marketing landing page, a generic admin template, or a gamified course portal.

Preserve the reference's near-white drafting canvas, subtle graph-paper grid, near-black ink, fluorescent lime primary actions, cobalt links, IBM Plex typography, pill controls, rounded cards and restrained spectral accents. Adapt its spacious marketing layout into a denser, task-oriented application shell.

This document governs presentation and interaction design. The product PRD governs business logic, scoring, timer behavior, and analytics eligibility. Do not change analytics formulas or infer answer correctness to satisfy a visual design.

### Principles

- Data first. Every prominent metric has a clear label, unit, period and evidence context.
- Separate learning completion, measured performance, and exam readiness.
- Reserve lime for the dominant action in each view. Do not use it as a generic success color.
- Use monochrome surfaces for most of the interface. Use semantic colors only where they convey information.
- Prefer readable, compact workspaces over oversized landing-page sections.
- Prioritize quick input, low distraction during practice, and explainable analytics.

## 2. Design tokens

### 2.1 Brand palette (retained from Buddy)

| Token | Value | Application |
|---|---|---|
| `--color-lime-spark` | `#bfff5a` | Primary action fill |
| `--color-cobalt-signal` | `#1a67fd` | Links, active navigation indicator, focus accents |
| `--color-forest-depth` | `#0b3d28` | Accent text on pale mint |
| `--color-paper-white` | `#fcfcfd` | Canvas and card base |
| `--color-midnight-ink` | `#1d2130` | Primary text, icons |
| `--color-carbon` | `#151720` | Body text, selected tab fill |
| `--color-obsidian` | `#0a0d16` | Display text, dark focus surfaces |
| `--color-mist-gray` | `#ebeef7` | Dividers, decorative grid |
| `--color-slate-edge` | `#d5d9e8` | Card outlines |
| `--color-silver-wash` | `#d6d6d7` | Muted dark-mode content |
| `--color-pewter` | `#6b6d72` | Secondary labels |
| `--color-graphite` | `#474950` | Secondary body text |
| `--color-mint-tint` | `#d8fbed` | Subtle highlight surface |

Primary button text must be Obsidian, never white on lime. Use a darker accessible cobalt variant for small light-mode link text when necessary. Hairline borders are decorative; interactive input boundaries need sufficient contrast.

### 2.2 Semantic palette (application-specific extension)

The original reference is not an analytics dashboard. Introduce a separate semantic palette for assessment, timing and validation. These are not alternative CTA colors.

| Role | Light text / mark | Light tint | Dark text / mark |
|---|---|---|---|
| Positive / correct | `#166534` | `#dcfce7` | `#86efac` |
| Caution / developing | `#92400e` | `#fef3c7` | `#fcd34d` |
| Negative / incorrect | `#b91c1c` | `#fee2e2` | `#fca5a5` |
| Informational | `#1d4ed8` | `#dbeafe` | `#93c5fd` |
| Not evaluated / unknown | `#474950` | `#ebeef7` | `#d6d6d7` |

Always combine colors with text, icons, patterns or other non-color cues. Never imply that a manually finished question is correct. A timeout is a timing event, not an answer outcome.

### 2.3 Dark theme (application-specific extension)

| Role | Light | Dark |
|---|---|---|
| Canvas | `#fcfcfd` | `#0a0d16` |
| Surface | `#fcfcfd` | `#151720` |
| Raised surface | `#ffffff` | `#1d2130` |
| Primary text | `#1d2130` | `#fcfcfd` |
| Secondary text | `#474950` | `#b9bfce` |
| Muted text | `#6b6d72` | `#a3aab9` |
| Divider | `#ebeef7` | `#303544` |
| Decorative border | `#d5d9e8` | `#414858` |
| Interactive input border | `#818795` | `#737b90` |
| Link / focus | `#1d4ed8` | `#93b8ff` |
| Primary action | `#bfff5a` | `#bfff5a` |
| Primary action text | `#0a0d16` | `#0a0d16` |

Support system preference and manual selection. Persist the preference. Avoid pure black, white glare, and indiscriminate inversion of chart colors. Dark semantic backgrounds use dark tinted surfaces with readable foreground marks.

### 2.4 Gradients

Retain the reference's decorative radial gradients, anchored at the top center.

| Token | Start | End |
|---|---|---|
| Cyan Beam | `#7ae3ff` | `#46d8ff` |
| Mint Pulse | `#5df7b6` | `#19f79a` |
| Citron Wave | `#ecf174` | `#e5ed38` |
| Orchid Glaze | `#ffb5f1` | `#ff9dec` |
| Amber Glow | `#ffd888` | `#ffc650` |

Use only on occasional module-card top accents or a short headline underline. Never use gradients for metric values, text, data series, heatmaps, input controls, or timer warnings. A decorative accent must not be confused with an assessment status.

## 3. Typography

IBM Plex Sans is the default family. IBM Plex Mono is reserved for technical labels, time displays and tabular numeric readouts. Use tabular numerals for changing values to prevent layout shift.

| Role | Family | Size | Weight | Line height | Tracking |
|---|---|---|---|---|---|
| Focus timer display | Plex Mono | 64–80px | 500 | 1.1 | -0.03em |
| Major KPI | Plex Sans | 40–48px | 600 | 1.05 | -0.021em |
| Page title | Plex Sans | 28–36px | 600 | 1.2 | -0.025em |
| Section heading | Plex Sans | 22px | 600 | 1.43 | -0.26px |
| Card heading | Plex Sans | 18px | 600 | 1.45 | normal |
| Body | Plex Sans | 16px | 400 | 1.5 | normal |
| Table / controls | Plex Sans | 14px | 400–500 | 1.45 | normal |
| Helper text | Plex Sans | 13px | 400 | 1.45 | normal |
| Eyebrow | Plex Mono | 12px | 500 | 2 | 2px |
| Numeric table cell | Plex Mono | 13–14px | 400–500 | 1.45 | normal |

Use uppercase for short eyebrow labels only, e.g. PERFORMANCE, PRACTICE SESSION, EVIDENCE. Left-align body text. Use normal tracking for dense labels and avoid all-uppercase paragraphs. Retain the reference's 48px and 80px display sizes selectively rather than on every page.

Fallbacks are Inter / system sans and JetBrains Mono / system monospace. Disable decorative ligatures where appropriate. Keep Indonesian UI copy concise and consistent; technical metric names may remain English with Indonesian explanations. Do not mix languages arbitrarily within a label.

## 4. Geometry, spacing and elevation

- Base spacing unit 8px. Main scale 8, 16, 24, 32, 40, 48, 72, 96, 120px. A 4px substep is permitted for compact data interfaces.
- Card radius 24px; nested card/input radius 14px; buttons 56px; tab/nav pills 44px; capsule container 9999px; images 8px.
- Standard card padding 24px, compact cards 16px, mobile cards 16px.
- Default card gap 16–24px; dashboard section gap 24–32px instead of the reference's 80px marketing rhythm.
- Default content maximum 1200px; wide analytics view may extend to 1440px when required for tables.
- Use 1px hairline borders and soft, neutral elevation. Avoid thick shadows on every card. Elevated menus and dialogs may use stronger neutral shadows.
- Graph-paper background uses 1px Mist Gray grid lines, 24–32px spacing, faded behind content. Do not overlay grid textures inside dense tables, chart plot regions or input fields.

## 5. Application shell and navigation

### Desktop

- Persistent left sidebar, approximately 240px wide; collapsed width 72px.
- Logo and product name at top. Use a simple line icon or geometric mark, not the Buddy brand logo.
- Primary groups: Overview (Dashboard), Learn (Study Planner, Learning Topics, Notes), Practice (Practice Log, Smart Practice Timer, Tryout Tracker), Analyze (Analytics, Mistake Journal, Review Center), Settings.
- Active link uses a subtle neutral pill and cobalt indicator. Lime is not used for every active item.
- Top header contains breadcrumb, page title, date or period context, and page-specific actions.
- If a timer is active, provide a compact persistent session indicator with remaining time and a return-to-session action. Do not remount or reset timer on navigation.

### Responsive behavior

| Width | Layout |
|---|---|
| 1440px+ | Expanded sidebar, 12-column content grid |
| 1024–1439px | Expanded/collapsible sidebar, 12-column grid |
| 768–1023px | Collapsed sidebar or drawer, 8-column grid |
| Below 768px | Drawer navigation, 4-column grid, stacked cards |

Support narrow split-screen windows down to 360px. Use sticky controls for the timer and evaluation actions when needed. No viewport-wide horizontal overflow; large tables may scroll within their own region. Keep touch targets at least 44×44px.

## 6. Component specifications

### Primary button

Lime Spark fill, Obsidian text, 56px radius, 16px/500 type, 12–16px vertical and 24–32px horizontal padding. Use a subtle inset top highlight and bottom shadow. One visually dominant action per decision area, e.g. Start practice, Next question, Save evaluation. Disable with clear state and preserve focus behavior.

### Secondary and destructive controls

Secondary buttons are transparent or neutral with a 1px visible border. Ghost controls use icon/text and a subtle hover surface. Destructive actions use semantic red text and explicit confirmation when data could be lost. Do not use the lime primary fill for deletion, timeout, or incorrect answers.

### Cards

White or dark semantic surface, 24px radius, thin border, 24px padding. KPI cards contain label, value, unit, period, evidence context and optional delta. Avoid excessive badges. Use a 14px nested surface for grouped contextual data. Only genuinely interactive cards receive hover lift.

### Tabs and filters

Pill tab strip with neutral outer capsule. Selected tab is Carbon with Paper White text in light mode; use a high-contrast neutral inverse in dark mode. Use this for TWK / TIU / TKP and Practice / Tryout views. Filters use labeled inputs with removable selections, reset and visible active filter count.

### Forms

Use persistent labels, units, inline validation, optional field disclosure and clearly visible save state. Quick Entry and Detailed Entry use segmented navigation. Numeric fields have sensible ranges and input modes. Do not substitute placeholder text for labels. Preserve draft data during accidental navigation. Provide keyboard-friendly forms and no silent coercion of missing values to zero.

### Tables

Compact rows of 48–56px, sticky headers when useful, aligned tabular numbers, neutral separators, sortable headings with visible sort direction. Keep text left-aligned and numeric cells right-aligned. Provide explicit empty and missing values. On mobile, use expandable records or contained scroll instead of shrinking text.

### Icons

Use Lucide line icons with 1.5px stroke, 20–24px default size, Midnight Ink or semantic foreground. Avoid unnecessary illustrations, stock photography, decorative emoji, and heavy filled icon collections.

### Feedback

Use unobtrusive toast messages for successful saves and persistent inline feedback for failed saves or incomplete data. Distinguish loading, empty, partial, error, offline, and stale states. Skeletons retain layout dimensions. Do not display fabricated placeholder scores as real user data.

## 7. Dashboard layout

Use a restrained Bento Grid with consistent alignment and predictable reading order. All values come from persisted data and the PRD's analytics engine.

```text
+----------------------------------------------------------+
| Overview                          [ Log ] [ Start practice ]
| Date range / comparison period                            |
+--------------+--------------+--------------+-------------+
| Tryout avg   | Mastery      | Correct time | Target gap  |
+--------------+--------------+--------------+-------------+
| TWK performance | TIU performance | TKP performance     |
+-------------------------------------+--------------------+
| Tryout score trend                  | Improvement queue  |
+-------------------------------------+--------------------+
| Mastery heatmap                     | Review due         |
+-------------------------------------+--------------------+
| Recent sessions                     | Today's study plan |
+-------------------------------------+--------------------+
```

- KPI row uses four cards on large screens, two per row on tablets, one or two on mobile depending on legibility.
- Show latest comparable tryout average with sample size, score out of configured maximum, and period.
- Show learning completion independently from mastery; do not use one circular progress chart to combine them.
- Each section card displays current score, target, gap, and evidence count. Use neutral tracks and labeled markers.
- Improvement queue shows ranked actionable items with observed metrics, not unsupported explanations of cognitive causes.
- Empty dashboard prioritizes creating the first topic or practice session rather than displaying demo charts as personal records.

## 8. Learning Topics and Practice Log

Topic list supports hierarchy (section, category, topic, subtopic), search, filters and expansion. Each row shows separate completion checkbox, mastery state, accuracy or point attainment, valid timing metric, last practice and evidence count. Checkboxes record completion only.

Topic detail combines Overview, Practice History, Mistakes, and Retention tabs. Keep Start Practice as primary action and Log Results as secondary action. Show target difficulty, selected timing profile and comparable assessment conditions.

Practice Log lists both manually entered and timer-linked sessions. Mark mode, difficulty, familiarity, evaluation coverage and sync state. Editing or deleting sessions must refresh derived analytics. Avoid double-counting a timer session when the user subsequently enters results.

## 9. Smart Practice Timer

### 9.1 Setup view

Provide three modes using a pill selector: Pomodoro, Question Timer, Exam Simulation.

Question Timer setup includes section/topic, question count, seconds per question, warning threshold (default five seconds), warning sound, auto-next, optional transition delay and assessment context. Show calculated nominal time budget before starting. Validate positive question count and duration, and require warning threshold to be less than the question duration. Do not force question-level scoring in Pomodoro mode.

### 9.2 Active session workspace

```text
+------------------------------------------------------+
| TIU / Deret angka                   [Sound] [End]    |
| QUESTION 04 / 10                       TIMED MODE   |
| [01] [02] [03] [04] [05] [06] [07] [08] [09] [10]   |
|                                                      |
|                   ( 00:42 )                          |
|                 TIME REMAINING                       |
|                  18s / 60s used                      |
|                                                      |
| Finished 2        Timeouts 1       Median time 44s   |
|                                                      |
| [Pause]          [Skip]           [Next question]    |
+------------------------------------------------------+
```

- Use a calm, grid-free focus surface with optional dark mode; the surrounding shell may retain the graph-paper canvas.
- Timer uses Plex Mono and stable tabular digits at 64–80px desktop, 48–64px compact. The circular ring is primarily neutral ink, with a lime segment only if it does not compete with the primary button. Prefer a monochrome ring by default.
- Next Question is the primary lime action. Pause and Skip are secondary; End Session is a labeled ghost/destructive action with confirmation.
- Progress cells distinguish current, manually finished, timed out, skipped and not started using icons or labels. They must not show correct/incorrect until evaluated.
- Five-second warning uses amber ring/text, a clear countdown label and an optional audible cue. At zero, show a brief timeout notification and honor the configured auto-next behavior. Do not flash repeatedly.
- Show paused state explicitly. Preserve question index and countdown after permitted resume. Display recovery/sync problems instead of silently restarting or inventing elapsed time.
- Keep the main controls in view in narrow split-screen and mobile layouts. Use keyboard shortcuts only when focus is not in editable controls. Offer an accessible shortcut legend.
- Do not announce every timer tick to screen readers. Announce important thresholds, question transitions and paused/ended states with appropriate live regions.
- Timer animations must be derived from authoritative timing state; do not implement countdown logic with animation duration or GSAP timelines. Respect the timer PRD's deadline, pause, race and interruption requirements.

### 9.3 Pomodoro view

A simpler ring with Focus / Short break / Long break, completed cycles and linked study topic. Primary action is Start or Resume. Use Break state text, not warning colors. Study duration does not automatically establish question mastery.

### 9.4 Exam simulation view

Global countdown, question navigator, flagged items and current question indicator. Allow revisits and show total remaining examination time. Do not apply independent per-question auto-next unless the exam profile explicitly supports it. Show strict mode and whether pauses are allowed.

### 9.5 Post-practice evaluation

Display a session header with topic, mode, attempted count, active duration, timeout count and evaluation coverage.

| Question | Allocated | Active time | Timing status | Outcome | Notes |
|---|---|---|---|---|---|
| 01 | 60s | 35s | Manual next | Not evaluated | Optional |
| 02 | 60s | 60s | Timeout | Not evaluated | Optional |

Quick Evaluation accepts aggregate results; Detailed Evaluation allows individual outcomes and TKP points. Keep all answer outcomes initially Not Evaluated, never prefill correct or incorrect based on elapsed time. Provide bulk marking only as an explicit user action. Show running score and coverage; keep accuracy-specific timing metrics unavailable until matched data exists. Allow saving drafts and returning later. Save Evaluation is the dominant lime action.

## 10. Analytics visualization system

Analytics is a decision workspace, not a decoration layer. Use Recharts or equivalent accessible chart components. Render the dashboard from the same shared analytics selectors as detailed reports. Every chart should offer a text summary and/or accessible table.

### 10.1 Global filters

Period, TWK/TIU/TKP, topic, difficulty, independent/assisted condition, timed/untimed condition, question familiarity, source and exam profile when relevant. Keep filters visible and persist them in route state. Use separate comparisons when conditions are not comparable.

### 10.2 Mastery heatmap

Rows are topics; columns may switch between difficulty bands or assessment periods. Each cell contains measured accuracy/point attainment and supports drill-down to attempts. Distinguish unassessed (neutral hatch or dash) from insufficient evidence (outline/dot and label) and measured low performance (semantic tint). Do not assign red to missing data. Display sample size and period in tooltip and accessible cell description. Use the PRD's configurable mastery thresholds; never hard-code the thresholds independently of the analytics engine.

### 10.3 Trend charts

Actual series uses Midnight Ink or cobalt; comparison series uses a muted neutral or distinct dash pattern. Target lines are dashed with direct labels. Keep axis units explicit and avoid dual axes by default. Separate accuracy and response time into aligned charts. Preserve zero or appropriate meaningful axis bounds; disclose truncated axes. Do not join missing observations as if measured.

### 10.4 Question response time

Use vertical bars for elapsed active time per question and a dashed time-budget line. Color by evaluated outcome only when available, otherwise neutral. Show timeout with a separate marker or hatch because its recorded time is bounded, not a measured time to solve. Display medians and distributions alongside average values. Revisited questions use cumulative valid active time if applicable.

### 10.5 Speed–accuracy matrix

X-axis active response time in seconds; Y-axis accuracy or point attainment in percent. Left is faster, top is more accurate. Use clearly labeled configurable targets. Encode sample size in tooltip or label; show insufficient evidence separately. Plot only comparable observations and disclose how times are aggregated. Do not claim speed causes errors.

### 10.6 Other charts

| Chart | Design rule |
|---|---|
| Tryout trend | Show configured maximum, target and exam profile; compare like profiles |
| Error distribution | Horizontal bars, category labels and counts; disclose uncategorized errors |
| Retention | Plot measured delayed assessments only; indicate intervening practice |
| Calendar heatmap | Neutral-to-mint sequential scale for activity; never call activity mastery |
| Topic coverage | Stacked labeled bars separating not assessed, insufficient and measured states |
| Target gap | Neutral bars with target markers and clear numeric differences |
| Radar (optional) | Only normalized comparable dimensions with defined scales; use bars by default |

Keep gridlines subtle, legends compact, and axes readable. Avoid rainbow charts, 3D effects, glossy charts, and excessive gradients. Use semantic hue only for actual status. Charts must not animate in a way that misrepresents changes in values.

### 10.7 Evidence and recommendation cards

Each diagnostic card includes observation, supporting sample and conditions, recommended action, and measurable next-session goal. Example (illustrative only): 55% on 40 comparable new questions; target 80%; prioritize a new set of medium difficulty. Mark subjective difficulty and self-reported results as such when relevant. Never present a score as a probability of CPNS selection without validated evidence.

## 11. Other screens

- **Tryout Tracker** — section score inputs, configured profile, total and target gaps, history and comparison. Use clear units and show whether the profile is historical or current. Avoid hard-coded pass rules in UI.
- **Study Planner** — compact weekly calendar, planned versus completed tasks, review due list. Preserve manual editing. Distinguish scheduled time and actual recorded time.
- **Mistake Journal** — searchable records grouped by error category and topic; screenshot preview, notes, explanation and review status. Show only observed or user-tagged error categories.
- **Review Center** — due/overdue/upcoming groups and retention assessment history; do not imply overdue review means knowledge loss.
- **Notes** — clean reading/editor view with typography hierarchy, topic links, search and save state.
- **Settings** — theme, targets, exam profile, configurable thresholds, timer preferences, notification sound, data export and account preferences. Separate destructive operations visually and functionally.

## 12. Motion and interaction

The previous PRD's GSAP, ScrollTrigger, Motion and Lenis requirements remain, but their scope is constrained to prevent disruption to timed work.

| Tool | Scope |
|---|---|
| GSAP + ScrollTrigger | Optional section reveals on onboarding or long, non-timed overview pages |
| Motion | Interactive card entrance, hover, layout transitions, dialog and drawer transitions |
| Lenis | Smooth scrolling on suitable non-timed pages only; retain native scroll where necessary |
| CSS transitions | Buttons, focus, subtle progress and state changes |

Use 120–180ms for hover/focus transitions; 180–240ms for dialogs and drawers; 240–320ms for page/card transitions. A 2px hover lift is sufficient. Avoid animating the same transform with multiple libraries. Do not animate every table row or replay entry animations on each timer tick or filter change. Disable smooth scrolling and nonessential animations during timer sessions and when reduced motion is requested. Never block interactions or delay saving data for an animation.

## 13. Accessibility and quality requirements

- Target WCAG 2.2 AA: text contrast 4.5:1 for normal text, 3:1 for large text and applicable non-text controls; test real rendered color pairs, including dark mode.
- Keyboard navigation, visible focus, semantic headings, named controls, dialog focus management and skip link.
- Labels and outcomes cannot rely on color alone; data visualizations provide accessible summaries and tables.
- Sound alerts are opt-in/configurable and always have visual equivalents.
- Respect prefers-reduced-motion. Avoid flashing or distracting animations.
- Preserve zoom and reflow; test at 360px, 768px, 1024px and 1440px, plus 200% zoom and narrow split-screen timer use.
- Show a clear distinction between no data, zero, insufficient evidence, incomplete evaluation and failed sync.
- Confirm destructive changes and preserve unsaved session data where possible.

## 14. Implementation starter CSS

Use these shared tokens in the existing Next.js / Tailwind / shadcn implementation. This is a design starter, not a complete stylesheet. Map shadcn and chart components to semantic aliases, not scattered literal hex values.

```css
:root {
  --color-lime-spark: #bfff5a;
  --color-cobalt-signal: #1a67fd;
  --color-forest-depth: #0b3d28;
  --color-paper-white: #fcfcfd;
  --color-midnight-ink: #1d2130;
  --color-carbon: #151720;
  --color-obsidian: #0a0d16;
  --color-mist-gray: #ebeef7;
  --color-slate-edge: #d5d9e8;
  --color-silver-wash: #d6d6d7;
  --color-pewter: #6b6d72;
  --color-graphite: #474950;
  --color-mint-tint: #d8fbed;
  --font-ibm-plex-sans: 'IBM Plex Sans', system-ui, sans-serif;
  --font-ibm-plex-mono: 'IBM Plex Mono', ui-monospace, monospace;
  --radius-card: 24px;
  --radius-control: 14px;
  --radius-button: 56px;
  --radius-nav: 44px;
  --radius-pill: 9999px;
  --radius-image: 8px;
  --space-unit: 8px;
  --surface-canvas: #fcfcfd;
  --surface-card: #fcfcfd;
  --surface-raised: #ffffff;
  --text-primary: #1d2130;
  --text-secondary: #474950;
  --text-muted: #6b6d72;
  --border-subtle: #d5d9e8;
  --border-control: #818795;
  --divider: #ebeef7;
  --action-primary: #bfff5a;
  --action-primary-text: #0a0d16;
  --link: #1d4ed8;
  --focus-ring: #1d4ed8;
  --grid-line: rgb(235 238 247 / 0.6);
  --status-positive: #166534;
  --status-caution: #92400e;
  --status-negative: #b91c1c;
  --status-info: #1d4ed8;
  --status-unknown: #474950;
  --tint-positive: #dcfce7;
  --tint-caution: #fef3c7;
  --tint-negative: #fee2e2;
  --tint-info: #dbeafe;
  --tint-unknown: #ebeef7;
  --shadow-card: 0 1px 1px -1px rgb(29 33 48 / .03),
    0 3px 3px -2px rgb(29 33 48 / .05),
    0 5px 5px -3px rgb(29 33 48 / .03);
  --shadow-action: inset 0 1px 0 rgb(255 255 255 / .72),
    inset 0 -2px 0 rgb(29 33 48 / .12),
    0 4px 4px -2px rgb(29 33 48 / .04);
  --shadow-raised: 0 3px 3px -1px rgb(29 33 48 / .04),
    0 6px 6px -3px rgb(29 33 48 / .04),
    0 12px 12px -6px rgb(29 33 48 / .04),
    0 24px 24px -12px rgb(29 33 48 / .04),
    0 32px 32px -16px rgb(29 33 48 / .04);
  --gradient-cyan: radial-gradient(100% 100% at 50% 0, #7ae3ff, #46d8ff);
  --gradient-mint: radial-gradient(100% 100% at 50% 0, #5df7b6, #19f79a);
  --gradient-citron: radial-gradient(100% 100% at 50% 0, #ecf174, #e5ed38);
  --gradient-orchid: radial-gradient(100% 100% at 50% 0, #ffb5f1, #ff9dec);
  --gradient-amber: radial-gradient(100% 100% at 50% 0, #ffd888, #ffc650);
  --gradient-underline: linear-gradient(90deg, #46d8ff, #19f79a, #e5ed38, #ff9dec);
}
.dark, [data-theme='dark'] {
  --surface-canvas: #0a0d16;
  --surface-card: #151720;
  --surface-raised: #1d2130;
  --text-primary: #fcfcfd;
  --text-secondary: #b9bfce;
  --text-muted: #a3aab9;
  --border-subtle: #414858;
  --border-control: #737b90;
  --divider: #303544;
  --link: #93b8ff;
  --focus-ring: #93b8ff;
  --grid-line: rgb(65 72 88 / .25);
  --status-positive: #86efac;
  --status-caution: #fcd34d;
  --status-negative: #fca5a5;
  --status-info: #93c5fd;
  --status-unknown: #d6d6d7;
  --tint-positive: #153527;
  --tint-caution: #382b14;
  --tint-negative: #3b2024;
  --tint-info: #1b2c4b;
  --tint-unknown: #262b37;
  --shadow-card: 0 3px 12px rgb(0 0 0 / .15);
  --shadow-raised: 0 12px 32px rgb(0 0 0 / .28);
}
.blueprint-canvas {
  background-color: var(--surface-canvas);
  background-image: linear-gradient(var(--grid-line) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid-line) 1px, transparent 1px);
  background-size: 32px 32px;
}
.instrument-card {
  background: var(--surface-card);
  color: var(--text-primary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
  padding: 24px;
}
.timer-digits, .numeric-value {
  font-variant-numeric: tabular-nums;
}
.timer-digits { font-family: var(--font-ibm-plex-mono); }
:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 3px; }
```

## 15. Development agent instructions

1. Read the product PRD and timer addendum before implementing any UI.
2. Treat this file as the visual source of truth. Map all UI components to shared semantic tokens and build reusable primitives before page-specific styling.
3. Implement the app shell, reusable inputs/cards/tabs, Dashboard, Topics, Practice Log, Smart Practice Timer and Evaluation first. Then build Analytics and remaining modules.
4. Use real persisted data, accurate loading and empty states, and shared analytics selectors. Mock data is permitted only in clearly identified stories or development fixtures.
5. Keep timer state separate from presentation and animation; ensure navigating the shell does not destroy the active session.
6. Verify light/dark, responsive and accessible states before acceptance. Include timer warning, pause, timeout, interrupted session, pending evaluation and offline save states in component tests.
7. Do not add a generic gradient-heavy admin UI, decorative AI sparkle icons, stock photos, gratuitous glassmorphism or an alternative purple/blue primary brand.
8. Do not copy Buddy marketing content, testimonials, logo, screenshot fan or page layout literally. Adapt the design language to the learning workflow.

## 16. Acceptance checklist

- [ ] Brand palette, typography, radii, grid motif and primary actions match the design tokens.
- [ ] Every screen uses a consistent shell and semantic UI primitives.
- [ ] Dashboard distinguishes activity, mastery, and readiness with labeled evidence.
- [ ] Analytics heatmaps distinguish missing data, weak performance and insufficient evidence.
- [ ] Timer works in a distraction-free narrow window, with visible pause, skip and next controls.
- [ ] Timeout and manually finished states do not imply correctness.
- [ ] Evaluation shows coverage, handles pending outcomes and supports aggregate or detailed entry.
- [ ] All primary and secondary actions are visually distinct and keyboard-accessible.
- [ ] Light and dark themes preserve contrast and semantic meaning.
- [ ] Reduced motion disables nonessential motion and smooth scrolling.
- [ ] No animation or navigation alters recorded timing data.
- [ ] Empty, loading, failure, offline and interrupted-session states are implemented.
- [ ] Real rendered layouts and contrast are tested; this specification alone is not proof of conformance.

## 17. Source and adaptation notes

Source: user-supplied `Buddy — Style Reference`, uploaded as `Pasted text(20261210-011603).txt`. Core brand colors, type families, card/pill radii, graph-paper motif and decorative gradients are retained. The app shell, smaller spacing, dark theme, semantic status colors, chart system, timer workspace, responsive breakpoints and motion constraints are application-specific design decisions, not claims about the original Buddy product. The reference describes reconstructed components rather than original production source code. No external website verification or rendered UI testing has been performed for this document.
