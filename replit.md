# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### `artifacts/api-server` — REST API for Dietit
- Express 5 + Drizzle + Postgres + object storage (Replit App Storage)
- Token auth (HMAC-sha256 SESSION_SECRET, 30-day sessions, `Authorization: Bearer <token>`)
- Routes: `/api/auth/login`, `/api/auth/logout`, `/api/me`, `/api/me/dashboard`, `/api/me/diet-plan`, `/api/me/photos`, `/api/me/progress`, `/api/me/reminders`, `/api/storage/*` (signed PUT upload + secured GET)
- Auto-seeds 3 demo clients on startup, including `demo@dietit.app / demo123`

### `artifacts/dietit` — Expo (React Native) client app
- Tabs: Home / Diet Plan / Upload / Progress / Profile, plus `(auth)/login`
- Uses `@workspace/api-client-react` (Orval-generated react-query hooks)
- Token persisted via `@react-native-async-storage/async-storage`; base URL derived from `EXPO_PUBLIC_DOMAIN` (native) or `window.location.origin` (web)
- Meal photos uploaded via `expo-image-picker` (camera + gallery) → signed PUT to App Storage → `/api/me/photos`
- Weight chart drawn with `react-native-svg`

## Schema notes

- `lib/api-zod/src/index.ts` only re-exports `./generated/api`. **Do not** also export `./generated/types` — TS interface names (e.g. `Client`) collide with the generated zod schema consts.
- Object paths are stored as `/objects/uploads/<id>` and served via `/api/storage/objects/<id>`.
