# Admin Management Portal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a `/admin` management portal with username/password auth, inventory CRUD, and read-only users/orders tables that shares live pet data with the existing inventory chart.

**Architecture:** A dedicated `AdminModule` (with `RouterModule.forChild`) owns all admin routes and components. `AdminDataService` (provided in root) holds a `BehaviorSubject<Pet[]>` shared by both the admin inventory table and the existing `InventoryComponent`. Auth is handled by a separate `AdminAuthService` with credentials in `environment.ts`.

**Tech Stack:** Angular 17, Angular Material (MatTable, MatDialog, MatSidenav, MatChips), RxJS BehaviorSubject, ReactiveFormsModule, Jest + TestBed

**Spec:** `docs/superpowers/specs/2026-03-27-admin-portal-design.md`

---

## Task 0: Create feature branch

- [ ] **Step 1: Create and checkout feat/admin-portal from feat/google-oauth**

```bash
git checkout feat/google-oauth
git checkout -b feat/admin-portal
```

---

## Task 1: Environment config + seed data service

**Files:**
- Modify: `src/environments/environment.ts`
- Modify: `src/environments/environment.prod.ts`
- Create: `src/app/admin/admin-data.service.ts`
- Create: `src/app/admin/admin-data.service.spec.ts`

- [ ] **Step 1: Update environment files**

`src/environments/environment.ts`:
```typescript
export const environment = {
  production: false,
  googleClientId: 'YOUR_CLIENT_ID',
  adminUsername: 'admin',
  adminPassword: 'admin123',
};
```

`src/environments/environment.prod.ts`:
```typescript
export const environment = {
  production: true,
  googleClientId: 'YOUR_CLIENT_ID',
  adminUsername: 'admin',
  adminPassword: 'admin123',
};
```

- [ ] **Step 2: Write the failing spec for AdminDataService**

Create `src/app/admin/admin-data.service.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { AdminDataService, Pet } from './admin-data.service';

describe('AdminDataService', () => {
  let service: AdminDataService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AdminDataService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should seed 4 pets', (done) => {
    service.pets$.subscribe(pets => {
      expect(pets.length).toBe(4);
      expect(pets[0].name).toBe('Dogs');
      done();
    });
  });

  it('addPet should append a new pet with a generated id', (done) => {
    service.addPet({ name: 'Rabbits', value: 500 });
    service.pets$.subscribe(pets => {
      const rabbit = pets.find(p => p.name === 'Rabbits');
      expect(rabbit).toBeTruthy();
      expect(rabbit!.id).toBeTruthy();
      expect(rabbit!.value).toBe(500);
      done();
    });
  });

  it('addPet should emit a new array reference', () => {
    const before = (service as any)._pets$.value;
    service.addPet({ name: 'Hamsters', value: 50 });
    const after = (service as any)._pets$.value;
    expect(after).not.toBe(before);
  });

  it('updatePet should modify the correct entry without mutating', () => {
    const id = (service as any)._pets$.value[0].id;
    const before = (service as any)._pets$.value;
    service.updatePet(id, { value: 99999 });
    const after = (service as any)._pets$.value;
    expect(after).not.toBe(before);
    expect(after.find((p: Pet) => p.id === id)!.value).toBe(99999);
  });

  it('deletePet should remove the correct entry', () => {
    const id = (service as any)._pets$.value[0].id;
    service.deletePet(id);
    const pets = (service as any)._pets$.value;
    expect(pets.find((p: Pet) => p.id === id)).toBeUndefined();
    expect(pets.length).toBe(3);
  });

  it('should expose 10 mock users', () => {
    expect(service.users.length).toBe(10);
    expect(service.users[0].email).toBeTruthy();
  });

  it('should expose 10 mock orders', () => {
    expect(service.orders.length).toBe(10);
    const statuses = service.orders.map(o => o.status);
    expect(statuses).toContain('pending');
    expect(statuses).toContain('fulfilled');
    expect(statuses).toContain('cancelled');
  });
});
```

- [ ] **Step 3: Run the spec to confirm it fails**

```bash
npm test -- 2>&1 | grep -A5 "AdminDataService"
```
Expected: test suite fails (AdminDataService not found).

- [ ] **Step 4: Create the service**

Create `src/app/admin/admin-data.service.ts`:
```typescript
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Pet {
  id: string;
  name: string;
  value: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  joinedDate: string;
}

export interface Order {
  orderId: string;
  petName: string;
  quantity: number;
  date: string;
  status: 'pending' | 'fulfilled' | 'cancelled';
}

const seedPets: Pet[] = [
  { id: '1', name: 'Dogs', value: 10000 },
  { id: '2', name: 'Cats', value: 20000 },
  { id: '3', name: 'Mice', value: 1000 },
  { id: '4', name: 'Fish', value: 1500 },
];

const seedUsers: AdminUser[] = [
  { id: 'u1',  name: 'Alice Johnson',   email: 'alice@example.com',   joinedDate: '2023-01-15' },
  { id: 'u2',  name: 'Bob Smith',       email: 'bob@example.com',     joinedDate: '2023-02-20' },
  { id: 'u3',  name: 'Carol White',     email: 'carol@example.com',   joinedDate: '2023-03-10' },
  { id: 'u4',  name: 'David Brown',     email: 'david@example.com',   joinedDate: '2023-04-05' },
  { id: 'u5',  name: 'Eva Martinez',    email: 'eva@example.com',     joinedDate: '2023-05-18' },
  { id: 'u6',  name: 'Frank Lee',       email: 'frank@example.com',   joinedDate: '2023-06-22' },
  { id: 'u7',  name: 'Grace Kim',       email: 'grace@example.com',   joinedDate: '2023-07-30' },
  { id: 'u8',  name: 'Henry Clark',     email: 'henry@example.com',   joinedDate: '2023-08-14' },
  { id: 'u9',  name: 'Isla Thompson',   email: 'isla@example.com',    joinedDate: '2023-09-03' },
  { id: 'u10', name: 'Jack Wilson',     email: 'jack@example.com',    joinedDate: '2023-10-27' },
];

const seedOrders: Order[] = [
  { orderId: 'ORD-001', petName: 'Dogs',  quantity: 2, date: '2024-01-10', status: 'fulfilled'  },
  { orderId: 'ORD-002', petName: 'Cats',  quantity: 1, date: '2024-01-15', status: 'pending'    },
  { orderId: 'ORD-003', petName: 'Fish',  quantity: 5, date: '2024-01-18', status: 'fulfilled'  },
  { orderId: 'ORD-004', petName: 'Mice',  quantity: 3, date: '2024-01-22', status: 'cancelled'  },
  { orderId: 'ORD-005', petName: 'Dogs',  quantity: 1, date: '2024-02-03', status: 'fulfilled'  },
  { orderId: 'ORD-006', petName: 'Cats',  quantity: 4, date: '2024-02-10', status: 'pending'    },
  { orderId: 'ORD-007', petName: 'Fish',  quantity: 2, date: '2024-02-14', status: 'fulfilled'  },
  { orderId: 'ORD-008', petName: 'Dogs',  quantity: 6, date: '2024-02-20', status: 'cancelled'  },
  { orderId: 'ORD-009', petName: 'Mice',  quantity: 1, date: '2024-03-01', status: 'pending'    },
  { orderId: 'ORD-010', petName: 'Cats',  quantity: 3, date: '2024-03-05', status: 'fulfilled'  },
];

@Injectable({ providedIn: 'root' })
export class AdminDataService {
  private _pets$ = new BehaviorSubject<Pet[]>(seedPets);
  readonly pets$: Observable<Pet[]> = this._pets$.asObservable();

  readonly users: AdminUser[] = seedUsers;
  readonly orders: Order[] = seedOrders;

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
```

- [ ] **Step 5: Run tests and confirm they pass**

```bash
npm test 2>&1 | tail -10
```
Expected: All tests pass including AdminDataService.

- [ ] **Step 6: Commit**

```bash
git add src/environments/environment.ts src/environments/environment.prod.ts \
  src/app/admin/admin-data.service.ts src/app/admin/admin-data.service.spec.ts
git commit -m "feat: add AdminDataService with Pet/User/Order types and seed data"
```

---

## Task 2: AdminAuthService

**Files:**
- Create: `src/app/admin/admin-auth.service.ts`
- Create: `src/app/admin/admin-auth.service.spec.ts`

- [ ] **Step 1: Write the failing spec**

Create `src/app/admin/admin-auth.service.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AdminAuthService } from './admin-auth.service';

describe('AdminAuthService', () => {
  let service: AdminAuthService;
  let routerSpy: jest.SpyInstance;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { navigate: jest.fn() } },
      ],
    });
    service = TestBed.inject(AdminAuthService);
    const router = TestBed.inject(Router);
    routerSpy = jest.spyOn(router, 'navigate');
  });

  afterEach(() => localStorage.clear());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('login with correct credentials emits true, sets localStorage, returns true', () => {
    const result = service.login('admin', 'admin123');
    expect(result).toBe(true);
    expect(service.isAdminLoggedIn$.value).toBe(true);
    expect(localStorage.getItem('admin_session')).toBe('true');
  });

  it('login with wrong credentials returns false and does not change state', () => {
    const result = service.login('admin', 'wrongpassword');
    expect(result).toBe(false);
    expect(service.isAdminLoggedIn$.value).toBe(false);
    expect(localStorage.getItem('admin_session')).toBeNull();
  });

  it('restoreSession with "true" in localStorage emits true', () => {
    localStorage.setItem('admin_session', 'true');
    service.restoreSession();
    expect(service.isAdminLoggedIn$.value).toBe(true);
  });

  it('restoreSession with missing key stays false', () => {
    service.restoreSession();
    expect(service.isAdminLoggedIn$.value).toBe(false);
  });

  it('restoreSession with corrupted value clears key and stays false', () => {
    localStorage.setItem('admin_session', 'yes-please');
    service.restoreSession();
    expect(service.isAdminLoggedIn$.value).toBe(false);
    expect(localStorage.getItem('admin_session')).toBeNull();
  });

  it('logout clears localStorage, emits false, navigates to /admin/login', () => {
    service.login('admin', 'admin123');
    service.logout();
    expect(localStorage.getItem('admin_session')).toBeNull();
    expect(service.isAdminLoggedIn$.value).toBe(false);
    expect(routerSpy).toHaveBeenCalledWith(['/admin/login']);
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npm test 2>&1 | grep -A3 "AdminAuthService"
```
Expected: Cannot find module `./admin-auth.service`.

- [ ] **Step 3: Implement AdminAuthService**

Create `src/app/admin/admin-auth.service.ts`:
```typescript
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  isAdminLoggedIn$ = new BehaviorSubject<boolean>(false);

  constructor(private router: Router) {
    this.restoreSession();
  }

  restoreSession(): void {
    const val = localStorage.getItem('admin_session');
    if (val === 'true') {
      this.isAdminLoggedIn$.next(true);
    } else if (val !== null) {
      localStorage.removeItem('admin_session');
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

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test 2>&1 | tail -10
```
Expected: All tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/admin-auth.service.ts src/app/admin/admin-auth.service.spec.ts
git commit -m "feat: add AdminAuthService with login, logout, and session restore"
```

---

## Task 3: adminGuard

**Files:**
- Create: `src/app/admin/admin.guard.ts`
- Create: `src/app/admin/admin.guard.spec.ts`

- [ ] **Step 1: Write the failing spec**

Create `src/app/admin/admin.guard.spec.ts`:
```typescript
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { adminGuard } from './admin.guard';
import { AdminAuthService } from './admin-auth.service';

function runGuard(url: string, loggedIn: boolean): boolean | UrlTree {
  const mockAuth = {
    isAdminLoggedIn$: new BehaviorSubject<boolean>(loggedIn),
  };
  const mockRouter = {
    createUrlTree: (commands: any[], extras: any) => ({ commands, extras }) as unknown as UrlTree,
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: AdminAuthService, useValue: mockAuth },
      { provide: Router, useValue: mockRouter },
    ],
  });

  const route = {} as ActivatedRouteSnapshot;
  const state = { url } as RouterStateSnapshot;
  return TestBed.runInInjectionContext(() => adminGuard(route, state));
}

describe('adminGuard', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('returns true when admin is logged in', () => {
    expect(runGuard('/admin/inventory', true)).toBe(true);
  });

  it('returns UrlTree to /admin/login with returnUrl when not logged in', () => {
    const result = runGuard('/admin/inventory', false) as any;
    expect(result.commands).toEqual(['/admin/login']);
    expect(result.extras.queryParams.returnUrl).toBe('/admin/inventory');
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npm test 2>&1 | grep -A3 "adminGuard"
```

- [ ] **Step 3: Implement adminGuard**

Create `src/app/admin/admin.guard.ts`:
```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AdminAuthService } from './admin-auth.service';

export const adminGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AdminAuthService);
  const router = inject(Router);

  if (authService.isAdminLoggedIn$.value) {
    return true;
  }
  return router.createUrlTree(['/admin/login'], { queryParams: { returnUrl: state.url } });
};
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test 2>&1 | tail -10
```

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/admin.guard.ts src/app/admin/admin.guard.spec.ts
git commit -m "feat: add adminGuard functional CanActivateFn"
```

---

## Task 4: PetDialogComponent

**Files:**
- Create: `src/app/admin/inventory/pet-dialog/pet-dialog.component.ts`
- Create: `src/app/admin/inventory/pet-dialog/pet-dialog.component.html`
- Create: `src/app/admin/inventory/pet-dialog/pet-dialog.component.scss`
- Create: `src/app/admin/inventory/pet-dialog/pet-dialog.component.spec.ts`

- [ ] **Step 1: Write the failing spec**

Create `src/app/admin/inventory/pet-dialog/pet-dialog.component.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { PetDialogComponent } from './pet-dialog.component';
import { Pet } from '../../admin-data.service';

function createFixture(data: Pet | null): ComponentFixture<PetDialogComponent> {
  const dialogRef = { close: jest.fn() };
  TestBed.configureTestingModule({
    declarations: [PetDialogComponent],
    imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, BrowserAnimationsModule],
    providers: [
      { provide: MatDialogRef, useValue: dialogRef },
      { provide: MAT_DIALOG_DATA, useValue: data },
    ],
  });
  const fixture = TestBed.createComponent(PetDialogComponent);
  fixture.detectChanges();
  return fixture;
}

describe('PetDialogComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('renders empty form when data is null', () => {
    const fixture = createFixture(null);
    expect(fixture.componentInstance.form.value.name).toBe('');
    expect(fixture.componentInstance.form.value.value).toBe(null);
  });

  it('pre-fills form when a Pet is provided', () => {
    const fixture = createFixture({ id: '1', name: 'Dogs', value: 999 });
    expect(fixture.componentInstance.form.value.name).toBe('Dogs');
    expect(fixture.componentInstance.form.value.value).toBe(999);
  });

  it('save button is disabled when form is invalid', () => {
    const fixture = createFixture(null);
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('[data-testid="save-btn"]');
    expect(btn.disabled).toBe(true);
  });

  it('closes with { name, value } on valid save', () => {
    const fixture = createFixture(null);
    const dialogRef = TestBed.inject(MatDialogRef);
    fixture.componentInstance.form.setValue({ name: 'Rabbits', value: 50 });
    fixture.componentInstance.save();
    expect(dialogRef.close).toHaveBeenCalledWith({ name: 'Rabbits', value: 50 });
  });

  it('closes with no args on cancel', () => {
    const fixture = createFixture(null);
    const dialogRef = TestBed.inject(MatDialogRef);
    fixture.componentInstance.cancel();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npm test 2>&1 | grep -A3 "PetDialogComponent"
```

- [ ] **Step 3: Implement PetDialogComponent**

Create `src/app/admin/inventory/pet-dialog/pet-dialog.component.ts`:
```typescript
import { Component, Inject } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Pet } from '../../admin-data.service';

@Component({
  selector: 'app-pet-dialog',
  templateUrl: './pet-dialog.component.html',
  styleUrls: ['./pet-dialog.component.scss'],
})
export class PetDialogComponent {
  form = this.fb.group({
    name:  [this.data?.name ?? '',   Validators.required],
    value: [this.data?.value ?? null, [Validators.required, Validators.min(0)]],
  });

  constructor(
    private fb: FormBuilder,
    private dialogRef: MatDialogRef<PetDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: Pet | null,
  ) {}

  save(): void {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    }
  }

  cancel(): void {
    this.dialogRef.close();
  }
}
```

Create `src/app/admin/inventory/pet-dialog/pet-dialog.component.html`:
```html
<h2 mat-dialog-title>{{ data ? 'Edit Pet' : 'Add Pet' }}</h2>
<mat-dialog-content>
  <form [formGroup]="form">
    <mat-form-field appearance="outline">
      <mat-label>Name</mat-label>
      <input matInput formControlName="name" placeholder="e.g. Dogs" />
    </mat-form-field>
    <mat-form-field appearance="outline">
      <mat-label>Stock</mat-label>
      <input matInput type="number" formControlName="value" placeholder="0" />
    </mat-form-field>
  </form>
</mat-dialog-content>
<mat-dialog-actions align="end">
  <button mat-button (click)="cancel()">Cancel</button>
  <button mat-flat-button color="primary" data-testid="save-btn"
          [disabled]="form.invalid" (click)="save()">Save</button>
</mat-dialog-actions>
```

Create `src/app/admin/inventory/pet-dialog/pet-dialog.component.scss`:
```scss
mat-form-field {
  display: block;
  margin-bottom: 12px;
  min-width: 280px;
}
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test 2>&1 | tail -10
```

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/inventory/pet-dialog/
git commit -m "feat: add PetDialogComponent for add/edit pet"
```

---

## Task 5: AdminLoginComponent

**Files:**
- Create: `src/app/admin/login/admin-login.component.ts`
- Create: `src/app/admin/login/admin-login.component.html`
- Create: `src/app/admin/login/admin-login.component.scss`
- Create: `src/app/admin/login/admin-login.component.spec.ts`

- [ ] **Step 1: Write the failing spec**

Create `src/app/admin/login/admin-login.component.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AdminLoginComponent } from './admin-login.component';
import { AdminAuthService } from '../admin-auth.service';

function setup(loggedIn = false, returnUrl?: string) {
  const isAdminLoggedIn$ = new BehaviorSubject<boolean>(loggedIn);
  const mockAuth = { isAdminLoggedIn$, login: jest.fn().mockReturnValue(false) };
  const routerSpy = { navigate: jest.fn() };
  const queryParams = returnUrl ? { returnUrl } : {};

  TestBed.configureTestingModule({
    declarations: [AdminLoginComponent],
    imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatCardModule, BrowserAnimationsModule],
    providers: [
      { provide: AdminAuthService, useValue: mockAuth },
      { provide: Router, useValue: routerSpy },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParams } } },
    ],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
  });

  const fixture: ComponentFixture<AdminLoginComponent> = TestBed.createComponent(AdminLoginComponent);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, mockAuth, routerSpy };
}

describe('AdminLoginComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('should create', () => {
    const { component } = setup();
    expect(component).toBeTruthy();
  });

  it('shows required errors when submitted with empty fields', () => {
    const { fixture, component } = setup();
    component.submit();
    fixture.detectChanges();
    expect(component.form.invalid).toBe(true);
  });

  it('shows invalid-credentials error on failed login', () => {
    const { fixture, component } = setup();
    component.form.setValue({ username: 'admin', password: 'wrong' });
    component.submit();
    fixture.detectChanges();
    expect(component.loginError).toBe(true);
  });

  it('navigates to /admin/inventory on successful login (no returnUrl)', () => {
    const { component, mockAuth, routerSpy } = setup();
    mockAuth.login.mockReturnValue(true);
    component.form.setValue({ username: 'admin', password: 'admin123' });
    component.submit();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin/inventory']);
  });

  it('navigates to returnUrl on successful login', () => {
    const { component, mockAuth, routerSpy } = setup(false, '/admin/orders');
    mockAuth.login.mockReturnValue(true);
    component.form.setValue({ username: 'admin', password: 'admin123' });
    component.submit();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin/orders']);
  });

  it('auto-redirects to /admin/inventory if already logged in on init', () => {
    const { routerSpy } = setup(true);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin/inventory']);
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npm test 2>&1 | grep -A3 "AdminLoginComponent"
```

- [ ] **Step 3: Implement AdminLoginComponent**

Create `src/app/admin/login/admin-login.component.ts`:
```typescript
import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { AdminAuthService } from '../admin-auth.service';

@Component({
  selector: 'app-admin-login',
  templateUrl: './admin-login.component.html',
  styleUrls: ['./admin-login.component.scss'],
})
export class AdminLoginComponent implements OnInit, OnDestroy {
  form = this.fb.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  loginError = false;
  private returnUrl = '/admin/inventory';
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private authService: AdminAuthService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    const raw = this.route.snapshot.queryParams['returnUrl'] ?? '/admin/inventory';
    this.returnUrl = raw.startsWith('/') && !raw.includes('://') ? raw : '/admin/inventory';

    this.authService.isAdminLoggedIn$.pipe(takeUntil(this.destroy$)).subscribe(loggedIn => {
      if (loggedIn) this.router.navigate([this.returnUrl]);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { username, password } = this.form.value;
    const ok = this.authService.login(username!, password!);
    if (!ok) {
      this.loginError = true;
    }
  }
}
```

Create `src/app/admin/login/admin-login.component.html`:
```html
<div class="login-container">
  <mat-card appearance="outlined">
    <mat-card-header>
      <mat-card-title>Admin Sign In</mat-card-title>
      <mat-card-subtitle>Pet Store Management Portal</mat-card-subtitle>
    </mat-card-header>
    <mat-card-content>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <mat-form-field appearance="outline">
          <mat-label>Username</mat-label>
          <input matInput formControlName="username" autocomplete="username" />
          <mat-error *ngIf="form.controls.username.hasError('required')">Username is required</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Password</mat-label>
          <input matInput type="password" formControlName="password" autocomplete="current-password" />
          <mat-error *ngIf="form.controls.password.hasError('required')">Password is required</mat-error>
        </mat-form-field>
        <p class="error-msg" *ngIf="loginError">Invalid username or password.</p>
        <button mat-flat-button color="primary" type="submit">Sign In</button>
      </form>
    </mat-card-content>
  </mat-card>
</div>
```

Create `src/app/admin/login/admin-login.component.scss`:
```scss
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 60vh;
}
mat-card { width: 340px; }
mat-form-field { display: block; margin: 12px 0; }
.error-msg { color: #c00; margin: 8px 0; font-size: 14px; }
button { width: 100%; }
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test 2>&1 | tail -10
```

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/login/
git commit -m "feat: add AdminLoginComponent with reactive form and credential validation"
```

---

## Task 6: AdminLayoutComponent

**Files:**
- Create: `src/app/admin/layout/admin-layout.component.ts`
- Create: `src/app/admin/layout/admin-layout.component.html`
- Create: `src/app/admin/layout/admin-layout.component.scss`
- Create: `src/app/admin/layout/admin-layout.component.spec.ts`

- [ ] **Step 1: Write the failing spec**

Create `src/app/admin/layout/admin-layout.component.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AdminLayoutComponent } from './admin-layout.component';
import { AdminAuthService } from '../admin-auth.service';

describe('AdminLayoutComponent', () => {
  let fixture: ComponentFixture<AdminLayoutComponent>;
  const mockAuth = { logout: jest.fn() };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AdminLayoutComponent],
      imports: [
        RouterTestingModule,
        MatSidenavModule, MatToolbarModule, MatListModule,
        MatIconModule, MatButtonModule, BrowserAnimationsModule,
      ],
      providers: [{ provide: AdminAuthService, useValue: mockAuth }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders nav links for Inventory, Users, and Orders', () => {
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Inventory');
    expect(text).toContain('Users');
    expect(text).toContain('Orders');
  });

  it('calls logout when Sign Out is clicked', () => {
    const btn: HTMLElement = fixture.nativeElement.querySelector('[data-testid="sign-out-btn"]');
    btn.click();
    expect(mockAuth.logout).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npm test 2>&1 | grep -A3 "AdminLayoutComponent"
```

- [ ] **Step 3: Implement AdminLayoutComponent**

Create `src/app/admin/layout/admin-layout.component.ts`:
```typescript
import { Component } from '@angular/core';
import { AdminAuthService } from '../admin-auth.service';

@Component({
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss'],
})
export class AdminLayoutComponent {
  constructor(public authService: AdminAuthService) {}
}
```

Create `src/app/admin/layout/admin-layout.component.html`:
```html
<mat-sidenav-container class="admin-container">
  <mat-sidenav mode="side" opened>
    <mat-toolbar color="primary">
      <span>Pet Store Admin</span>
    </mat-toolbar>
    <mat-nav-list>
      <a mat-list-item routerLink="/admin/inventory" routerLinkActive="active-link">
        <mat-icon matListItemIcon>pets</mat-icon>
        Inventory
      </a>
      <a mat-list-item routerLink="/admin/users" routerLinkActive="active-link">
        <mat-icon matListItemIcon>people</mat-icon>
        Users
      </a>
      <a mat-list-item routerLink="/admin/orders" routerLinkActive="active-link">
        <mat-icon matListItemIcon>receipt</mat-icon>
        Orders
      </a>
    </mat-nav-list>
    <div class="sign-out">
      <button mat-stroked-button data-testid="sign-out-btn" (click)="authService.logout()">
        Sign Out
      </button>
    </div>
  </mat-sidenav>
  <mat-sidenav-content>
    <div class="content">
      <router-outlet></router-outlet>
    </div>
  </mat-sidenav-content>
</mat-sidenav-container>
```

Create `src/app/admin/layout/admin-layout.component.scss`:
```scss
.admin-container { height: 100vh; }
mat-sidenav { width: 200px; display: flex; flex-direction: column; }
.sign-out { padding: 16px; margin-top: auto; }
.sign-out button { width: 100%; }
.content { padding: 24px; }
.active-link { background: rgba(0,0,0,0.08); }
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test 2>&1 | tail -10
```

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/layout/
git commit -m "feat: add AdminLayoutComponent with sidenav and sign-out"
```

---

## Task 7: AdminInventoryComponent

**Files:**
- Create: `src/app/admin/inventory/admin-inventory.component.ts`
- Create: `src/app/admin/inventory/admin-inventory.component.html`
- Create: `src/app/admin/inventory/admin-inventory.component.scss`
- Create: `src/app/admin/inventory/admin-inventory.component.spec.ts`

- [ ] **Step 1: Write the failing spec**

Create `src/app/admin/inventory/admin-inventory.component.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatTableModule } from '@angular/material/table';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { BehaviorSubject, of } from 'rxjs';
import { AdminInventoryComponent } from './admin-inventory.component';
import { AdminDataService, Pet } from '../admin-data.service';

const mockPets: Pet[] = [
  { id: '1', name: 'Dogs', value: 10 },
  { id: '2', name: 'Cats', value: 20 },
];

function setup() {
  const pets$ = new BehaviorSubject<Pet[]>(mockPets);
  const mockDataService = {
    pets$: pets$.asObservable(),
    addPet: jest.fn(),
    updatePet: jest.fn(),
    deletePet: jest.fn(),
  };
  const mockDialog = { open: jest.fn().mockReturnValue({ afterClosed: () => of(undefined) }) };

  TestBed.configureTestingModule({
    declarations: [AdminInventoryComponent],
    imports: [MatTableModule, MatDialogModule, MatIconModule, MatButtonModule, CommonModule],
    providers: [
      { provide: AdminDataService, useValue: mockDataService },
      { provide: MatDialog, useValue: mockDialog },
    ],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
  });

  const fixture: ComponentFixture<AdminInventoryComponent> = TestBed.createComponent(AdminInventoryComponent);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, mockDataService, mockDialog, pets$ };
}

describe('AdminInventoryComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('should create', () => {
    expect(setup().component).toBeTruthy();
  });

  it('renders a row for each pet', () => {
    const { fixture } = setup();
    const rows = fixture.nativeElement.querySelectorAll('mat-row, tr[mat-row]');
    expect(rows.length).toBe(2);
  });

  it('openAddDialog opens MatDialog with data: null', () => {
    const { component, mockDialog } = setup();
    component.openAddDialog();
    expect(mockDialog.open).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ data: null }));
  });

  it('openEditDialog opens MatDialog with pet data', () => {
    const { component, mockDialog } = setup();
    component.openEditDialog(mockPets[0]);
    expect(mockDialog.open).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ data: mockPets[0] }));
  });

  it('calls addPet when add dialog closes with a result', () => {
    const { component, mockDataService, mockDialog } = setup();
    mockDialog.open.mockReturnValue({ afterClosed: () => of({ name: 'Rabbits', value: 5 }) });
    component.openAddDialog();
    expect(mockDataService.addPet).toHaveBeenCalledWith({ name: 'Rabbits', value: 5 });
  });

  it('calls updatePet when edit dialog closes with a result', () => {
    const { component, mockDataService, mockDialog } = setup();
    mockDialog.open.mockReturnValue({ afterClosed: () => of({ name: 'Big Dogs', value: 99 }) });
    component.openEditDialog(mockPets[0]);
    expect(mockDataService.updatePet).toHaveBeenCalledWith('1', { name: 'Big Dogs', value: 99 });
  });

  it('calls deletePet with correct id', () => {
    const { component, mockDataService } = setup();
    component.deletePet('1');
    expect(mockDataService.deletePet).toHaveBeenCalledWith('1');
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npm test 2>&1 | grep -A3 "AdminInventoryComponent"
```

- [ ] **Step 3: Implement AdminInventoryComponent**

Create `src/app/admin/inventory/admin-inventory.component.ts`:
```typescript
import { Component } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AdminDataService, Pet } from '../admin-data.service';
import { PetDialogComponent } from './pet-dialog/pet-dialog.component';

@Component({
  selector: 'app-admin-inventory',
  templateUrl: './admin-inventory.component.html',
  styleUrls: ['./admin-inventory.component.scss'],
})
export class AdminInventoryComponent {
  displayedColumns = ['name', 'value', 'actions'];
  pets$ = this.dataService.pets$;

  constructor(private dataService: AdminDataService, private dialog: MatDialog) {}

  openAddDialog(): void {
    this.dialog.open(PetDialogComponent, { data: null, width: '360px' })
      .afterClosed()
      .subscribe(result => { if (result) this.dataService.addPet(result); });
  }

  openEditDialog(pet: Pet): void {
    this.dialog.open(PetDialogComponent, { data: pet, width: '360px' })
      .afterClosed()
      .subscribe(result => { if (result) this.dataService.updatePet(pet.id, result); });
  }

  deletePet(id: string): void {
    this.dataService.deletePet(id);
  }
}
```

Create `src/app/admin/inventory/admin-inventory.component.html`:
```html
<div class="header-row">
  <h2>Inventory</h2>
  <button mat-flat-button color="primary" (click)="openAddDialog()">+ Add Pet</button>
</div>

<mat-table [dataSource]="pets$ | async">
  <ng-container matColumnDef="name">
    <mat-header-cell *matHeaderCellDef>Name</mat-header-cell>
    <mat-cell *matCellDef="let pet">{{ pet.name }}</mat-cell>
  </ng-container>
  <ng-container matColumnDef="value">
    <mat-header-cell *matHeaderCellDef>Stock</mat-header-cell>
    <mat-cell *matCellDef="let pet">{{ pet.value }}</mat-cell>
  </ng-container>
  <ng-container matColumnDef="actions">
    <mat-header-cell *matHeaderCellDef></mat-header-cell>
    <mat-cell *matCellDef="let pet">
      <button mat-icon-button (click)="openEditDialog(pet)"><mat-icon>edit</mat-icon></button>
      <button mat-icon-button color="warn" (click)="deletePet(pet.id)"><mat-icon>delete</mat-icon></button>
    </mat-cell>
  </ng-container>
  <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
  <mat-row *matRowDef="let row; columns: displayedColumns;"></mat-row>
</mat-table>
```

Create `src/app/admin/inventory/admin-inventory.component.scss`:
```scss
.header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
mat-table { width: 100%; }
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test 2>&1 | tail -10
```

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/inventory/admin-inventory.component.ts \
  src/app/admin/inventory/admin-inventory.component.html \
  src/app/admin/inventory/admin-inventory.component.scss \
  src/app/admin/inventory/admin-inventory.component.spec.ts
git commit -m "feat: add AdminInventoryComponent with CRUD via MatDialog"
```

---

## Task 8: AdminUsersComponent

**Files:**
- Create: `src/app/admin/users/admin-users.component.ts`
- Create: `src/app/admin/users/admin-users.component.html`
- Create: `src/app/admin/users/admin-users.component.scss`
- Create: `src/app/admin/users/admin-users.component.spec.ts`

- [ ] **Step 1: Write the failing spec**

Create `src/app/admin/users/admin-users.component.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatTableModule } from '@angular/material/table';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AdminUsersComponent } from './admin-users.component';
import { AdminDataService, AdminUser } from '../admin-data.service';

const mockUsers: AdminUser[] = Array.from({ length: 10 }, (_, i) => ({
  id: `u${i}`, name: `User ${i}`, email: `user${i}@test.com`, joinedDate: '2024-01-01',
}));

describe('AdminUsersComponent', () => {
  let fixture: ComponentFixture<AdminUsersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AdminUsersComponent],
      imports: [MatTableModule],
      providers: [{ provide: AdminDataService, useValue: { users: mockUsers } }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminUsersComponent);
    fixture.detectChanges();
  });

  it('should create', () => { expect(fixture.componentInstance).toBeTruthy(); });

  it('renders all 10 users', () => {
    const rows = fixture.nativeElement.querySelectorAll('mat-row, tr[mat-row]');
    expect(rows.length).toBe(10);
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npm test 2>&1 | grep -A3 "AdminUsersComponent"
```

- [ ] **Step 3: Implement AdminUsersComponent**

Create `src/app/admin/users/admin-users.component.ts`:
```typescript
import { Component } from '@angular/core';
import { AdminDataService } from '../admin-data.service';

@Component({
  selector: 'app-admin-users',
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.scss'],
})
export class AdminUsersComponent {
  displayedColumns = ['name', 'email', 'joinedDate'];
  dataSource = this.dataService.users;
  constructor(private dataService: AdminDataService) {}
}
```

Create `src/app/admin/users/admin-users.component.html`:
```html
<h2>Users</h2>
<mat-table [dataSource]="dataSource">
  <ng-container matColumnDef="name">
    <mat-header-cell *matHeaderCellDef>Name</mat-header-cell>
    <mat-cell *matCellDef="let u">{{ u.name }}</mat-cell>
  </ng-container>
  <ng-container matColumnDef="email">
    <mat-header-cell *matHeaderCellDef>Email</mat-header-cell>
    <mat-cell *matCellDef="let u">{{ u.email }}</mat-cell>
  </ng-container>
  <ng-container matColumnDef="joinedDate">
    <mat-header-cell *matHeaderCellDef>Joined</mat-header-cell>
    <mat-cell *matCellDef="let u">{{ u.joinedDate }}</mat-cell>
  </ng-container>
  <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
  <mat-row *matRowDef="let row; columns: displayedColumns;"></mat-row>
</mat-table>
```

Create `src/app/admin/users/admin-users.component.scss`:
```scss
mat-table { width: 100%; }
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test 2>&1 | tail -10
```

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/users/
git commit -m "feat: add AdminUsersComponent read-only table"
```

---

## Task 9: AdminOrdersComponent

**Files:**
- Create: `src/app/admin/orders/admin-orders.component.ts`
- Create: `src/app/admin/orders/admin-orders.component.html`
- Create: `src/app/admin/orders/admin-orders.component.scss`
- Create: `src/app/admin/orders/admin-orders.component.spec.ts`

- [ ] **Step 1: Write the failing spec**

Create `src/app/admin/orders/admin-orders.component.spec.ts`:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AdminOrdersComponent } from './admin-orders.component';
import { AdminDataService, Order } from '../admin-data.service';

const mockOrders: Order[] = [
  { orderId: 'O1', petName: 'Dogs', quantity: 1, date: '2024-01-01', status: 'fulfilled' },
  { orderId: 'O2', petName: 'Cats', quantity: 2, date: '2024-01-02', status: 'pending' },
  { orderId: 'O3', petName: 'Fish', quantity: 3, date: '2024-01-03', status: 'cancelled' },
];

describe('AdminOrdersComponent', () => {
  let fixture: ComponentFixture<AdminOrdersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AdminOrdersComponent],
      imports: [MatTableModule, MatChipsModule, CommonModule],
      providers: [{ provide: AdminDataService, useValue: { orders: mockOrders } }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminOrdersComponent);
    fixture.detectChanges();
  });

  it('should create', () => { expect(fixture.componentInstance).toBeTruthy(); });

  it('renders all 3 mock orders', () => {
    const rows = fixture.nativeElement.querySelectorAll('mat-row, tr[mat-row]');
    expect(rows.length).toBe(3);
  });

  it('status chips have correct CSS class', () => {
    const chips: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('mat-chip');
    expect(chips[0].classList.contains('status-fulfilled')).toBe(true);
    expect(chips[1].classList.contains('status-pending')).toBe(true);
    expect(chips[2].classList.contains('status-cancelled')).toBe(true);
  });
});
```

- [ ] **Step 2: Run to confirm it fails**

```bash
npm test 2>&1 | grep -A3 "AdminOrdersComponent"
```

- [ ] **Step 3: Implement AdminOrdersComponent**

Create `src/app/admin/orders/admin-orders.component.ts`:
```typescript
import { Component } from '@angular/core';
import { AdminDataService } from '../admin-data.service';

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.component.html',
  styleUrls: ['./admin-orders.component.scss'],
})
export class AdminOrdersComponent {
  displayedColumns = ['orderId', 'petName', 'quantity', 'date', 'status'];
  dataSource = this.dataService.orders;
  constructor(private dataService: AdminDataService) {}
}
```

Create `src/app/admin/orders/admin-orders.component.html`:
```html
<h2>Orders</h2>
<mat-table [dataSource]="dataSource">
  <ng-container matColumnDef="orderId">
    <mat-header-cell *matHeaderCellDef>Order ID</mat-header-cell>
    <mat-cell *matCellDef="let o">{{ o.orderId }}</mat-cell>
  </ng-container>
  <ng-container matColumnDef="petName">
    <mat-header-cell *matHeaderCellDef>Pet</mat-header-cell>
    <mat-cell *matCellDef="let o">{{ o.petName }}</mat-cell>
  </ng-container>
  <ng-container matColumnDef="quantity">
    <mat-header-cell *matHeaderCellDef>Qty</mat-header-cell>
    <mat-cell *matCellDef="let o">{{ o.quantity }}</mat-cell>
  </ng-container>
  <ng-container matColumnDef="date">
    <mat-header-cell *matHeaderCellDef>Date</mat-header-cell>
    <mat-cell *matCellDef="let o">{{ o.date }}</mat-cell>
  </ng-container>
  <ng-container matColumnDef="status">
    <mat-header-cell *matHeaderCellDef>Status</mat-header-cell>
    <mat-cell *matCellDef="let o">
      <mat-chip [class]="'status-' + o.status">{{ o.status }}</mat-chip>
    </mat-cell>
  </ng-container>
  <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
  <mat-row *matRowDef="let row; columns: displayedColumns;"></mat-row>
</mat-table>
```

Create `src/app/admin/orders/admin-orders.component.scss`:
```scss
mat-table { width: 100%; }
.status-fulfilled { background: #c8e6c9; color: #1b5e20; }
.status-pending   { background: #fff9c4; color: #f57f17; }
.status-cancelled { background: #ffcdd2; color: #b71c1c; }
```

- [ ] **Step 4: Run tests and confirm they pass**

```bash
npm test 2>&1 | tail -10
```

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/orders/
git commit -m "feat: add AdminOrdersComponent with colour-coded status chips"
```

---

## Task 10: Wire up AdminModule + migrate InventoryComponent

**Files:**
- Create: `src/app/admin/admin.module.ts`
- Modify: `src/app/app.module.ts`
- Modify: `src/app/inventory/inventory.component.ts`
- Modify: `src/app/inventory/inventory.component.html`
- Modify: `src/app/inventory/inventory.component.spec.ts`
- Delete: `src/app/data.ts`

- [ ] **Step 1: Create AdminModule**

Create `src/app/admin/admin.module.ts`:
```typescript
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTableModule } from '@angular/material/table';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatListModule } from '@angular/material/list';
import { MatCardModule } from '@angular/material/card';

import { adminGuard } from './admin.guard';
import { AdminLoginComponent } from './login/admin-login.component';
import { AdminLayoutComponent } from './layout/admin-layout.component';
import { AdminInventoryComponent } from './inventory/admin-inventory.component';
import { AdminUsersComponent } from './users/admin-users.component';
import { AdminOrdersComponent } from './orders/admin-orders.component';
import { PetDialogComponent } from './inventory/pet-dialog/pet-dialog.component';

const routes: Routes = [
  { path: 'admin/login', component: AdminLoginComponent },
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
];

@NgModule({
  declarations: [
    AdminLoginComponent,
    AdminLayoutComponent,
    AdminInventoryComponent,
    AdminUsersComponent,
    AdminOrdersComponent,
    PetDialogComponent,
  ],
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    ReactiveFormsModule,
    MatSidenavModule, MatToolbarModule, MatTableModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatChipsModule,
    MatListModule, MatCardModule,
  ],
})
export class AdminModule {}
```

- [ ] **Step 2: Import AdminModule into AppModule (after RoutingModule)**

In `src/app/app.module.ts`, add the import statement at the top and add `AdminModule` to the imports array immediately after `RoutingModule`. The complete updated file:
```typescript
import { BrowserModule } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';

import { AppComponent } from './app.component';
import { InventoryComponent } from './inventory/inventory.component';
import { HeaderComponent } from './header/header.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { NgxChartsModule } from '@swimlane/ngx-charts';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatMenuModule } from '@angular/material/menu';
import { RoutingModule } from './routing/routing.module';
import { AdminModule } from './admin/admin.module';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { DogsComponent } from './dogs/dogs.component';
import { TodoListComponent } from './todolist/todolist.component';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { LoginComponent } from './auth/login/login.component';

@NgModule({
  declarations: [
    AppComponent,
    InventoryComponent,
    HeaderComponent,
    DogsComponent,
    TodoListComponent,
    LoginComponent,
  ],
  imports: [
    BrowserModule,
    CommonModule,
    FormsModule,
    NgxChartsModule,
    BrowserAnimationsModule,
    RoutingModule,
    AdminModule,   // must come AFTER RoutingModule so forChild registers after forRoot
    MatIconModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatMenuModule,
    MatToolbarModule,
    MatInputModule,
    MatCardModule,
    MatListModule,
    MatSnackBarModule,
  ],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

- [ ] **Step 3: Update InventoryComponent to use AdminDataService**

Replace `src/app/inventory/inventory.component.ts`:
```typescript
import { Component } from "@angular/core";
import { map } from "rxjs";
import { Color, LegendPosition, ScaleType } from "@swimlane/ngx-charts";
import { AdminDataService } from "../admin/admin-data.service";

@Component({
  selector: "app-inventory",
  templateUrl: "./inventory.component.html",
  styleUrls: ["./inventory.component.scss"],
})
export class InventoryComponent {
  view: [number, number] = [700, 400];
  gradient = true;
  showLegend = true;
  showLabels = true;
  isDoughnut = false;
  legendPosition = LegendPosition.Below;

  colorScheme: Color = {
    group: ScaleType.Ordinal,
    name: "default",
    selectable: true,
    domain: ["#5AA454", "#A10A28", "#C7B42C", "#AAAAAA"],
  };

  chartData$ = this.adminDataService.pets$.pipe(
    map(pets => pets.map(({ name, value }) => ({ name, value })))
  );

  constructor(private adminDataService: AdminDataService) {}

  onSelect(data: any): void {
    console.log("Item clicked", JSON.parse(JSON.stringify(data)));
  }

  onActivate(data: any): void {
    console.log("Activate", JSON.parse(JSON.stringify(data)));
  }

  onDeactivate(data: any): void {
    console.log("Deactivate", JSON.parse(JSON.stringify(data)));
  }
}
```

- [ ] **Step 4: Update inventory template to use chartData$**

Replace `[results]="single"` with `[results]="chartData$ | async"` in `src/app/inventory/inventory.component.html`:
```html
<h2>Products</h2>

<ngx-charts-pie-chart
  [view]="view"
  [scheme]="colorScheme"
  [results]="chartData$ | async"
  [gradient]="gradient"
  [legend]="showLegend"
  [legendPosition]="legendPosition"
  [labels]="showLabels"
  [doughnut]="isDoughnut"
  (select)="onSelect($event)"
  (activate)="onActivate($event)"
  (deactivate)="onDeactivate($event)"
>
</ngx-charts-pie-chart>
```

- [ ] **Step 5: Update InventoryComponent spec**

Replace `src/app/inventory/inventory.component.spec.ts` — remove `single`/`DataPoint` imports, add `AdminDataService` mock:
```typescript
import { ComponentFixture, TestBed, waitForAsync } from "@angular/core/testing";
import { InventoryComponent } from "./inventory.component";
import { CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import { LegendPosition, ScaleType } from "@swimlane/ngx-charts";
import { BehaviorSubject } from "rxjs";
import { AdminDataService, Pet } from "../admin/admin-data.service";

const mockPets: Pet[] = [
  { id: '1', name: 'Dogs',  value: 10000 },
  { id: '2', name: 'Cats',  value: 20000 },
  { id: '3', name: 'Mice',  value: 1000  },
  { id: '4', name: 'Fish',  value: 1500  },
];

describe("InventoryComponent", () => {
  let component: InventoryComponent;
  let fixture: ComponentFixture<InventoryComponent>;
  let pets$: BehaviorSubject<Pet[]>;

  beforeEach(waitForAsync(() => {
    pets$ = new BehaviorSubject<Pet[]>(mockPets);
    TestBed.configureTestingModule({
      declarations: [InventoryComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: AdminDataService, useValue: { pets$: pets$.asObservable() } },
      ],
      teardown: { destroyAfterEach: false },
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(InventoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should have default chart options", () => {
    expect(component.gradient).toBe(true);
    expect(component.showLegend).toBe(true);
    expect(component.showLabels).toBe(true);
    expect(component.isDoughnut).toBe(false);
    expect(component.legendPosition).toBe(LegendPosition.Below);
  });

  it("should have correct color scheme", () => {
    expect(component.colorScheme.group).toBe(ScaleType.Ordinal);
    expect(component.colorScheme.domain).toEqual([
      "#5AA454", "#A10A28", "#C7B42C", "#AAAAAA",
    ]);
  });

  it("chartData$ emits { name, value }[] without id field", (done) => {
    component.chartData$.subscribe(data => {
      expect(data.length).toBe(4);
      expect((data[0] as any).id).toBeUndefined();
      expect(data[0].name).toBe('Dogs');
      expect(data[0].value).toBe(10000);
      done();
    });
  });

  it("chartData$ updates reactively when pets$ emits new values", (done) => {
    const updated: Pet[] = [{ id: '99', name: 'Rabbits', value: 500 }];
    pets$.next(updated);
    component.chartData$.subscribe(data => {
      expect(data[0].name).toBe('Rabbits');
      done();
    });
  });

  it("should log to console on onSelect", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => {});
    component.onSelect({ name: "Dogs", value: 10000 });
    expect(spy).toHaveBeenCalledWith("Item clicked", expect.any(Object));
    spy.mockRestore();
  });

  it("should log to console on onActivate", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => {});
    component.onActivate({ name: "Cats" });
    expect(spy).toHaveBeenCalledWith("Activate", expect.any(Object));
    spy.mockRestore();
  });

  it("should log to console on onDeactivate", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => {});
    component.onDeactivate({ name: "Fish" });
    expect(spy).toHaveBeenCalledWith("Deactivate", expect.any(Object));
    spy.mockRestore();
  });
});
```

- [ ] **Step 6: Delete data.ts**

```bash
rm src/app/data.ts
```

- [ ] **Step 7: Run all tests and confirm they pass**

```bash
npm test 2>&1 | tail -15
```
Expected: All test suites pass. Zero compile errors.

- [ ] **Step 8: Commit**

```bash
git add src/app/admin/admin.module.ts \
  src/app/app.module.ts \
  src/app/inventory/inventory.component.ts \
  src/app/inventory/inventory.component.html \
  src/app/inventory/inventory.component.spec.ts
git rm src/app/data.ts
git commit -m "feat: wire AdminModule, migrate InventoryComponent to AdminDataService, delete data.ts"
```

---

## Task 11: Smoke test + final verification

- [ ] **Step 1: Run the full test suite**

```bash
npm test 2>&1 | tail -20
```
Expected: All suites pass, zero failures.

- [ ] **Step 2: Build to catch any TypeScript errors**

```bash
npm run build 2>&1 | tail -20
```
Expected: Build succeeds with no errors.

- [ ] **Step 3: Start dev server and manually verify**

```bash
npm start
```
Manual checklist:
- [ ] `http://localhost:4200/inventory` — pie chart renders with 4 pets
- [ ] `http://localhost:4200/admin/login` — login form renders
- [ ] Login with `admin` / `admin123` → redirects to `/admin/inventory`
- [ ] Admin inventory table shows 4 pets; add/edit/delete work; chart at `/inventory` updates live
- [ ] `/admin/users` — 10 users table
- [ ] `/admin/orders` — 10 orders with coloured status chips
- [ ] Sign Out → back to `/admin/login`
- [ ] Navigating to `/admin/inventory` without login → redirected to `/admin/login`

- [ ] **Step 4: Commit and push**

```bash
git push -u origin feat/admin-portal
```

- [ ] **Step 5: Open PR**

```bash
gh pr create --base feat/google-oauth --title "feat: admin management portal" --body "$(cat <<'EOF'
## Summary

- Adds admin management portal at /admin with separate username/password auth (admin/admin123)
- Admin portal includes: inventory CRUD (feeds live into the /inventory chart), users table, orders table
- Inventory changes via admin panel are reflected in real-time on the /inventory doughnut chart via shared AdminDataService
- Migrates pet data from static data.ts to reactive AdminDataService (data.ts deleted)
- All components fully tested with TDD

## Test plan

- [ ] All tests pass (`npm test`)
- [ ] Build succeeds (`npm run build`)
- [ ] /inventory chart renders and updates when admin edits inventory
- [ ] /admin/login accepts admin/admin123, rejects wrong credentials
- [ ] /admin routes redirect to login when unauthenticated
- [ ] Admin CRUD: add, edit, delete pets
- [ ] Admin users and orders tables render correctly
- [ ] Sign out clears session, returns to /admin/login

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```
