# Evandus UI Checklist From Intervals.icu Review

## Purpose

Turn the Intervals.icu review into a practical implementation sequence for the current Evandus frontend in this repo.

This checklist is based on the current shipped surface:

- app shell
- dashboard
- activities list
- activity detail
- calendar
- analytics
- workouts
- AutoTrain
- plan
- account profile

## Current baseline in this repo

Already present:

- authenticated shell and navigation
- login and session bridge
- dashboard with recent activities, PMC, calendar preview, and workout recommendation
- activities list
- activity detail
- calendar timeline view
- analytics tabs for PMC, load, efficiency, and power zones
- workouts list, detail, and AutoTrain
- plan summary
- account profile

Missing or shallow relative to the Intervals.icu patterns:

- shared top-of-page controls
- reusable chart toolbar
- sport selector and filter model
- list/calendar/plan view switcher
- richer activity detail subviews
- planning detail drawers
- bulk actions
- totals workspace
- comparison workspace
- stronger domain color token system

## Priority order

Build in this order:

1. Shared workspace controls
2. Activity detail depth
3. Planning drawers and view switching
4. Power-user activity explorer
5. Totals and comparison workspaces
6. State-aware design tokens and saved views

## Phase 1: Shared workspace controls

### Goal

Create a standard control row that can be reused across analytics, activities, workouts, and planning.

### Why first

- It unlocks consistency across the app.
- It is the clearest transferable pattern from Intervals.icu.
- It makes later features cheaper to add.

### Checklist

- [ ] Add a reusable `WorkspaceToolbar` component.
- [ ] Add a reusable `DateRangeControl` component.
- [ ] Add a reusable `SportSelectorTabs` component.
- [ ] Add a reusable `ViewToggle` component.
- [ ] Add a reusable `FilterSheet` component for mobile and compact desktop filtering.
- [ ] Standardize URL query params across workspaces.

### URL shape to standardize

- `period=`
- `sport=`
- `view=`
- `filters=`
- `compare=`

### First integration targets

- [ ] [src/app/(app)/analytics/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/analytics/page.tsx)
- [ ] [src/app/(app)/activities/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/activities/page.tsx)
- [ ] [src/app/(app)/workouts/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/workouts/page.tsx)
- [ ] [src/app/(app)/activities/calendar/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/activities/calendar/page.tsx)
- [ ] [src/app/(app)/plan/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/plan/page.tsx)

### New files likely needed

- [ ] `src/components/workspace-toolbar.tsx`
- [ ] `src/components/date-range-control.tsx`
- [ ] `src/components/sport-selector-tabs.tsx`
- [ ] `src/components/view-toggle.tsx`
- [ ] `src/components/filter-sheet.tsx`
- [ ] `src/lib/workspace-query.ts`

### Definition of done

- Every major authenticated page uses the same top control language.
- Filters and period selection survive refresh via the URL.
- Mobile uses the same model through a sheet, not separate logic.

## Phase 2: Activity detail depth

### Goal

Turn activity detail into a workspace, not a single summary page.

### Why second

- Activity detail is one of the highest-value screens in the product.
- The current implementation is useful but shallow.
- Intervals.icu clearly invests heavily here.

### Checklist

- [ ] Add subview tabs for `summary`, `curves`, `zones`, `raw`, and `route`.
- [ ] Add a reusable tab header for detail workspaces.
- [ ] Add a stream selector for `power`, `heartrate`, `cadence`, `speed`, and `distance` where available.
- [ ] Add a peak/curve selector panel.
- [ ] Add a planned-vs-actual or linked-workout panel.
- [ ] Add actions for notes, flags, and metadata when the backend shape is confirmed.
- [ ] Add a raw-data table view for key stream samples or interval blocks.

### Existing file to deepen

- [ ] [src/app/(app)/activities/[id]/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/activities/[id]/page.tsx)

### Supporting files likely needed

- [ ] `src/components/detail-tabs.tsx`
- [ ] `src/components/stream-selector.tsx`
- [ ] `src/components/power-curve-panel.tsx`
- [ ] `src/components/zone-breakdown-panel.tsx`
- [ ] `src/components/raw-data-table.tsx`

### API follow-ups

- [ ] Expand activity fetch to request alternate `include` and `stream_fields` sets based on the selected tab.
- [ ] Add lightweight normalizers for curve and zone payloads in [src/lib/api/activities.ts](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/lib/api/activities.ts)

### Definition of done

- Activity detail supports multiple analytical modes without leaving the page.
- Switching tabs does not feel like navigating to separate products.

## Phase 3: Planning drawers and view switching

### Goal

Make planning feel structured and inspectable instead of only list output.

### Why third

- Intervals.icu uses plan and event detail dialogs heavily.
- Evandus already has calendar and plan routes, so the next leverage point is detail interactions.

### Checklist

- [ ] Add a shared `EventDetailDrawer`.
- [ ] Add a shared `PlanDetailDrawer`.
- [ ] Support opening selected calendar items into the drawer.
- [ ] Add a route-level view switch between `activities`, `calendar`, and `plan`.
- [ ] Add quick actions from dashboard and workouts into planning.

### Existing files to extend

- [ ] [src/app/(app)/activities/calendar/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/activities/calendar/page.tsx)
- [ ] [src/app/(app)/plan/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/plan/page.tsx)
- [ ] [src/app/(app)/dashboard/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/dashboard/page.tsx)

### New files likely needed

- [ ] `src/components/event-detail-drawer.tsx`
- [ ] `src/components/plan-detail-drawer.tsx`
- [ ] `src/components/planning-summary.tsx`

### API follow-ups

- [ ] Add read helpers for selected timeline items in [src/lib/api/calendar.ts](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/lib/api/calendar.ts)
- [ ] Add normalized plan detail helpers in [src/lib/api/plans.ts](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/lib/api/plans.ts)
- [ ] Prepare for write operations against calendar item endpoints in a later pass

### Definition of done

- Selecting a planned or completed item opens detail in-context.
- Users can move between list, calendar, and plan views without losing context.

## Phase 4: Power-user activity explorer

### Goal

Move the activities screen from “recent table” to “explorer”.

### Why fourth

- Bulk operations, compare, and saved filters depend on a stronger explorer foundation.

### Checklist

- [ ] Add filter state for type, date range, duration, distance, and name.
- [ ] Add column presets.
- [ ] Add row selection.
- [ ] Add bulk actions placeholder UI.
- [ ] Add compare mode entry point.
- [ ] Add saved-view presets later if the URL model is working well.

### Existing file to extend

- [ ] [src/app/(app)/activities/page.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/(app)/activities/page.tsx)

### New files likely needed

- [ ] `src/components/activity-table.tsx`
- [ ] `src/components/activity-filters.tsx`
- [ ] `src/components/bulk-action-bar.tsx`

### API follow-ups

- [ ] Add query builders for activities in [src/lib/api/activities.ts](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/lib/api/activities.ts)
- [ ] Fetch filter metadata once the backend path is needed

### Definition of done

- The activities page behaves like a filterable explorer, not just a feed.

## Phase 5: Totals and comparison workspaces

### Goal

Add the first dedicated analytical workspaces beyond chart tabs.

### Why fifth

- Intervals.icu shows clear value in totals tables and comparisons.
- These are useful power-user surfaces, but they depend on the earlier control model.

### Checklist

- [ ] Add a totals route under analytics or activities.
- [ ] Add grouped totals cards and configurable summary rows.
- [ ] Add a compare route for activity-to-activity or period-to-period comparisons.
- [ ] Add reusable table row components for totals output.
- [ ] Add comparison presets to the URL.

### Candidate route additions

- [ ] `src/app/(app)/analytics/totals/page.tsx`
- [ ] `src/app/(app)/activities/compare/page.tsx`

### New files likely needed

- [ ] `src/components/totals-table.tsx`
- [ ] `src/components/comparison-header.tsx`
- [ ] `src/components/period-comparison-chart.tsx`

### API follow-ups

- [ ] Use current v2 load/efficiency/zone summaries as the first totals source
- [ ] Wrap legacy comparison endpoints behind typed helpers when needed

### Definition of done

- Users can answer both:
  - “what happened this period?”
  - “how does this compare to another period or activity?”

## Phase 6: State-aware design tokens and saved views

### Goal

Make the UI more domain-native and more efficient for repeat use.

### Why sixth

- This is valuable, but it should sit on top of stable workflows.

### Checklist

- [ ] Add named design tokens for training-state semantics.
- [ ] Replace ad hoc activity/fitness color assignments with semantic tokens.
- [ ] Add saved analytics and explorer views.
- [ ] Add installable PWA follow-up if the shell remains stable.

### Token areas to add

- [ ] readiness
- [ ] fatigue
- [ ] fitness
- [ ] recovery
- [ ] threshold / quality
- [ ] risk / overload

### Existing files likely affected

- [ ] [src/app/globals.css](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/app/globals.css)
- [ ] [src/components/ui.tsx](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/components/ui.tsx)
- [ ] [src/lib/utils.ts](/c:/devel/proj_evandus/experiments/evandus_fe_codex/src/lib/utils.ts)

### Definition of done

- Training state is visually encoded consistently across dashboard, analytics, activities, and planning.

## Suggested execution batches

### Batch A

- shared toolbar
- date range
- sport tabs
- view toggle
- query-state utilities

### Batch B

- activity detail tabs
- stream selector
- zone panel
- planned-vs-actual side panel

### Batch C

- calendar detail drawer
- plan detail drawer
- cross-view switching

### Batch D

- activity explorer filters
- selection
- bulk actions
- compare entry points

### Batch E

- totals route
- comparison route
- semantic tokens
- saved views

## Recommended next coding step

Start with Phase 1.

The highest-leverage concrete implementation is:

1. build `WorkspaceToolbar`
2. build `DateRangeControl`
3. build `SportSelectorTabs`
4. build `ViewToggle`
5. wire them into analytics first
6. reuse them in activities and calendar immediately after

That gives Evandus the clearest structural upgrade from the Intervals.icu review with the least wasted work.
