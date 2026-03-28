# Admin Management Portal — Design Spec

**Date:** 2026-03-27
**Branch:** feat/admin-portal (to branch from feat/google-oauth)
**Status:** Approved

---

## Overview

Add a protected admin management portal to the Angular Pet Store app at `/admin`. The portal provides store administrators with inventory management, user viewing, and order history — secured by a separate username/password login independent of the existing Google OAuth flow.

---

## Requirements

| # | Requirement |
|---|---|
| 1 | Admin login via username/password (not Google OAuth) |
| 2 | Credentials stored in both `environment.ts` and `environment.prod.ts` |
| 3 | Admin session persisted in localStorage under `admin_session`, separate from user session |
| 4 | `/admin/*` routes (except `/admin/login`) protected by `adminGuard` |
| 5 | Inventory CRUD: add, edit, delete pets with name and stock count |
| 6 | Inventory changes reactively reflected in the existing `/inventory` doughnut chart via a shared observable |
| 7 | Users section: read-only table of mock users |
| 8 | Orders section: read-only table of mock orders with colour-coded status chips |
| 9 | Admin layout with sidebar navigation |
| 10 | Sign-out clears session and returns to `/admin/login` |

---

## Routes

```typescript
// Routing order matters — login MUST be declared before the guarded parent
{ path: 'admin/login', component: AdminLoginComponent },  // public, no guard
{
  path: 'admin',
  component: AdminLayoutComponent,
  canActivate: [adminGuard],
  children: [
    { path: 'inventory', component: AdminInventoryComponent },
    { path: 'users',     component: AdminUsersComponent },
    { path: 'orders',    component: AdminOrdersComponent },
    { path: '',          redirectTo: 'inventory', pathMatch: 'full' },
  ],
},
```

`adminGuard` redirects unauthenticated users to `/admin/login?returnUrl=<original>` for all guarded paths. No special-casing for the bare `/admin` path is needed — Angular resolves `/admin` to `/admin/inventory` via the child redirect before the guard runs, so the guard always receives a concrete child URL.

---

## Architecture

### Module Structure

A dedicated `AdminModule` is declared in `src/app/admin/admin.module.ts` and uses `RouterModule.forChild()` with the admin routes. `AdminModule` is imported into `AppModule` **after** `RoutingModule` — this ordering is required so `RouterModule.forRoot()` is registered before `forChild()`. The existing `routing.module.ts` does not need to be modified; the admin routes are owned entirely by `AdminModule`.

`AdminDataService` is decorated with `providedIn: 'root'` and must **not** be added to any module's `providers` array. This ensures both `InventoryComponent` (outside `AdminModule`) and admin components (inside `AdminModule`) share the same singleton instance.

### File Structure

```
src/app/admin/
  admin.module.ts
  admin-auth.service.ts
  admin-auth.service.spec.ts
  admin.guard.ts
  admin.guard.spec.ts
  admin-data.service.ts            # defines Pet, AdminUser, Order interfaces + seed data
  admin-data.service.spec.ts
  login/
    admin-login.component.ts
    admin-login.component.html
    admin-login.component.scss
    admin-login.component.spec.ts
  layout/
    admin-layout.component.ts
    admin-layout.component.html
    admin-layout.component.scss
    admin-layout.component.spec.ts
  inventory/
    admin-inventory.component.ts
    admin-inventory.component.html
    admin-inventory.component.scss
    admin-inventory.component.spec.ts
    pet-dialog/
      pet-dialog.component.ts
      pet-dialog.component.html
      pet-dialog.component.scss
      pet-dialog.component.spec.ts
  users/
    admin-users.component.ts
    admin-users.component.html
    admin-users.component.scss
    admin-users.component.spec.ts
  orders/
    admin-orders.component.ts
    admin-orders.component.html
    admin-orders.component.scss
    admin-orders.component.spec.ts
```

### Data Types

All interfaces are defined at the top of `admin-data.service.ts` and exported from there. `InventoryComponent` imports `Pet` from this file.

```typescript
export interface Pet {
  id: string;
  name: string;
  value: number;   // stock count — feeds the ngx-charts chart
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  joinedDate: string;   // ISO date string e.g. '2024-06-15'
}

export interface Order {
  orderId: string;      // MatTable columnDef key is 'orderId', displayed as "Order ID"
  petName: string;
  quantity: number;
  date: string;
  status: 'pending' | 'fulfilled' | 'cancelled';
}
```

### Migration of `data.ts`

- `DataPoint` and `single` are removed. `data.ts` is deleted.
- `Pet` (from `admin-data.service.ts`) replaces `DataPoint`.
- Seed data moves to `admin-data.service.ts` as inline `const` arrays.

The existing `InventoryComponent` spec must be updated alongside the component:
- Remove `import { single } from "../data"`
- Remove the `component.single` test
- Add a mock `AdminDataService` (with a `pets$` BehaviorSubject seeded with test data) to `TestBed.configureTestingModule` providers — without this all inventory tests will fail at fixture creation
- Add a test: chart `results` binding updates when `adminDataService.pets$` emits new values

### Services

**`AdminAuthService`**

```typescript
@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  isAdminLoggedIn$ = new BehaviorSubject<boolean>(false);

  constructor(private router: Router) { this.restoreSession(); }

  restoreSession(): void {
    const val = localStorage.getItem('admin_session');
    if (val === 'true') {
      this.isAdminLoggedIn$.next(true);
    } else if (val !== null) {
      localStorage.removeItem('admin_session'); // remove corrupted value
    }
  }

  login(username: string, password: string): boolean {
    if (username === environment.adminUsername && password === environment.adminPassword) {
      localStorage.setItem('admin_session', 'true');
      this.isAdminLoggedIn$.next(true);
      return true;
    }
    return false;
  }

  logout(): void {
    localStorage.removeItem('admin_session');
    this.isAdminLoggedIn$.next(false);
    this.router.navigate(['/admin/login']);
  }
}
```

**`AdminDataService`**

```typescript
@Injectable({ providedIn: 'root' })
export class AdminDataService {
  private _pets$ = new BehaviorSubject<Pet[]>(seedPets);
  readonly pets$: Observable<Pet[]> = this._pets$.asObservable();

  // Read-only collections — no mutations needed
  readonly users: AdminUser[] = seedUsers;
  readonly orders: Order[]    = seedOrders;

  addPet(pet: Omit<Pet, 'id'>): void {
    this._pets$.next([...this._pets$.value, { ...pet, id: crypto.randomUUID() }]);
  }

  updatePet(id: string, changes: Partial<Omit<Pet, 'id'>>): void {
    this._pets$.next(this._pets$.value.map(p => p.id === id ? { ...p, ...changes } : p));
  }

  deletePet(id: string): void {
    this._pets$.next(this._pets$.value.filter(p => p.id !== id));
  }
}

// Seed data — 4 pets matching existing data.ts values
const seedPets: Pet[] = [
  { id: '1', name: 'Dogs', value: 10000 },
  { id: '2', name: 'Cats', value: 20000 },
  { id: '3', name: 'Mice', value: 1000  },
  { id: '4', name: 'Fish', value: 1500  },
];

// 10 mock users and 10 mock orders defined inline below seedPets
```

### Auth Flow

1. User visits `/admin/*` → `adminGuard` checks `AdminAuthService.isAdminLoggedIn$.value`
2. If false → redirect to `/admin/login?returnUrl=<original>`
3. On login form submit → `AdminAuthService.login()` validates credentials
4. If valid → navigate to `returnUrl` or `/admin/inventory`
5. `AdminLoginComponent.ngOnInit` subscribes to `isAdminLoggedIn$`; if it emits `true`, navigates to `/admin/inventory`. Unsubscribes in `ngOnDestroy`.
6. On logout → `localStorage.removeItem('admin_session')`, navigate to `/admin/login`

### UI Components

**`AdminLayoutComponent`**
- `MatSidenav` fixed sidebar with `<mat-nav-list>` + `<mat-list-item routerLink>` for: Inventory, Users, Orders (requires `MatListModule`)
- Sign Out button calls `AdminAuthService.logout()`
- Top `MatToolbar`: "Pet Store Admin"
- `<router-outlet>` for active child section

**`AdminLoginComponent`**
- Reactive form with `username` and `password` controls, both required
- `MatFormField` + `MatInput` for each field
- Error message below form on invalid credentials (not per-field)
- On valid submit → calls `AdminAuthService.login()`, navigates on success

**`AdminInventoryComponent`**
- Exposes `chartData$: Observable<{name: string, value: number}[]>` as a class field, derived from `adminDataService.pets$` by mapping out the `id` field:
  ```typescript
  chartData$ = this.adminDataService.pets$.pipe(
    map(pets => pets.map(({ name, value }) => ({ name, value })))
  );
  ```
  Wait — this is for InventoryComponent, not AdminInventoryComponent. See InventoryComponent below.
- `dataSource` for `MatTable` bound directly to `adminDataService.pets$` via `async` pipe
- Columns: `name`, `value` (header "Stock"), `actions`
- "Add Pet" → `MatDialog.open(PetDialogComponent, { data: null })`
- Edit → `MatDialog.open(PetDialogComponent, { data: pet })`
- Dialog `afterClosed()` → if result defined, calls `addPet` or `updatePet`
- Delete → calls `adminDataService.deletePet(pet.id)` inline (no dialog)

**`PetDialogComponent`**
- Injected via `MAT_DIALOG_DATA`: `Pet | null`
- Reactive form: `name` (required), `value` with `<input type="number">` (required, min 0)
- Using `type="number"` ensures the form value is a JavaScript number, not a string, preventing type mismatch when passed to the service
- Pre-fills form when data is not null
- Save → `MatDialogRef.close({ name, value })` if form valid; Cancel → `MatDialogRef.close()`

**`AdminUsersComponent`**
- `MatTable` with `dataSource` bound to `adminDataService.users` (plain array, no async pipe needed)
- Columns: `name`, `email`, `joinedDate`
- Read-only, no actions

**`AdminOrdersComponent`**
- `MatTable` with `dataSource` bound to `adminDataService.orders`
- Columns: `orderId`, `petName`, `quantity`, `date`, `status`
- Status displayed with `<mat-chip [class]="'status-' + order.status">`
- CSS: `.status-fulfilled` = green, `.status-pending` = yellow, `.status-cancelled` = red
- Read-only, no actions

**`InventoryComponent` (updated)**
- Inject `AdminDataService`
- Remove constructor `Object.assign(this, { single })`
- Add class field:
  ```typescript
  chartData$ = this.adminDataService.pets$.pipe(
    map(pets => pets.map(({ name, value }) => ({ name, value })))
  );
  ```
- Template: bind `[results]="chartData$ | async"` — uses `async` pipe, no manual subscription

---

## Environment Config

Both files must be updated:

```typescript
// environment.ts AND environment.prod.ts — add to existing object
adminUsername: 'admin',
adminPassword: 'admin123',
```

---

## Angular Material Modules Required (in `AdminModule`)

- `MatSidenavModule`
- `MatToolbarModule`
- `MatTableModule`
- `MatDialogModule`
- `MatFormFieldModule`
- `MatInputModule`
- `MatButtonModule`
- `MatIconModule`
- `MatChipsModule`
- `MatListModule`
- `ReactiveFormsModule`
- `CommonModule` (for `async` pipe and `NgClass`)

---

## Testing Plan

### `AdminAuthService`
- Login with correct credentials → `isAdminLoggedIn$` emits `true`, localStorage set, returns `true`
- Login with wrong credentials → returns `false`, state unchanged
- `restoreSession()` with `'true'` in localStorage → emits `true`
- `restoreSession()` with missing key → stays `false`
- `restoreSession()` with corrupted value → clears key, stays `false`
- `logout()` → clears localStorage, emits `false`, navigates to `/admin/login`

### `adminGuard`
- Returns `true` when admin is logged in
- Returns `UrlTree` to `/admin/login?returnUrl=/admin/inventory` when not logged in

### `AdminLoginComponent`
- Shows required errors when submitted empty
- Shows invalid-credentials error on failed login
- Navigates to `/admin/inventory` on successful login (no `returnUrl`)
- Navigates to `returnUrl` from query params on successful login
- Auto-redirects to `/admin/inventory` if `isAdminLoggedIn$` emits `true` on init

### `PetDialogComponent`
- Renders empty form when `MAT_DIALOG_DATA` is `null`
- Pre-fills form when `MAT_DIALOG_DATA` is a `Pet`
- Save disabled when form invalid
- `MatDialogRef.close` called with `{ name, value }` (value is a number) on valid save
- `MatDialogRef.close` called with no args on cancel

### `AdminInventoryComponent`
- Renders rows from mocked `adminDataService.pets$`
- "Add Pet" calls `MatDialog.open` with `data: null`
- Edit calls `MatDialog.open` with pet data
- Dialog close result triggers `addPet` / `updatePet`
- Delete calls `deletePet` with correct id

### `AdminUsersComponent`
- Renders all mock users from service

### `AdminOrdersComponent`
- Renders all mock orders
- Status chip has correct CSS class per status value

### `AdminLayoutComponent`
- Renders nav links for Inventory, Users, Orders
- Sign Out button calls `AdminAuthService.logout()`

### `AdminDataService`
- `addPet` appends a new pet with generated `id` to `pets$`
- `updatePet` modifies correct entry without mutating original array
- `deletePet` removes correct entry from `pets$`
- All mutations emit a new array reference

### `InventoryComponent` (updated)
- Provide mock `AdminDataService` (with `pets$: BehaviorSubject<Pet[]>`) in `TestBed`
- Remove `import { single }` and `component.single` test
- `chartData$` emits `{ name, value }[]` (no `id`) when `pets$` updates
- `[results]` binding in template receives updated chart data via `async` pipe

---

## Out of Scope

- Real backend / API integration
- Password hashing or secure credential storage (plaintext in environment config — acceptable for a demo)
- Email-based password reset
- Pagination (mock data sets are small)
- Role hierarchy (single admin role only)
