# Google OAuth Login Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Google OAuth login via GIS CDN script, protecting `/todolist` behind an auth guard, with sign-in/sign-out in the header and session persisted to `localStorage`.

**Architecture:** A single `AuthService` wraps the `google.accounts.id` global, decodes the JWT manually with `atob`, and exposes `BehaviorSubject`s for login state. A functional `CanActivateFn` guard protects `/todolist`. A `LoginComponent` at `/login` renders the Google button and handles the callback. The header shows login state.

**Tech Stack:** Angular 17, Angular Material (`MatSnackBar`, `MatToolbar`), Google Identity Services CDN, Jest (via `jest-preset-angular`), `yarn` as package manager.

---

## File Map

| File | Action | Responsibility |
|---|---|---|
| `src/index.html` | Modify | Load GIS CDN script |
| `src/environments/environment.ts` | Modify | Add `googleClientId` placeholder |
| `src/environments/environment.prod.ts` | Modify | Add `googleClientId` placeholder |
| `src/app/auth/auth.service.ts` | **Create** | Wrap GIS SDK, manage auth state, decode JWT |
| `src/app/auth/auth.service.spec.ts` | **Create** | Unit tests for AuthService |
| `src/app/auth/auth.guard.ts` | **Create** | Functional `CanActivateFn` for `/todolist` |
| `src/app/auth/auth.guard.spec.ts` | **Create** | Unit tests for authGuard |
| `src/app/auth/login/login.component.ts` | **Create** | Login page, renders Google button |
| `src/app/auth/login/login.component.html` | **Create** | Login page template |
| `src/app/auth/login/login.component.scss` | **Create** | Login page styles |
| `src/app/auth/login/login.component.spec.ts` | **Create** | Unit tests for LoginComponent |
| `src/app/routing/routing.module.ts` | Modify | Add `/login` route, apply guard to `/todolist` |
| `src/app/app.module.ts` | Modify | Declare `LoginComponent`, import `MatSnackBarModule` |
| `src/app/app.component.ts` | Modify | Add `OnInit`, call `authService.initGoogleSignIn()` |
| `src/app/app.component.spec.ts` | Modify | Provide stub `AuthService` in `TestBed` |
| `src/app/header/header.component.ts` | Modify | Inject `AuthService` |
| `src/app/header/header.component.html` | Modify | Add sign-in link / user info + sign-out |
| `src/app/header/header.component.spec.ts` | Modify | Provide stub `AuthService`, test conditional rendering |

---

## Task 1: Wire up GIS CDN script and environment config

**Files:**
- Modify: `src/index.html`
- Modify: `src/environments/environment.ts`
- Modify: `src/environments/environment.prod.ts`

- [ ] **Step 1: Add GIS script to index.html**

Open `src/index.html`. Add the GIS script tag inside `<head>`, after the Material Icons link:

```html
<script src="https://accounts.google.com/gsi/client" async></script>
```

The full `<head>` block should end:
```html
    <link
      href="https://fonts.googleapis.com/icon?family=Material+Icons"
      rel="stylesheet"
    />
    <script src="https://accounts.google.com/gsi/client" async></script>
  </head>
```

- [ ] **Step 2: Add `googleClientId` to environment.ts**

Replace the export in `src/environments/environment.ts` with:

```typescript
export const environment = {
  production: false,
  googleClientId: 'YOUR_CLIENT_ID',
};
```

- [ ] **Step 3: Add `googleClientId` to environment.prod.ts**

Replace the export in `src/environments/environment.prod.ts` with:

```typescript
export const environment = {
  production: true,
  googleClientId: 'YOUR_CLIENT_ID',
};
```

- [ ] **Step 4: Verify the app still compiles**

```bash
yarn ng build --configuration=development 2>&1 | tail -5
```

Expected: build succeeds with no errors.

- [ ] **Step 5: Commit**

```bash
git add src/index.html src/environments/environment.ts src/environments/environment.prod.ts
git commit -m "feat: add GIS CDN script and googleClientId environment config"
```

---

## Task 2: Create AuthService

**Files:**
- Create: `src/app/auth/auth.service.ts`
- Create: `src/app/auth/auth.service.spec.ts`

### Background

`AuthService` is the single source of truth for login state. It:
- Exposes `isLoggedIn$: BehaviorSubject<boolean>` and `currentUser$: BehaviorSubject<User | null>`
- On construction, reads `localStorage` key `google_auth_user` and restores session if JWT `exp > Date.now()/1000`
- `initGoogleSignIn()` calls `google.accounts.id.initialize(...)` — wrapped in `try/catch`
- `handleCredential(response)` decodes the JWT (Base64url → Base64 → JSON via `atob`), persists to `localStorage`, updates subjects
- `signOut()` clears `localStorage`, resets subjects, navigates to `/inventory`

The `google` global has no TypeScript types from a package — declare it manually.

- [ ] **Step 1: Write the failing tests**

Create `src/app/auth/auth.service.spec.ts`:

```typescript
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

// Helper: build a fake Base64url-encoded JWT payload
function makeCredential(payload: object, expOffset = 3600): string {
  const p = { ...payload, exp: Math.floor(Date.now() / 1000) + expOffset };
  const json = JSON.stringify(p);
  // Base64url encode (replace + → -, / → _, strip =)
  const b64 = btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  return `header.${b64}.signature`;
}

describe('AuthService', () => {
  let service: AuthService;
  let routerSpy: { navigate: jest.Mock };

  beforeEach(() => {
    routerSpy = { navigate: jest.fn() };
    localStorage.clear();

    // Mock google.accounts.id globally
    (window as any).google = {
      accounts: {
        id: {
          initialize: jest.fn(),
          disableAutoSelect: jest.fn(),
        },
      },
    };

    TestBed.configureTestingModule({
      providers: [AuthService, { provide: Router, useValue: routerSpy }],
    });
    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    localStorage.clear();
    delete (window as any).google;
  });

  it('should create', () => {
    expect(service).toBeTruthy();
  });

  it('should start logged out when localStorage is empty', () => {
    expect(service.isLoggedIn$.value).toBe(false);
    expect(service.currentUser$.value).toBeNull();
  });

  it('should restore session from localStorage if token not expired', () => {
    const user = {
      name: 'Test User',
      email: 'test@example.com',
      picture: 'https://example.com/pic.jpg',
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    localStorage.setItem('google_auth_user', JSON.stringify(user));

    // Re-create service so constructor runs with populated localStorage
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [AuthService, { provide: Router, useValue: routerSpy }],
    });
    const freshService = TestBed.inject(AuthService);

    expect(freshService.isLoggedIn$.value).toBe(true);
    expect(freshService.currentUser$.value?.email).toBe('test@example.com');
  });

  it('should clear expired session from localStorage on boot', () => {
    const user = {
      name: 'Old User',
      email: 'old@example.com',
      picture: '',
      exp: Math.floor(Date.now() / 1000) - 1, // expired
    };
    localStorage.setItem('google_auth_user', JSON.stringify(user));

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [AuthService, { provide: Router, useValue: routerSpy }],
    });
    const freshService = TestBed.inject(AuthService);

    expect(freshService.isLoggedIn$.value).toBe(false);
    expect(localStorage.getItem('google_auth_user')).toBeNull();
  });

  it('handleCredential should decode JWT, persist to localStorage, update subjects', () => {
    const credential = makeCredential({
      name: 'Jane Doe',
      email: 'jane@example.com',
      picture: 'https://example.com/jane.jpg',
    });

    service.handleCredential({ credential });

    expect(service.isLoggedIn$.value).toBe(true);
    expect(service.currentUser$.value?.name).toBe('Jane Doe');
    expect(service.currentUser$.value?.email).toBe('jane@example.com');

    const stored = JSON.parse(localStorage.getItem('google_auth_user')!);
    expect(stored.email).toBe('jane@example.com');
  });

  it('signOut should clear state, localStorage, and navigate to /inventory', () => {
    service.handleCredential({
      credential: makeCredential({ name: 'A', email: 'a@b.com', picture: '' }),
    });

    service.signOut();

    expect(service.isLoggedIn$.value).toBe(false);
    expect(service.currentUser$.value).toBeNull();
    expect(localStorage.getItem('google_auth_user')).toBeNull();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/inventory']);
  });

  it('initGoogleSignIn should not throw if google is unavailable', () => {
    delete (window as any).google;
    expect(() => service.initGoogleSignIn()).not.toThrow();
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL (AuthService not yet created)**

```bash
yarn jest src/app/auth/auth.service.spec.ts --no-coverage 2>&1 | tail -15
```

Expected: fails with "Cannot find module './auth.service'".

- [ ] **Step 3: Create AuthService**

Create `src/app/auth/auth.service.ts`:

```typescript
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { environment } from '../../environments/environment';

declare const google: any;

export interface AuthUser {
  name: string;
  email: string;
  picture: string;
  exp: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  isLoggedIn$ = new BehaviorSubject<boolean>(false);
  currentUser$ = new BehaviorSubject<Omit<AuthUser, 'exp'> | null>(null);

  constructor(private router: Router) {
    this.restoreSession();
  }

  private restoreSession(): void {
    const raw = localStorage.getItem('google_auth_user');
    if (!raw) return;
    try {
      const user: AuthUser = JSON.parse(raw);
      if (user.exp > Date.now() / 1000) {
        this.isLoggedIn$.next(true);
        this.currentUser$.next({ name: user.name, email: user.email, picture: user.picture });
      } else {
        localStorage.removeItem('google_auth_user');
      }
    } catch {
      localStorage.removeItem('google_auth_user');
    }
  }

  initGoogleSignIn(): void {
    try {
      google.accounts.id.initialize({
        client_id: environment.googleClientId,
        callback: this.handleCredential.bind(this),
      });
    } catch (e) {
      console.warn('Google Identity Services not available:', e);
    }
  }

  handleCredential(response: { credential: string }): void {
    const parts = response.credential.split('.');
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));

    const user: AuthUser = {
      name: payload.name,
      email: payload.email,
      picture: payload.picture,
      exp: payload.exp,
    };
    localStorage.setItem('google_auth_user', JSON.stringify(user));
    this.isLoggedIn$.next(true);
    this.currentUser$.next({ name: user.name, email: user.email, picture: user.picture });
  }

  signOut(): void {
    try {
      google.accounts.id.disableAutoSelect();
    } catch {
      // google may not be available
    }
    localStorage.removeItem('google_auth_user');
    this.isLoggedIn$.next(false);
    this.currentUser$.next(null);
    this.router.navigate(['/inventory']);
  }
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
yarn jest src/app/auth/auth.service.spec.ts --no-coverage 2>&1 | tail -15
```

Expected: all 6 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/auth/auth.service.ts src/app/auth/auth.service.spec.ts
git commit -m "feat: add AuthService with GIS integration and JWT decode"
```

---

## Task 3: Create authGuard

**Files:**
- Create: `src/app/auth/auth.guard.ts`
- Create: `src/app/auth/auth.guard.spec.ts`

### Background

`authGuard` is a `CanActivateFn` (Angular 17 functional guard — no class, no constructor injection). Use `inject()` from `@angular/core` inside the function body to get `AuthService` and `Router`. Returns `true` if logged in, otherwise a `UrlTree` redirecting to `/login?returnUrl=<requested-url>`.

- [ ] **Step 1: Write failing tests**

Create `src/app/auth/auth.guard.spec.ts`:

```typescript
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, Router, UrlTree } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { authGuard } from './auth.guard';
import { AuthService } from './auth.service';

function runGuard(isLoggedIn: boolean, url = '/todolist') {
  const isLoggedIn$ = new BehaviorSubject<boolean>(isLoggedIn);
  const authServiceStub = { isLoggedIn$ };
  const createUrlTreeSpy = jest.fn((commands: any[], extras: any) => ({ commands, extras } as any));
  const routerStub = { createUrlTree: createUrlTreeSpy };

  TestBed.configureTestingModule({
    providers: [
      { provide: AuthService, useValue: authServiceStub },
      { provide: Router, useValue: routerStub },
    ],
  });

  const route = {} as ActivatedRouteSnapshot;
  const state = { url } as RouterStateSnapshot;
  return TestBed.runInInjectionContext(() => authGuard(route, state));
}

describe('authGuard', () => {
  it('returns true when logged in', () => {
    const result = runGuard(true);
    expect(result).toBe(true);
  });

  it('returns UrlTree redirecting to /login when not logged in', () => {
    const result = runGuard(false, '/todolist') as any;
    expect(result.commands).toEqual(['/login']);
    expect(result.extras.queryParams.returnUrl).toBe('/todolist');
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
yarn jest src/app/auth/auth.guard.spec.ts --no-coverage 2>&1 | tail -10
```

Expected: fails with "Cannot find module './auth.guard'".

- [ ] **Step 3: Create authGuard**

Create `src/app/auth/auth.guard.ts`:

```typescript
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn$.value) {
    return true;
  }
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
yarn jest src/app/auth/auth.guard.spec.ts --no-coverage 2>&1 | tail -10
```

Expected: both tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/app/auth/auth.guard.ts src/app/auth/auth.guard.spec.ts
git commit -m "feat: add authGuard functional CanActivateFn"
```

---

## Task 4: Create LoginComponent

**Files:**
- Create: `src/app/auth/login/login.component.ts`
- Create: `src/app/auth/login/login.component.html`
- Create: `src/app/auth/login/login.component.scss`
- Create: `src/app/auth/login/login.component.spec.ts`

### Background

`LoginComponent` lives at `/login`. On `ngOnInit` it reads `returnUrl` from query params, subscribes to `isLoggedIn$` and redirects immediately if already authenticated. On `ngAfterViewInit` it renders the Google button into `<div #googleBtn>`. An `onGoogleError()` method shows a `MatSnackBar` message — this is called by the GIS error callback (wired in `ngAfterViewInit`).

The `google` global is not a package — declare it with `declare const google: any` at the top of the file.

- [ ] **Step 1: Write failing tests**

Create `src/app/auth/login/login.component.spec.ts`:

```typescript
import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject } from 'rxjs';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { LoginComponent } from './login.component';
import { AuthService } from '../auth.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let isLoggedIn$: BehaviorSubject<boolean>;
  let routerSpy: { navigate: jest.Mock };
  let snackBarSpy: { open: jest.Mock };

  beforeEach(waitForAsync(() => {
    isLoggedIn$ = new BehaviorSubject<boolean>(false);
    routerSpy = { navigate: jest.fn() };
    snackBarSpy = { open: jest.fn() };

    // Mock google global
    (window as any).google = {
      accounts: { id: { renderButton: jest.fn() } },
    };

    TestBed.configureTestingModule({
      declarations: [LoginComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: AuthService, useValue: { isLoggedIn$ } },
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParams: { returnUrl: '/todolist' } } },
        },
        { provide: MatSnackBar, useValue: snackBarSpy },
      ],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    delete (window as any).google;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should read returnUrl from query params', () => {
    expect(component['returnUrl']).toBe('/todolist');
  });

  it('should redirect immediately if already logged in', () => {
    isLoggedIn$.next(true);
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/todolist']);
  });

  it('onGoogleError should open snackbar with "Sign-in cancelled"', () => {
    component.onGoogleError();
    expect(snackBarSpy.open).toHaveBeenCalledWith('Sign-in cancelled', 'Dismiss', { duration: 3000 });
  });

  it('should call google.accounts.id.renderButton in ngAfterViewInit', () => {
    expect((window as any).google.accounts.id.renderButton).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
yarn jest src/app/auth/login/login.component.spec.ts --no-coverage 2>&1 | tail -10
```

Expected: fails with "Cannot find module './login.component'".

- [ ] **Step 3: Create login.component.ts**

Create `src/app/auth/login/login.component.ts`:

```typescript
import { Component, OnInit, AfterViewInit, ElementRef, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../auth.service';

declare const google: any;

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit, AfterViewInit {
  @ViewChild('googleBtn') googleBtn!: ElementRef;

  returnUrl = '/todolist';

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] ?? '/todolist';
    this.authService.isLoggedIn$.subscribe(loggedIn => {
      if (loggedIn) this.router.navigate([this.returnUrl]);
    });
  }

  ngAfterViewInit(): void {
    try {
      google.accounts.id.renderButton(this.googleBtn.nativeElement, {
        theme: 'outline',
        size: 'large',
      });
    } catch (e) {
      console.warn('Google button could not be rendered:', e);
    }
  }

  onGoogleError(): void {
    this.snackBar.open('Sign-in cancelled', 'Dismiss', { duration: 3000 });
  }
}
```

- [ ] **Step 4: Create login.component.html**

Create `src/app/auth/login/login.component.html`:

```html
<div class="login-container">
  <mat-card>
    <mat-card-header>
      <mat-card-title>Sign in</mat-card-title>
      <mat-card-subtitle>Sign in to access the Todo List</mat-card-subtitle>
    </mat-card-header>
    <mat-card-content>
      <div #googleBtn class="google-btn-wrapper"></div>
    </mat-card-content>
  </mat-card>
</div>
```

- [ ] **Step 5: Create login.component.scss**

Create `src/app/auth/login/login.component.scss`:

```scss
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 64px);
}

.google-btn-wrapper {
  margin-top: 16px;
  display: flex;
  justify-content: center;
}
```

- [ ] **Step 6: Run tests — expect PASS**

```bash
yarn jest src/app/auth/login/login.component.spec.ts --no-coverage 2>&1 | tail -10
```

Expected: all 5 tests pass.

- [ ] **Step 7: Commit**

```bash
git add src/app/auth/login/
git commit -m "feat: add LoginComponent with Google button and redirect logic"
```

---

## Task 5: Wire up routing and AppModule

**Files:**
- Modify: `src/app/routing/routing.module.ts`
- Modify: `src/app/app.module.ts`

- [ ] **Step 1: Update routing module**

Replace the contents of `src/app/routing/routing.module.ts`:

```typescript
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { InventoryComponent } from '../inventory/inventory.component';
import { DogsComponent } from '../dogs/dogs.component';
import { TodoListComponent } from '../todolist/todolist.component';
import { LoginComponent } from '../auth/login/login.component';
import { authGuard } from '../auth/auth.guard';

const routes: Routes = [
  { path: 'inventory', component: InventoryComponent },
  { path: 'dogs', component: DogsComponent },
  { path: 'todolist', component: TodoListComponent, canActivate: [authGuard] },
  { path: 'login', component: LoginComponent },
  { path: '', redirectTo: '/inventory', pathMatch: 'full' },
];

@NgModule({
  imports: [CommonModule, RouterModule.forRoot(routes)],
  exports: [RouterModule],
  declarations: [],
})
export class RoutingModule {}
```

- [ ] **Step 2: Update AppModule**

Replace the contents of `src/app/app.module.ts`:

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

Note: the duplicate `BrowserModule` import in the original has been removed.

- [ ] **Step 3: Verify build**

```bash
yarn ng build --configuration=development 2>&1 | tail -5
```

Expected: build succeeds with no errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/routing/routing.module.ts src/app/app.module.ts
git commit -m "feat: register LoginComponent, authGuard route, and MatSnackBarModule"
```

---

## Task 6: Update AppComponent to initialize GIS

**Files:**
- Modify: `src/app/app.component.ts`
- Modify: `src/app/app.component.spec.ts`

- [ ] **Step 1: Update AppComponent**

Replace `src/app/app.component.ts`:

```typescript
import { Component, OnInit } from '@angular/core';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit {
  title = 'angular-pet-store';

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.authService.initGoogleSignIn();
  }
}
```

- [ ] **Step 2: Update app.component.spec.ts to provide stub AuthService**

Replace `src/app/app.component.spec.ts`:

```typescript
import { waitForAsync, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { AppComponent } from './app.component';
import { HeaderComponent } from './header/header.component';
import { AuthService } from './auth/auth.service';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

const stubAuthService = {
  initGoogleSignIn: jest.fn(),
  isLoggedIn$: new BehaviorSubject<boolean>(false),
  currentUser$: new BehaviorSubject<null>(null),
};

describe('AppComponent', () => {
  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [AppComponent, HeaderComponent],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [{ provide: AuthService, useValue: stubAuthService }],
      teardown: { destroyAfterEach: false },
    }).compileComponents();
  }));

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have as title 'angular-pet-store'`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('angular-pet-store');
  });

  it('should render app-header', waitForAsync(() => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.whenStable().then(() => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement;
      const children = compiled.children;
      expect(children.length).toEqual(2);
      expect(compiled.querySelector('app-header')).toBeTruthy();
    });
  }));

  it('should call initGoogleSignIn on init', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges(); // triggers ngOnInit
    expect(stubAuthService.initGoogleSignIn).toHaveBeenCalled();
  });
});
```

- [ ] **Step 3: Run AppComponent tests — expect PASS**

```bash
yarn jest src/app/app.component.spec.ts --no-coverage 2>&1 | tail -10
```

Expected: all 4 tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/app/app.component.ts src/app/app.component.spec.ts
git commit -m "feat: initialize GIS in AppComponent.ngOnInit"
```

---

## Task 7: Update HeaderComponent with sign-in/sign-out UI

**Files:**
- Modify: `src/app/header/header.component.ts`
- Modify: `src/app/header/header.component.html`
- Modify: `src/app/header/header.component.spec.ts`

### Background

The header shows a "Sign in" link (→ `/login`) when logged out, and a user avatar + name + "Sign out" button when logged in. Uses `async` pipe with `isLoggedIn$` and `currentUser$` from `AuthService`.

- [ ] **Step 1: Update header.component.spec.ts with new tests**

Replace `src/app/header/header.component.spec.ts`:

```typescript
import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject } from 'rxjs';
import { By } from '@angular/platform-browser';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { HeaderComponent } from './header.component';
import { AuthService } from '../auth/auth.service';

describe('HeaderComponent', () => {
  let component: HeaderComponent;
  let fixture: ComponentFixture<HeaderComponent>;
  let isLoggedIn$: BehaviorSubject<boolean>;
  let currentUser$: BehaviorSubject<any>;
  let signOutSpy: jest.Mock;

  beforeEach(waitForAsync(() => {
    isLoggedIn$ = new BehaviorSubject<boolean>(false);
    currentUser$ = new BehaviorSubject<any>(null);
    signOutSpy = jest.fn();

    TestBed.configureTestingModule({
      declarations: [HeaderComponent],
      imports: [RouterTestingModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {
          provide: AuthService,
          useValue: { isLoggedIn$, currentUser$, signOut: signOutSpy },
        },
      ],
      teardown: { destroyAfterEach: false },
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show "Sign in" link when logged out', () => {
    isLoggedIn$.next(false);
    fixture.detectChanges();
    const signInLink = fixture.debugElement.query(By.css('[data-testid="sign-in-link"]'));
    expect(signInLink).toBeTruthy();
  });

  it('should hide "Sign in" link when logged in', () => {
    isLoggedIn$.next(true);
    currentUser$.next({ name: 'Jane', email: 'jane@test.com', picture: '' });
    fixture.detectChanges();
    const signInLink = fixture.debugElement.query(By.css('[data-testid="sign-in-link"]'));
    expect(signInLink).toBeFalsy();
  });

  it('should show user name and sign-out button when logged in', () => {
    isLoggedIn$.next(true);
    currentUser$.next({ name: 'Jane Doe', email: 'jane@test.com', picture: '' });
    fixture.detectChanges();
    const signOutBtn = fixture.debugElement.query(By.css('[data-testid="sign-out-btn"]'));
    expect(signOutBtn).toBeTruthy();
    const nameEl = fixture.debugElement.query(By.css('[data-testid="user-name"]'));
    expect(nameEl.nativeElement.textContent).toContain('Jane Doe');
  });

  it('should call authService.signOut when sign-out button clicked', () => {
    isLoggedIn$.next(true);
    currentUser$.next({ name: 'Jane', email: 'jane@test.com', picture: '' });
    fixture.detectChanges();
    const signOutBtn = fixture.debugElement.query(By.css('[data-testid="sign-out-btn"]'));
    signOutBtn.nativeElement.click();
    expect(signOutSpy).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run header tests — expect FAIL (component not yet updated)**

```bash
yarn jest src/app/header/header.component.spec.ts --no-coverage 2>&1 | tail -10
```

Expected: fails because `AuthService` is not yet injected and data-testid attributes don't exist.

- [ ] **Step 3: Update header.component.ts**

Replace `src/app/header/header.component.ts`:

```typescript
import { Component } from '@angular/core';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent {
  isLoggedIn$ = this.authService.isLoggedIn$;
  currentUser$ = this.authService.currentUser$;

  constructor(public authService: AuthService) {}
}
```

- [ ] **Step 4: Update header.component.html**

Replace `src/app/header/header.component.html`:

```html
<mat-toolbar color="primary">
  <div class="wrapper">
    <ul class="navigation-items">
      <li>
        <a routerLink="/inventory">Inventory</a>
      </li>
      <li>
        <a routerLink="/dogs">Dogs</a>
      </li>
      <li>
        <a routerLink="/todolist">Todo List</a>
      </li>
    </ul>

    <div class="auth-section">
      <ng-container *ngIf="isLoggedIn$ | async; else signedOut">
        <ng-container *ngIf="currentUser$ | async as user">
          <img
            *ngIf="user.picture"
            [src]="user.picture"
            [alt]="user.name"
            class="avatar"
            referrerpolicy="no-referrer"
          />
          <span data-testid="user-name" class="user-name">{{ user.name }}</span>
        </ng-container>
        <button
          data-testid="sign-out-btn"
          mat-button
          (click)="authService.signOut()"
        >
          Sign out
        </button>
      </ng-container>

      <ng-template #signedOut>
        <a
          data-testid="sign-in-link"
          mat-button
          routerLink="/login"
        >
          Sign in
        </a>
      </ng-template>
    </div>
  </div>
</mat-toolbar>
```

- [ ] **Step 5: Check if header has a SCSS file and add auth styles**

Check `src/app/header/header.component.scss` exists. Add these styles (append, don't replace existing):

```scss
.wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.auth-section {
  display: flex;
  align-items: center;
  gap: 8px;
}

.avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
}

.user-name {
  font-size: 14px;
}
```

- [ ] **Step 6: Run header tests — expect PASS**

```bash
yarn jest src/app/header/header.component.spec.ts --no-coverage 2>&1 | tail -10
```

Expected: all 5 tests pass.

- [ ] **Step 7: Run all tests**

```bash
yarn jest --no-coverage 2>&1 | tail -20
```

Expected: all tests pass across all spec files.

- [ ] **Step 8: Commit**

```bash
git add src/app/header/
git commit -m "feat: add sign-in/sign-out UI to header with auth state binding"
```

---

## Task 8: Smoke test in browser

- [ ] **Step 1: Start the dev server**

```bash
yarn start
```

Open `http://localhost:4200` in a browser.

- [ ] **Step 2: Verify unauthenticated guard**

Navigate to `http://localhost:4200/todolist`. Expected: redirected to `/login`.

- [ ] **Step 3: Verify the login page renders**

The login page at `/login` should show a card with "Sign in" heading and a Google button container. The Google button itself only renders when a real Client ID is set — with `YOUR_CLIENT_ID` the `<div>` will be empty, which is expected.

- [ ] **Step 4: Verify header shows "Sign in" link**

The header toolbar should show a "Sign in" link on the right side.

- [ ] **Step 5: Set a real Client ID (optional manual test)**

If you have a Google Cloud Console project with OAuth credentials:
1. Replace `YOUR_CLIENT_ID` in `src/environments/environment.ts` with your actual Client ID
2. Ensure `http://localhost:4200` is listed as an Authorized JavaScript Origin in Google Cloud Console
3. Restart the dev server, navigate to `/login`, and complete the Google sign-in flow
4. Verify redirect to `/todolist`, avatar + name in header, and "Sign out" button

- [ ] **Step 6: Final commit**

```bash
git add .
git commit -m "feat: complete Google OAuth login implementation"
```
