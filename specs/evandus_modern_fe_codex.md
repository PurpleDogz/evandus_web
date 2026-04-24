# Evandus Modern Frontend Plan

## Goal

Design a modern frontend for Evandus using React + Next.js that replaces the current server-rendered, template-heavy UI with a faster, cleaner, more maintainable product experience. The new frontend should preserve the strongest ideas already present in Evandus, while improving information hierarchy, responsiveness, interaction quality, and API alignment.

This document is intentionally opinionated. It is a product + frontend architecture plan, not a literal implementation checklist.

## What the current UI already gets right

The existing UI has more product depth than a generic training dashboard. It already contains a strong base to build from:

- A home dashboard centered on readiness, fitness, fatigue, balance, and current training state.
- Activity workflows that matter to athletes: recent activities, search, detail, calendar, performance history, peaks, achievements, load heat map, segments, and comparison views.
- Workout workflows that matter to execution: workout search, workout detail, download, and AutoTrain recommendations.
- Planning workflows: calendar interaction, weekly cycle targets, training zones, and plan review.
- Mobile-specific navigation patterns already exist, especially bottom navigation and compact workout recommendation cards.
- Account, billing, integrations, and feedback already exist in product terms, even if the implementation is dated.

## Weaknesses in the current UI

The legacy UI also shows clear constraints that the new frontend should eliminate:

- Desktop and mobile are implemented as separate template sets instead of one coherent responsive system.
- Navigation is broad but shallow; users can reach many screens, but orientation inside a section is weak.
- The visual language is mostly tables, cards, and inline controls rather than clear page-level composition.
- Dialog-driven flows hide too much important behavior.
- State management is fragmented across jQuery, template variables, and direct DOM manipulation.
- Charts are powerful, but the surrounding UX does not explain them well enough.
- The workout and planning experience is useful but could be much more guided.

## Product vision

The new frontend should feel like a modern training operating system, not a collection of reports.

Primary experience goals:

- Make daily decision-making easy: "What should I do today?"
- Make activity review fast: "What happened in this session?"
- Make planning actionable: "What should my next week look like?"
- Make workout selection obvious: "Which workout fits my readiness and goal?"
- Make advanced analytics accessible without dumbing them down.

Primary personas:

- Athlete: reviews activities, monitors readiness, chooses workouts, manages calendar.
- Performance-focused athlete: uses peaks, PMC, zones, eFTP, comparisons, and history.
- Coach: reviews athlete status, calendar, compliance, and prescribed work.
- Admin/support: handles account, health, data, and support operations.

## Recommended frontend architecture

### Core stack

- `Next.js` with App Router
- `React` + `TypeScript`
- `Tailwind CSS` for layout and tokens
- `shadcn/ui` on top of `Radix UI` for accessible primitives
- `TanStack Query` for API state
- `Zustand` for local UI state
- `React Hook Form` + `Zod` for forms and validation
- `next-themes` for dark/light/system themes
- `date-fns` for date handling

### Why this stack

- Next.js App Router gives a strong split between server-rendered shell data and client-side interaction-heavy modules.
- TanStack Query fits Evandus well because the product is read-heavy, data-dense, and filter-driven.
- Zustand is enough for cross-screen UI concerns without introducing Redux-level ceremony.
- shadcn/ui gives modern baseline components without locking the product into a rigid design system.

### Rendering approach

Use a hybrid model:

- Server Components for page shells, initial route data, and SEO/public pages.
- Client Components for charts, tables, maps, drag-and-drop planning, filter builders, and drill-down panels.
- Route Handlers in Next.js for a thin BFF layer where backend normalization is useful during migration.

### API strategy

Build against v2 APIs first where they exist:

- `activities`
- `workouts`
- `calendar`
- `analytics/summary`

Where v2 does not yet cover a needed workflow, use a thin adapter layer in Next.js to normalize legacy responses into the same frontend shape. The UI should not directly mirror backend inconsistencies.

### Authentication strategy

Do not introduce a second auth system unless required. Prefer:

- Existing backend-issued HTTP-only session or access cookie
- Next.js middleware for route protection
- Optional BFF proxy for token/cookie forwarding and response normalization

Avoid adding `NextAuth` unless login modes expand materially.

## Backend API contract for the frontend

### Base path conventions

The current backend exposes two distinct surfaces:

- HTML/OAuth surface: `${APP_HOST_URL}`
- JSON API surface: `${APP_HOST_URL}/api`

In a typical deployment where `APP_HOST_URL=/app`, the effective bases are:

- HTML/OAuth: `/app`
- JSON API: `/app/api`

For the new Next.js frontend, use the JSON API for application data. Only use the HTML/OAuth surface for login redirects, logout, and integration callback flows that already live there.

### How protected API calls authenticate

Protected backend routes currently accept auth in this order:

- HTTP-only auth cookie
- `Authorization: Bearer <token>` header
- `?access=<token>` query param

Frontend guidance:

- Browser app: prefer HTTP-only cookie or a same-origin proxy that forwards the cookie.
- Server-side Next.js fetches: forward the incoming cookie, or attach a bearer token if the frontend owns token storage.
- Avoid `access` query param in the web app except for legacy embedded/mobile compatibility.

### Login and session handling

#### Recommended browser login flow

For a normal web login screen in Next.js, use the backend form-login endpoint:

- `POST ${APP_HOST_URL}/auth/token`
- content type: `application/x-www-form-urlencoded`
- fields: `username`, `password`

Behavior:

- on success, backend sets the auth cookie
- response body returns JSON like `{ success: true, redirect: <app_url> }`
- Next.js can then redirect into the authenticated app shell

This is the simplest path if the Next.js frontend is served on the same origin or behind the same reverse proxy as the backend.

#### Recommended token login flow for BFF, mobile, or headless clients

Use:

- `POST ${APP_HOST_URL}/auth/api_token`

Supported request styles:

- basic auth payload: `{ "username": "...", "password": "..." }`
- provider token payload: `{ "provider": "google|facebook|apple", "provider_token": "..." }`
- impersonation payload: `{ "impersonate_token": "...", "username": "target-user" }`

Useful optional fields:

- `platform`
- `app_version`
- `build_version`
- `fullname`
- `user_properties`

Success response includes:

- `access_token`
- `token_type`
- `refresh_token`
- `expiry`

This flow is the right choice if Next.js uses a BFF pattern and wants to manage upstream tokens explicitly.

#### OAuth redirect login flows already provided by the backend

If the frontend wants to reuse backend-managed OAuth redirects instead of implementing provider SDK flows in Next.js, use:

- `GET ${APP_HOST_URL}/login_google`
- `GET ${APP_HOST_URL}/login_facebook`
- `GET ${APP_HOST_URL}/login_apple`

These redirect into provider auth and return through:

- `${APP_HOST_URL}/auth_google`
- `${APP_HOST_URL}/auth_facebook`
- `${APP_HOST_URL}/auth_apple`

Those callbacks already create the backend auth cookie and redirect back into the app.

Recommendation:

- For browser web, either fully reuse these redirect endpoints or fully own provider login in Next.js and exchange the provider token through `/auth/api_token`.
- Do not split responsibility in a half-way way.

#### Session maintenance

Use these endpoints:

- `POST ${APP_HOST_URL}/api/validate_token`
- `POST ${APP_HOST_URL}/api/refresh_token`
- `POST ${APP_HOST_URL}/api/logout_token`
- `GET ${APP_HOST_URL}/logout`

Recommended behavior:

- Browser app with cookie auth: use `GET /logout` for sign-out.
- BFF or bearer-token clients: use `POST /api/logout_token` and clear local session state.
- On `401`, try one refresh path only, then force re-auth.

### Deployment recommendation for auth

Because the current backend sets and validates its own auth cookie, the cleanest deployment is:

- Next.js and backend behind the same top-level origin
- Next.js either reverse-proxied under the same site, or using a same-origin BFF layer

That avoids cross-site cookie problems and keeps browser auth simple.

## Screen-to-endpoint map

This section describes which backend APIs the Next.js frontend should call for each major screen or workspace.

### App shell bootstrap

Use these APIs when the authenticated shell loads:

- `POST ${APP_HOST_URL}/api/athlete`
- `POST ${APP_HOST_URL}/api/athlete_roles`
- `POST ${APP_HOST_URL}/api/get_user_profile`
- `POST ${APP_HOST_URL}/api/message_unread_count`
- `POST ${APP_HOST_URL}/api/integration_status`

Purpose:

- identify the athlete
- load roles and feature access
- load profile and plan defaults
- show unread notifications
- show sync status and latest activity freshness

### Dashboard

Recommended API composition:

- `POST ${APP_HOST_URL}/api/athlete`
- `POST ${APP_HOST_URL}/api/athlete_ability`
- `POST ${APP_HOST_URL}/api/v2/activities/query`
- `POST ${APP_HOST_URL}/api/v2/analytics/summary/pmc`
- `POST ${APP_HOST_URL}/api/v2/analytics/summary/load`
- `GET ${APP_HOST_URL}/api/v2/calendar/timeline`
- `POST ${APP_HOST_URL}/api/v2/workouts/autotrain`
- `GET ${APP_HOST_URL}/api/v2/workouts/summary`

Suggested usage:

- recent activities panel: `v2/activities/query`
- readiness/load chart: `v2/analytics/summary/pmc` and `v2/analytics/summary/load`
- weekly plan preview: `v2/calendar/timeline?include=plans,review`
- recommended workout card: `v2/workouts/autotrain`

### Activities explorer

Use:

- `GET ${APP_HOST_URL}/api/v2/activities/filters`
- `POST ${APP_HOST_URL}/api/v2/activities/query`

Optional legacy helpers while the frontend still needs them:

- `POST ${APP_HOST_URL}/api/activity_types`
- `POST ${APP_HOST_URL}/api/activity_recent`
- `POST ${APP_HOST_URL}/api/activity_search`

Recommendation:

- Build the explorer entirely on the v2 query + filters endpoints.
- Keep legacy routes only behind a frontend adapter if a missing edge case appears.

### Activity detail

Primary resource:

- `GET ${APP_HOST_URL}/api/v2/activities/{activity_id}`

Recommended query shape:

- `include=annotations,athlete,laps,peaks,streams,zones`
- `stream_fields=time,timestamp,power,heartrate,cadence,speed,distance`

Useful secondary APIs:

- `POST ${APP_HOST_URL}/api/activity_zones`
- `POST ${APP_HOST_URL}/api/power_curve_detail`
- `POST ${APP_HOST_URL}/api/pace_curve_detail`
- `POST ${APP_HOST_URL}/api/annotation_detail`
- `POST ${APP_HOST_URL}/api/activity_get_meta`
- `POST ${APP_HOST_URL}/api/activity_set_meta`
- `POST ${APP_HOST_URL}/api/activity_set_rpe`
- `POST ${APP_HOST_URL}/api/activity_delete`

Use the v2 activity resource as the screen base. Use the legacy analytics/detail endpoints only for specialized detail panels that do not yet have v2 equivalents.

### Activity calendar

Use:

- `GET ${APP_HOST_URL}/api/v2/calendar/items/lru`
- `GET ${APP_HOST_URL}/api/v2/calendar/items`
- `GET ${APP_HOST_URL}/api/v2/calendar/items/{item_id}`
- `POST ${APP_HOST_URL}/api/v2/calendar/items`
- `PATCH ${APP_HOST_URL}/api/v2/calendar/items/{item_id}`
- `DELETE ${APP_HOST_URL}/api/v2/calendar/items/{item_id}`
- `POST ${APP_HOST_URL}/api/v2/calendar/items/{item_id}/clone`
- `GET ${APP_HOST_URL}/api/v2/calendar/timeline`
- `GET ${APP_HOST_URL}/api/v2/calendar/review/weekly`
- `GET ${APP_HOST_URL}/api/v2/calendar/plans`

Recommendation:

- Treat `v2/calendar/timeline` as the main calendar read model.
- Treat `v2/calendar/items*` as the planning write model.
- Use `review/weekly` and `plans` for side panels and weekly summaries.

### Analytics workspace

Use:

- `GET ${APP_HOST_URL}/api/v2/analytics/summary/filters`
- `POST ${APP_HOST_URL}/api/v2/analytics/summary/efficiency`
- `POST ${APP_HOST_URL}/api/v2/analytics/summary/eftp`
- `POST ${APP_HOST_URL}/api/v2/analytics/summary/pmc`
- `POST ${APP_HOST_URL}/api/v2/analytics/summary/power_zone`
- `POST ${APP_HOST_URL}/api/v2/analytics/summary/pace_zone`
- `POST ${APP_HOST_URL}/api/v2/analytics/summary/heart_rate_zone`
- `POST ${APP_HOST_URL}/api/v2/analytics/summary/load`

Legacy analytics still needed for advanced screens:

- `POST ${APP_HOST_URL}/api/peak_power_curve`
- `POST ${APP_HOST_URL}/api/peak_pace_curve`
- `POST ${APP_HOST_URL}/api/power_performance_profile`
- `POST ${APP_HOST_URL}/api/pace_performance_profile`
- `POST ${APP_HOST_URL}/api/activity_history_compare`
- `POST ${APP_HOST_URL}/api/activity_athlete_compare`
- `POST ${APP_HOST_URL}/api/activity_athlete_compare_hth`
- `POST ${APP_HOST_URL}/api/activity_streaks`
- `POST ${APP_HOST_URL}/api/summary_power_curve`
- `POST ${APP_HOST_URL}/api/summary_pace_curve`

Recommendation:

- Use the v2 summary endpoints for all standard charting pages.
- Wrap peaks, comparisons, and advanced historical views behind a frontend service module until those APIs are modernized.

### Workout library

Use:

- `GET ${APP_HOST_URL}/api/v2/workouts/filters`
- `POST ${APP_HOST_URL}/api/v2/workouts/query`
- `GET ${APP_HOST_URL}/api/v2/workouts/{workout_id}`
- `GET ${APP_HOST_URL}/api/v2/workouts/{workout_id}/download`
- `GET ${APP_HOST_URL}/api/v2/workouts/summary`

Recommended defaults:

- workout browse/search: `v2/workouts/query`
- detail page: `v2/workouts/{id}?include=profile,athlete_profile,history`
- download button: `v2/workouts/{id}/download?format=zwo`
- alternate export: `v2/workouts/{id}/download?format=per_second`

### AutoTrain

Use:

- `GET ${APP_HOST_URL}/api/v2/workouts/autotrain/filters`
- `POST ${APP_HOST_URL}/api/v2/workouts/autotrain`

Recommendation:

- fetch filters at page load so the UI can explain valid durations, focus, family, and response capabilities
- use the ordered recommendation slots returned by v2 rather than rebuilding the old Base/Achievable/Challenge logic client-side

### Plan and zones

Use:

- `POST ${APP_HOST_URL}/api/plan`
- `POST ${APP_HOST_URL}/api/plan_zone_list`
- `POST ${APP_HOST_URL}/api/profile_zones`
- `POST ${APP_HOST_URL}/api/get_plan_cycle`
- `POST ${APP_HOST_URL}/api/set_plan_cycle`
- `POST ${APP_HOST_URL}/api/get_athlete_weekly_plan`
- `POST ${APP_HOST_URL}/api/get_athlete_weekly_plan_settings`
- `POST ${APP_HOST_URL}/api/set_athlete_weekly_plan_settings`

This area is still largely legacy-shaped. A Next.js BFF adapter should normalize these responses before they reach React components.

### Profile, account, and integrations

Use:

- `POST ${APP_HOST_URL}/api/get_user_profile`
- `POST ${APP_HOST_URL}/api/set_user_profile`
- `POST ${APP_HOST_URL}/api/get_profile_timezones`
- `POST ${APP_HOST_URL}/api/get_user_setting`
- `POST ${APP_HOST_URL}/api/set_user_setting`
- `POST ${APP_HOST_URL}/api/get_user_properties`
- `POST ${APP_HOST_URL}/api/remove_user_integration`
- `POST ${APP_HOST_URL}/api/add_user_integration`
- `POST ${APP_HOST_URL}/api/remove_user_account`
- `POST ${APP_HOST_URL}/api/integration_status`

For Strava connect/disconnect flows:

- initiate provider OAuth from the UI
- let the backend complete the token exchange through `${APP_HOST_URL}/strava_exchange_token`
- refresh integration state through `/api/integration_status` and `/api/get_user_profile`

### Messages and feedback

Use:

- `POST ${APP_HOST_URL}/api/message_item_list`
- `POST ${APP_HOST_URL}/api/message_mark_as_read`
- `POST ${APP_HOST_URL}/api/message_unread_count`
- `POST ${APP_HOST_URL}/api/set_feedback_item`

### Segments

Use legacy APIs for now:

- `POST ${APP_HOST_URL}/api/segment_search`
- `POST ${APP_HOST_URL}/api/segment_detail`
- `POST ${APP_HOST_URL}/api/segment_types`
- `POST ${APP_HOST_URL}/api/group_common_segments`
- `POST ${APP_HOST_URL}/api/group_segment_leaderboard`

This area would benefit from a future v2 pass similar to activities and workouts.

### Coach and admin

Coach-leaning data:

- `POST ${APP_HOST_URL}/api/get_athlete_weekly_plan`
- `POST ${APP_HOST_URL}/api/get_athlete_weekly_plan_settings`
- `POST ${APP_HOST_URL}/api/set_athlete_weekly_plan_settings`

Admin/support APIs:

- `POST ${APP_HOST_URL}/api/admin/user_search`
- `POST ${APP_HOST_URL}/api/admin/activity_data_list`
- `POST ${APP_HOST_URL}/api/admin/activity_data_get`
- `POST ${APP_HOST_URL}/api/admin/activity_meta_get`
- `POST ${APP_HOST_URL}/api/admin/activity_cache_clear`
- `POST ${APP_HOST_URL}/api/admin/user_payment_delete`
- `POST ${APP_HOST_URL}/api/admin/user_payment_set`
- `POST ${APP_HOST_URL}/api/admin/user_subscription_models_get`
- `POST ${APP_HOST_URL}/api/admin/set_user_offer_redeem`
- `POST ${APP_HOST_URL}/api/admin/get_user_offer_redeem`

## Suggested frontend API client modules

The Next.js codebase should expose typed API modules rather than scattering `fetch()` calls across components.

Recommended modules:

- `lib/api/auth.ts`
- `lib/api/athlete.ts`
- `lib/api/activities.ts`
- `lib/api/activity-analytics.ts`
- `lib/api/workouts.ts`
- `lib/api/calendar.ts`
- `lib/api/plans.ts`
- `lib/api/profile.ts`
- `lib/api/messages.ts`
- `lib/api/segments.ts`
- `lib/api/admin.ts`

Each module should:

- own route construction
- own request/response typing
- normalize legacy payloads where needed
- expose TanStack Query hooks from a separate `lib/query/*` layer

## Layout recommendation

## Use a three-zone authenticated app shell

### Desktop layout

- Left rail navigation, collapsible
- Top command bar
- Main content area
- Optional right-side insight/action drawer on analytics and detail screens

### Left rail

Recommended top-level navigation:

- Dashboard
- Activities
- Calendar
- Analytics
- Workouts
- Plan
- Coach
- Account
- Admin

The left rail should support:

- section icons + labels
- current route highlighting
- collapsible mode
- workspace switcher if athlete/coach/admin context expands later

### Top command bar

The top bar should contain:

- global search / command palette trigger
- athlete switcher or profile selector
- date range context
- sync status
- notifications
- quick actions: add calendar item, refresh sync, download workout, open today

### Right drawer

Use a contextual drawer instead of modal overload. It should show:

- activity quick facts
- workout rationale
- plan notes
- calendar item editor
- coach comments
- change history or sync issues

### Mobile layout

Use a dedicated mobile app shell, but not separate mobile pages.

- Bottom nav with: Dashboard, Activities, Calendar, Workouts, More
- Sticky page header with page title + quick action
- Filters in a slide-over sheet
- Detail pages with stacked cards and sticky summary

This keeps the good idea from the existing mobile UI, but removes template duplication.

## Design system direction

### Visual tone

The product should feel premium, analytical, and calm.

- Dark-first design, with strong light-mode support
- Large metric typography
- Dense but readable data layouts
- Color used to signal training state, not decorate everything

### Core UI patterns

- Metric cards for readiness, load, intensity, weekly totals
- Section headers with context and one primary action
- Saved filter bars for search-heavy screens
- Split layouts for list/detail workflows
- Sticky analytical summaries on long-scrolling pages
- Drawer-first editing instead of pop-up-heavy modals

### Key interaction patterns

- Command palette for jump-to-screen and quick actions
- Keyboard shortcuts for power users
- URL-driven filters for shareable views
- Drill-down from charts into underlying activities/workouts
- Hover and scrub interactions on time-series charts

## Screen plan

## Public screens

### 1. Landing page

Purpose:

- Explain Evandus clearly
- Show training analytics, workout guidance, and planning value
- Drive sign-up or app install

Sections:

- hero with readiness dashboard visual
- feature strip
- screenshots or motion previews
- pricing / subscription summary
- social proof
- FAQ

### 2. Login / signup / auth callback

Use a clean auth surface with:

- email/password if supported
- Strava or external auth options
- clear error states
- "continue where you left off" behavior

### 3. About / policies / support

Consolidate current about, FAQ, policies, and help into a clean docs-style information area.

## Authenticated core screens

### 4. Dashboard

This should become the product anchor.

Recommended modules:

- Today card: readiness, recommended action, sync freshness
- Performance strip: fitness, fatigue, balance, current zone
- Mini PMC or load trend
- Weekly calendar preview
- Recent activities
- Recommended workout card
- Peaks or PR highlight
- Open issues: missing sync, stale thresholds, incomplete zones

This screen should answer:

- how am I doing?
- what changed recently?
- what should I do next?

### 5. Activities explorer

This should replace the current split between recent and search.

Features:

- unified activity list with saved views
- fast filters: type, date range, load, duration, source, tags
- configurable columns
- inline spark metrics
- bulk compare / export / inspect

Recommended layout:

- page header
- sticky filter bar
- summary cards
- table or card toggle
- optional detail preview side panel

### 6. Activity detail

This is one of the highest-value screens in the product and deserves the most polish.

Sections:

- hero summary: name, type, date, distance, duration, load, intensity
- map with route and segment markers
- chart tabs: power, pace, heart rate, elevation, cadence, multi-series
- lap/interval table
- zone breakdown
- achievements / PRs
- matching workout or planned-vs-actual comparison
- notes / flags / delete / resync actions

Recommended layout:

- top summary strip
- map + charts in a split layout
- secondary tabs below for intervals, zones, achievements, raw stats
- persistent right drawer for quick facts and actions

### 7. Activity calendar

This should be a full planning workspace, not just a display.

Views:

- month
- week
- agenda

Features:

- drag-and-drop scheduling
- planned vs completed overlays
- quick-add training session
- attach workout to a day
- weekly training load summary
- recovery/readiness coloring
- review drawer for a selected week

This should absorb the best parts of the existing calendar, weekly review, and plan summary flows.

### 8. Progression and trends

Combine the strongest ideas from:

- activity history
- weekly history
- load heat map
- estimated FTP
- PMC

Sub-pages or tabs:

- load
- fitness/fatigue/balance
- distance/duration
- eFTP
- efficiency
- power zone
- pace zone
- heart rate zone

This section should default to clear, explainable views rather than technical jargon.

### 9. Peaks and achievements

Existing peaks and achievements should become a strong "motivation + benchmarking" section.

Screens:

- peaks dashboard
- power/pace curve detail
- achievements timeline
- season bests
- milestone badges

Nice addition:

- compare peak curves across seasons
- highlight how a new session moved the curve

### 10. Comparisons and leaderboards

Merge current comparison screens into a cleaner section:

- activity compare
- athlete compare
- history compare
- leaderboards

Features:

- compare two activities
- compare date ranges
- compare athlete vs athlete where permissions allow
- save comparison presets

### 11. Segments

The existing segment concept is useful, but should be rebuilt with clearer purpose:

- starred/favorite segments
- segment effort history
- leaderboard
- course map
- best effort context

## Workout screens

### 12. Workout library

The current workout search contains the right idea. The new version should include:

- searchable workout library
- filter sidebar
- workout cards with mini profile chart
- duration, load, IF, zone, difficulty, family, tags
- favorites and recent downloads
- download actions: default `zwo`, alternate `per_second`

Recommended view modes:

- grid for browsing
- table for power users

### 13. Workout detail

A dedicated detail route should show:

- workout profile chart
- target focus and zone distribution
- duration, load, IF, difficulty
- usage history
- compatible platforms
- download options
- schedule onto calendar

### 14. AutoTrain

The existing Base / Achievable / Challenge pattern is good and should remain.

Improve it with:

- clearer explanation of why each workout is recommended
- target day selection
- constraints: duration, focus, fatigue tolerance, indoor/outdoor
- one-click schedule
- one-click download
- "show alternatives" action

This should feel like an assistant, not a plain result list.

### 15. Workout analytics

Keep a compact view for:

- recent workout completions
- compliance rate
- workout type distribution
- planned vs completed workout history

## Planning screens

### 16. Training plan overview

Use a dedicated plan home with:

- current block summary
- weekly target hours/load
- focus areas
- adherence
- next key sessions

### 17. Weekly cycle builder

Modernize the existing plan cycle flow into:

- editable weekly pattern
- preferred hard/easy day setup
- activity-type distribution
- indoor/outdoor preferences
- rest day strategy

### 18. Zones and thresholds

The zone detail view should become a well-designed configuration area:

- power zones
- heart rate zones
- pace zones
- threshold history
- recommended updates
- recent effective values from analytics

## Account and support screens

### 19. Profile and preferences

- athlete profile
- units
- theme
- default views
- privacy
- notification preferences

### 20. Integrations

This should be stronger than the current account page.

Sections:

- Strava connection
- sync health
- last sync timestamps
- retry sync action
- permissions status
- connected devices/services

### 21. Billing and subscription

- current plan
- renewal info
- upgrade / manage plan
- feature comparison
- mobile app subscription guidance if still required

### 22. Feedback and support

- issue report
- feature request
- known issues
- support links

## Coach and admin screens

### 23. Coach workspace

The current coach page is too thin. A modern version should include:

- athlete roster
- readiness summary across athletes
- plan compliance
- upcoming prescribed sessions
- quick message/comment tools

### 24. Admin workspace

Keep this internal, but modernize it:

- system status
- user search
- integration failures
- job queue / service health
- audit trail

## Recommended route map

Suggested Next.js route structure:

```text
app/
  (public)/
    page.tsx
    login/page.tsx
    about/page.tsx
    pricing/page.tsx
    support/page.tsx
    policies/page.tsx
  (app)/
    dashboard/page.tsx
    activities/page.tsx
    activities/[id]/page.tsx
    activities/calendar/page.tsx
    activities/trends/page.tsx
    activities/peaks/page.tsx
    activities/compare/page.tsx
    activities/segments/page.tsx
    analytics/page.tsx
    analytics/pmc/page.tsx
    analytics/eftp/page.tsx
    analytics/zones/page.tsx
    workouts/page.tsx
    workouts/[id]/page.tsx
    workouts/autotrain/page.tsx
    plan/page.tsx
    plan/cycle/page.tsx
    plan/zones/page.tsx
    account/profile/page.tsx
    account/integrations/page.tsx
    account/billing/page.tsx
    feedback/page.tsx
    coach/page.tsx
    admin/page.tsx
```

## Third-party libraries and components to use

### UI foundation

- `shadcn/ui`
- `@radix-ui/react-*`
- `lucide-react`
- `tailwindcss`
- `class-variance-authority`
- `tailwind-merge`
- `next-themes`

### Data and forms

- `@tanstack/react-query`
- `zustand`
- `react-hook-form`
- `zod`
- `@hookform/resolvers`

### Tables and virtualization

- `@tanstack/react-table`
- `@tanstack/react-virtual`

If the admin/product direction becomes extremely grid-heavy, consider `AG Grid` for internal screens only.

### Charts and analytics

Preferred:

- `@visx/*`
- `d3`

Reason:

- Evandus needs custom sports analytics charts more than generic BI charts.
- Visx gives React-friendly structure while still allowing precise D3 logic for PMC, peaks, zone distributions, power curves, and workout profiles.

Optional secondary chart tool:

- `echarts-for-react`

Use only if a few dense comparison charts are faster to ship with ECharts than custom Visx builds.

### Maps

Preferred:

- `maplibre-gl`
- `react-map-gl`

Alternative:

- `react-leaflet`

MapLibre is the better long-term option if the product needs richer interactivity and lower vendor lock-in.

### Calendar and drag/drop

- `@fullcalendar/react`
- `@fullcalendar/daygrid`
- `@fullcalendar/timegrid`
- `@fullcalendar/interaction`
- `dnd-kit`

This is worth it. Calendar is a core Evandus workflow and should not be a custom brittle widget.

### Motion and feedback

- `framer-motion`
- `sonner`
- `cmdk`

Use motion sparingly for panel transitions, not decorative animation.

### Testing and docs

- `Playwright`
- `Vitest`
- `@testing-library/react`
- `MSW`
- `Storybook`

## Suggested page-level compositions

### Dashboard composition

- top hero with readiness + recommendation
- 4-up metric strip
- left: PMC / load trend
- right: week plan + upcoming workout
- bottom: recent activities + notable achievements

### Explorer composition

- page title and saved views
- sticky filter bar
- summary chips
- main results region
- optional preview drawer

### Detail composition

- compact header
- summary cards
- primary visual region
- secondary tabs
- sticky action rail

### Calendar composition

- header with view switch + add action
- left filter or mini summary rail
- central calendar grid
- right review drawer

## Product ideas worth adding beyond the current UI

- Daily briefing panel: concise summary of readiness, last session impact, and next best action.
- Explain-this-chart helper: plain-language interpretation of PMC, eFTP, and zone changes.
- Workout rationale card: why this workout is suggested today.
- Training consistency score: recent adherence, recovery balance, and risk signal.
- Saved workspaces: "Race build", "Recovery month", "Run focus", "Indoor week".
- Timeline annotations: mark illness, travel, equipment changes, or threshold resets.
- Fast compare mode from any activity card.
- Command palette actions like `Schedule endurance ride Friday`, `Open latest workout`, `Compare last two threshold rides`.

## Accessibility and quality bar

The new frontend should ship with a higher engineering bar than the current UI:

- keyboard navigable major flows
- screen-reader friendly forms and data tables
- color is not the only signal for training state
- responsive from mobile first through ultrawide
- chart tooltips usable on touch
- empty states that explain next action
- loading and sync states that are explicit

## Performance expectations

- Stream first-load dashboard shell quickly
- Defer heavy chart bundles until needed
- Use virtualization for dense tables
- Cache filter metadata aggressively
- Prefetch likely next routes from dashboards and lists
- Keep client state minimal and push filter state into the URL

## Migration approach

### Phase 1: foundation

- set up Next.js app shell
- auth integration
- design system
- dashboard
- activities explorer
- activity detail

### Phase 2: planning and workouts

- calendar
- workout library
- workout detail
- autotrain
- account/integrations

### Phase 3: advanced analytics

- trends
- PMC/eFTP/zones
- peaks/achievements
- comparisons

### Phase 4: coach and admin

- coach workspace
- admin workspace
- operational tooling

## Final recommendation

Do not rebuild the current UI screen-for-screen. Rebuild the product around a few strong workspaces:

- Dashboard
- Activities
- Calendar
- Analytics
- Workouts
- Plan
- Account

That is the right level of simplification. It preserves the product depth already present in Evandus while giving the frontend a coherent structure that can scale.
