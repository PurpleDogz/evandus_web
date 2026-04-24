# AGENTS.md

## Scope

These instructions apply to the entire `evandus_web` repository.

## Project

This is the modern Evandus frontend built with Next.js, React, TypeScript, and Tailwind CSS. It talks to the Evandus backend through local API helpers under `src/lib/api`.

## Commands

- Install dependencies: `npm install`
- Start development server: `npm run dev`
- Run lint: `npm run lint`
- Build production bundle: `npm run build`

The dev server normally runs at `http://localhost:3000`.

## Code Style

- Use TypeScript and React Server Components by default in `src/app`.
- Add `"use client"` only for components that need browser state, event handlers, effects, or DOM APIs.
- Keep server-side data fetching in pages/layouts or API helper modules. Do not call exports from client modules inside server components.
- Prefer existing shared UI primitives from `src/components/ui.tsx`.
- Prefer API access through existing helpers in `src/lib/api` instead of inline `fetch` calls.
- Keep component props serializable when passing data from server components into client components.
- Use `date-fns` for date formatting and manipulation.
- Use `lucide-react` for icons.
- Keep edits scoped. Avoid unrelated refactors.

## Styling

- Use Tailwind utility classes consistent with the current dark Evandus interface.
- Keep operational screens dense and readable. Avoid adding marketing-style hero sections to authenticated product pages.
- Avoid deeply nested cards. Use cards for framed tools, repeated items, and dialogs.
- Make compact dashboard content scannable first, with fuller detail behind interactions such as dialogs or dedicated pages.

## Verification

Run `npm run lint` after code changes. Run `npm run build` when changes affect routing, server/client boundaries, or production rendering behavior.

## Local Notes

- Public entry page: `src/app/page.tsx`
- Authenticated app layout: `src/app/(app)/layout.tsx`
- Dashboard/home experience: `src/app/(app)/dashboard/page.tsx`
- Shared UI primitives: `src/components/ui.tsx`
- API helpers: `src/lib/api`
- Auth helpers: `src/lib/auth.ts`
