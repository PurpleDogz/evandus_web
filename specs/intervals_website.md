# Intervals.icu Website Download Review

## Scope

Reviewed the downloaded site under:

- `C:\devel\experiments\web-scraper\site_download\intervals.icu`

This is a built production download, not the source repository. The main signal comes from:

- top-level route HTML files
- the app manifest
- compiled asset names
- a few readable strings inside the bundled JavaScript

## High-level finding

Intervals.icu is a dense training-analysis web app with a broad but coherent information architecture. It is not organized like a generic dashboard product. It is organized around athlete workflows:

- activity review
- calendar and training log management
- fitness and form analysis
- power and pace analysis
- route exploration
- comparison workflows
- totals and custom summaries
- plan building
- athlete/coaching/group management
- messaging/chat
- settings and integrations

That overall product framing is useful for Evandus because it confirms that advanced endurance users accept a data-dense UI if the workflows are well grouped and reusable controls are consistent.

## What I found

### 1. It is a compiled SPA with PWA support

Evidence:

- `index.html` loads `assets/index-KlFx_V4W.js` and `assets/index-5mt67Oun.css`
- `manifest.webmanifest` sets:
  - `display: "standalone"`
  - `start_url: "/"`
  - app icons for `192x192` and `512x512`

Useful for Evandus:

- PWA installability is worth keeping in view, especially for athletes who open the product daily.
- The current Evandus rebuild should preserve a clean app-shell architecture because it maps well to installable behavior later.

### 2. The app surface is much broader than a single dashboard

Top-level routes found:

- `index.html`
- `fitness.html`
- `power.html`
- `pace.html`
- `totals.html`
- `compare.html`
- `compare-activities.html`
- `routes.html`
- `planbuilder.html`
- `settings.html`
- `athletes.html`
- `groups.html`
- `chats.html`
- athlete profile pages under `athlete/`
- many activity pages under `activities/`

Useful for Evandus:

- The Evandus route map in `evandus_modern_fe_codex.md` is directionally right.
- The best lesson is that serious users want separate workspaces, not one mega-dashboard trying to do everything.

### 3. The component inventory is the strongest source of UX ideas

Asset names reveal reusable UI primitives:

- `DateRangeInput-*`
- `SportSelectorTabs-*`
- `ViewToggle-*`
- `SectionHeader-*`
- `FitnessPlotsToolbar-*`
- `FitnessTableSettings-*`
- `ActivityCalendar-*`
- `ActivityBulkOps-*`
- `ActivityBulkOpDialog-*`
- `ActivityDateMenu-*`
- `ActivityDetail-*`
- `CombinedZoneDetail-*`
- `TimeInCustomZones-*`
- `PowerCurveSelector-*`
- `PaceCurveOptions-*`
- `TrainingPlanDetailDialog-*`
- `EditEventDialog-*`
- `ViewEventDialog-*`
- `Editable-*`
- `ActivityTotalsListRow-*`
- `RoutesPage-*`
- `ComparePage-*`
- `ChatsPage-*`

Useful for Evandus:

- Reusable controls matter more than page-specific chrome.
- The following widget types are worth explicitly standardizing in Evandus:
  - date range selector
  - sport/type tabs
  - list/calendar/plan view switcher
  - chart toolbar
  - section header with inline actions
  - editable detail dialog/drawer
  - bulk operations for activities/workouts
  - zone detail panel
  - totals row/list pattern

## Concrete patterns that seem especially useful for Evandus

### 1. Calendar / list / plan / routes switching from the same area

From `ViewToggle-BpwQ1GsF.js`:

- there is an explicit view toggle between:
  - `calendar`
  - `list`
  - `plan`
  - `routes`

Why useful:

- This is a strong model for Evandus Activities and Calendar.
- Instead of splitting related workflows too aggressively, Evandus should let users move between adjacent representations of the same training data.

Recommendation for Evandus:

- Keep Activities, Calendar, and Plan as separate routes, but support fast view switching between:
  - activities list
  - calendar
  - planning workspace
  - routes/segments context later if added

### 2. Sport tabs plus filter builder

From `SportSelectorTabs-EUBue4Ky.js`:

- there are sport selector tabs
- there is also a filter dialog attached to the same control

Why useful:

- This is a better pattern than dumping all filters into sidebars all the time.
- It supports quick mode changes first, detailed filtering second.

Recommendation for Evandus:

- Add a standard “sport context” control at the top of analytics, activities, workouts, and totals-like screens.
- Pair it with a compact filter sheet rather than one-off per-page controls.

### 3. Fitness/analytics pages are built around toolbars and plot settings

Evidence from assets:

- `FitnessPage-*`
- `FitnessPlotsToolbar-*`
- `FitnessTableSettings-*`
- `RampRateChartD3-*`
- `FormChartD3-*`
- `SportChartsRow-*`

Why useful:

- This suggests the analytics experience is not just “render chart”.
- It treats charting as a workspace with configuration, grouping, and interpretation controls.

Recommendation for Evandus:

- Continue the current analytics pass toward:
  - reusable chart toolbar
  - metric selection
  - series toggles
  - saved views
  - period grouping
- Do not leave analytics pages as one-off charts with no shared controls.

### 4. Rich activity-detail tooling

Evidence from assets:

- `ActivityDetail-*`
- `ActivityDateMenu-*`
- `PowerCurveSelector-*`
- `CombinedZoneDetail-*`
- `EditBestEfforts.vue_*`
- activity subpages like:
  - `activities/<id>/data.html`
  - `activities/<id>/hr.html`
  - `activities/<id>/route.html`

Why useful:

- Activity detail is treated like a workspace, not a single summary card.
- There is clear support for:
  - alternate subviews
  - curve analysis
  - zone inspection
  - editing of best efforts
  - route-specific views

Recommendation for Evandus:

- Push the Evandus activity detail further toward:
  - tabbed subviews
  - curve and peak selectors
  - separate “raw/data” and “zones” views
  - more deliberate “planned vs actual” and workout linkage panels

### 5. Bulk operations are a first-class concept

Evidence:

- `ActivityBulkOps-*`
- `ActivityBulkOpDialog-*`

Why useful:

- This is a strong signal that power users want to act on multiple activities at once.

Recommendation for Evandus:

- Add bulk-select and bulk actions to Activities once the explorer matures.
- Likely useful actions:
  - compare
  - tag
  - export
  - reclassify
  - attach metadata

### 6. Totals and custom zones are treated as analysis objects

Evidence:

- `TotalsPage-*`
- `ActivityTotalsListRow-*`
- `TimeInCustomZones-*`
- `CustomZoneAnchorValue.vue_*`

Why useful:

- This is a useful reminder that users care about summary construction, not only raw activities.
- Custom zones and totals let users answer “how much work did I actually do?” in their own framework.

Recommendation for Evandus:

- Build a stronger totals workspace later:
  - grouped load/duration totals
  - user-selectable summary tables
  - custom zones / alternate zone models
  - saved summary presets

### 7. Planning is dialog- and detail-driven, not just a blank calendar

Evidence:

- `PlanBuilderPage-*`
- `TrainingPlanDetailDialog-*`
- `PlanUtil-*`
- `EditEventDialog-*`
- `ViewEventDialog-*`

Why useful:

- Planning is treated as structured data with inspectable detail, not only drag-and-drop blocks.

Recommendation for Evandus:

- The current Evandus plan/calendar direction should include:
  - event detail drawer
  - plan block detail drawer
  - fast add/edit interactions
  - reusable plan utilities instead of embedding logic into page components

### 8. Route and geography workflows have their own workspace

Evidence:

- `routes.html`
- `RoutesPage-*`
- `MergeRoutesDialog-*`
- `route_tab_desktop-*`

Why useful:

- Even if Evandus does not clone this area, it suggests mapping/routing can justify a separate workspace if the feature set is deep enough.

Recommendation for Evandus:

- Keep route and segment interactions out of the generic activity page once they become richer.
- A dedicated routes/segments area would scale better than burying everything inside activity detail.

### 9. Coaching, groups, chat, and athlete management are integrated

Evidence:

- `AthletesPage-*`
- `AthleteProfilePage-*`
- `AthleteIntegrations-*`
- `GroupListPage-*`
- `ChatsPage-*`
- `NewChatSidebar-*`
- `AskACoachBox-*`

Why useful:

- This is relevant because Evandus also has coach/admin ambitions.
- The product appears to treat athlete management and communication as operational workflows inside the app, not external admin tasks.

Recommendation for Evandus:

- When the coach/admin phase is built, keep:
  - roster context
  - athlete detail
  - comments/messages
  - integration status
  in the same operational area.

## Visual system observations

### 1. Theming is state-aware, not purely decorative

From `index.html`, theme tokens include:

- `form-transition`
- `form-fresh`
- `form-grey-zone`
- `form-optimal`
- `form-high-risk`
- `fitness`
- `fatigue`

This is useful because it means the product encodes training states directly in its design tokens.

Recommendation for Evandus:

- Keep domain-specific color tokens, not just generic semantic ones.
- Evandus should have explicit tokens for:
  - readiness state
  - fatigue risk
  - fitness/load
  - threshold/quality day
  - recovery day

### 2. It supports both light and dark theme variables

Useful for Evandus:

- Evandus can remain dark-first, but strong light-mode support is worth keeping.
- The key point is consistency of meaning across themes, not copying the exact colors.

## Architecture observations

### 1. Likely framework stack

Strong indicators from files:

- Vue 3
- Vite
- Vuetify
- D3 for charting

Why useful:

- Not because Evandus should switch stacks.
- Because the downloaded app confirms that a component-rich, chart-heavy endurance product benefits from:
  - strong shared UI primitives
  - chart components separated from page components
  - route-level code splitting

This aligns with the current Evandus decision to use typed API modules plus reusable chart/layout components.

## What seems worth copying into Evandus

### Definitely useful

- Shared date-range control
- Shared sport selector tabs
- Shared view toggle between list/calendar/plan-like modes
- Chart toolbar pattern
- Section header pattern with context + actions
- Activity detail as a multi-panel workspace
- Bulk operations for activities
- Totals workspace and saved summaries
- Domain-specific state colors
- Coach/athlete operational tooling inside the app

### Useful with adaptation

- Dialog-heavy editing
  - Evandus should prefer drawers for many of these flows, but the detail-inspection pattern is good
- Dense data presentation
  - Evandus should keep density, but improve hierarchy and readability
- Separate Power / Pace / Fitness pages
  - Evandus can merge some of this into a more coherent analytics workspace while keeping strong tabs

### Not worth copying directly

- Vuetify visual style
  - it is functional, but not the design direction we want
- Fragmented page naming at the UI level
  - Evandus should keep stronger workspace framing
- Excessive feature sprawl without stronger narrative guidance
  - Evandus should preserve depth, but make daily decision-making clearer

## Practical Evandus follow-ups

Based on this review, the most useful UI additions for Evandus would be:

1. Build a shared top-of-page control set:
   - date range
   - sport selector
   - view toggle
   - filter trigger

2. Strengthen activity detail:
   - tabs for summary, curves, zones, raw data, route
   - peak editing / annotation actions
   - planned-vs-actual side panel

3. Strengthen analytics:
   - chart toolbar
   - saved views
   - totals tables
   - custom zone support later

4. Strengthen planning:
   - event detail drawer
   - plan block detail drawer
   - reusable plan detail components

5. Plan for power-user workflows:
   - bulk actions
   - compare sets
   - export and tagging

## Bottom line

The strongest lesson from Intervals.icu is not the exact look. It is the product structure.

The site is built around a set of reusable analyst controls and training workflows:

- choose context
- switch view
- inspect detail
- compare
- summarize
- edit plan

That is the right takeaway for Evandus. The current Evandus frontend should continue toward a cleaner, more premium shell, but borrow the workflow discipline:

- shared controls
- dense but consistent analytical widgets
- activity and planning workspaces with real depth
- domain-specific state coloring
- dedicated surfaces for totals, comparison, routes, and coaching when those areas mature
