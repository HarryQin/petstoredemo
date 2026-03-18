# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start          # Dev server at http://localhost:4200
npm run build      # Production build → dist/angular-pet-store
npm test           # Run Jest tests
npm run lint       # ESLint

# Run a single test file
npx jest src/app/todolist/todolist.component.spec.ts
```

## Architecture

Angular 17 single-page app with three routed views. No services, HTTP, or centralized state — all state is component-local.

**Routing** (`src/app/routing/routing.module.ts`):
- `/` → redirects to `/inventory`
- `/inventory` → `InventoryComponent` — ngx-charts doughnut chart of mock pet data
- `/dogs` → `DogsComponent` — currently empty
- `/todolist` → `TodoListComponent` — local todo list with add/toggle

**Data** (`src/app/data.ts`): Static `DataPoint[]` used by the inventory chart. No backend or HTTP client.

**Testing**: Jest with `ts-jest`. D3 module mocks are configured in `jest.config.js` (required because ngx-charts uses D3 ESM packages). Test files match `src/**/*.spec.ts`.

**Path alias**: `@shared/*` maps to `src/app/shared/*` (currently unused).

**Styles**: SCSS per component, Angular Material `pink-bluegrey` prebuilt theme, global styles in `src/styles.scss`.
