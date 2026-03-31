# Google OAuth Login — Design Spec

**Date:** 2026-03-17
**Status:** Approved

---

## Overview

Add Google OAuth login to the Angular pet store app using Google Identity Services (GIS). Only the `/todolist` route requires authentication. The logged-in state persists in `localStorage`. The Google Client ID is pluggable via `environment.ts`.

---

## Approach

Use Google's official GIS CDN script (`accounts.google.com/gsi/client`) directly. No third-party Angular wrapper. A thin `AuthService` wraps the global `google` object.

**Rejected alternatives:**
- `@abacritt/angularx-social-login` — external dependency that lags Angular versions
- `angular-oauth2-oidc` — full OIDC/PKCE flow, overkill for a client-side demo

---

## New Files

| File | Purpose |
|---|---|
| `src/app/auth/auth.service.ts` | Wraps GIS SDK; exposes `signOut()`, `isLoggedIn$`, `currentUser$`, `handleCredential()`; decodes JWT manually |
| `src/app/auth/auth.guard.ts` | `CanActivateFn`; redirects unauthenticated users to `/login?returnUrl=...` |
| `src/app/auth/login/login.component.ts` | `/login` route; renders Google button via `renderButton()`; redirects to `returnUrl` after sign-in |
| `src/app/auth/login/login.component.html` | Template with `<div #googleBtn></div>` for button mount point |
| `src/app/auth/login/login.component.scss` | Styles for login page |
| `src/app/auth/login/login.component.spec.ts` | Tests for LoginComponent (returnUrl routing, MatSnackBar on error, redirect if already logged in) |

---

## Modified Files

| File | Change |
|---|---|
| `src/index.html` | Add `<script src="https://accounts.google.com/gsi/client" async></script>` |
| `src/environments/environment.ts` | Add `googleClientId: 'YOUR_CLIENT_ID'` |
| `src/environments/environment.prod.ts` | Add `googleClientId: 'YOUR_CLIENT_ID'` (must match; required for production build) |
| `src/app/routing/routing.module.ts` | Add `/login` route; apply `authGuard` to `/todolist`; unknown paths are out of scope |
| `src/app/app.module.ts` | Declare `LoginComponent`; provide `AuthService`; import `MatSnackBarModule` |
| `src/app/app.component.ts` | Implement `OnInit`, inject `AuthService`, call `authService.initGoogleSignIn()` in `ngOnInit()` |
| `src/app/app.component.spec.ts` | Provide a stub `AuthService` (with no-op `initGoogleSignIn`) in `TestBed` |
| `src/app/header/header.component.ts` | Inject `AuthService`; show user avatar + sign-out when logged in |
| `src/app/header/header.component.html` | Add sign-in link / user info + sign-out button to toolbar |

---

## AuthService API

```typescript
// src/app/auth/auth.service.ts

// TypeScript type declaration (top of file, before class):
declare const google: any;

@Injectable({ providedIn: 'root' })
class AuthService {
  isLoggedIn$: BehaviorSubject<boolean>
  currentUser$: BehaviorSubject<{ name: string; email: string; picture: string } | null>

  constructor(private router: Router) {
    // On boot: read localStorage, validate exp, restore or clear
  }

  initGoogleSignIn(): void
  // Called once from AppComponent.ngOnInit().
  // Wrapped in try/catch — safe if GIS script is blocked or slow.
  // IMPORTANT: pass handleCredential bound to preserve 'this' context:
  //   google.accounts.id.initialize({ client_id: environment.googleClientId, callback: this.handleCredential.bind(this) })
  // Alternatively, declare handleCredential as an arrow property (handleCredential = (r) => { ... })
  // to avoid the binding requirement entirely.

  handleCredential(response: any): void
  // Decodes Google JWT credential.
  // JWT decoding steps (Base64url → Base64 → JSON):
  //   1. Split response.credential on '.'  → take index 1 (payload)
  //   2. Replace all '-' with '+' and '_' with '/'
  //   3. Pad with '=' to make length a multiple of 4
  //   4. Call atob() to get a JSON string
  //   5. JSON.parse() to get the payload object
  // Persists { name: payload.name, email: payload.email, picture: payload.picture, exp: payload.exp }
  // to localStorage under key 'google_auth_user'.
  // Sets isLoggedIn$ = true, currentUser$ = { name, email, picture }.

  signOut(): void
  // Calls google.accounts.id.disableAutoSelect()
  // Removes 'google_auth_user' from localStorage
  // Sets isLoggedIn$ = false, currentUser$ = null
  // Calls this.router.navigate(['/inventory'])
}
```

**Note:** `signIn()` is NOT a method on `AuthService`. The GIS flow is entirely callback-driven — `google.accounts.id.renderButton()` handles the click and Google calls `handleCredential` directly. There is no programmatic `signIn()` call needed.

**localStorage key:** `google_auth_user`
**Stored value:** `{ name, email, picture, exp }` (from decoded JWT payload)
**On boot (constructor):** Reads `localStorage`, checks `exp` against `Date.now() / 1000` — restores session if valid, clears and stays logged out if expired or missing.

---

## Auth Guard

```typescript
// src/app/auth/auth.guard.ts
// CanActivateFn — functional guard pattern (Angular 17)
// AuthService is obtained via inject(), NOT constructor injection:

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn$.value) {
    return true;
  }
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
```

---

## Auth Flow

```
User visits /todolist
       │
       ▼
  authGuard checks isLoggedIn$.value
       │
  ┌────┴────┐
  │not logged│     logged in
  │   in    │──────────────► render TodoList
  └────┬────┘
       │
       ▼
  redirect to /login?returnUrl=/todolist
       │
       ▼
  LoginComponent renders Google button (ngAfterViewInit)
       │
  user clicks → Google popup
       │
       ▼
  Google calls handleCredential callback with JWT credential
       │
       ▼
  AuthService.handleCredential():
    - decode JWT payload (Base64url decode, no library)
    - persist to localStorage
    - isLoggedIn$ = true
       │
       ▼
  Router.navigate([returnUrl])  ──► TodoList renders
```

**Sign-out:** Header button → `AuthService.signOut()` → clear `localStorage` → `isLoggedIn$ = false` → navigate to `/inventory`.

---

## LoginComponent

```typescript
// src/app/auth/login/login.component.ts

declare const google: any;  // GIS global — must be declared in this file too

@Component({ ... })
export class LoginComponent implements AfterViewInit, OnInit {
  // Constructor — all four dependencies required:
  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar,
  ) {}

  @ViewChild('googleBtn') googleBtn!: ElementRef;

  private returnUrl = '/todolist';

  ngOnInit(): void {
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] ?? '/todolist';

    // If already logged in, skip the login page
    this.authService.isLoggedIn$.subscribe(loggedIn => {
      if (loggedIn) this.router.navigate([this.returnUrl]);
    });
  }

  ngAfterViewInit(): void {
    google.accounts.id.renderButton(this.googleBtn.nativeElement, {
      theme: 'outline',
      size: 'large',
    });
  }

  // Called by GIS error callback (e.g. popup dismissed):
  onGoogleError(): void {
    this.snackBar.open('Sign-in cancelled', 'Dismiss', { duration: 3000 });
  }
}
```

**Template** (`login.component.html`):
```html
<div class="login-container">
  <h2>Sign in to access Todo List</h2>
  <div #googleBtn></div>
</div>
```

- Reads `returnUrl` from `ActivatedRoute.snapshot.queryParams` (defaults to `/todolist` if absent)
- Subscribes to `isLoggedIn$` in `ngOnInit` — if already `true` when component loads, immediately navigates to `returnUrl` (handles back-button case)
- On Google error callback (user dismisses popup): shows Angular Material `MatSnackBar` with message "Sign-in cancelled"

---

## HeaderComponent

- Injects `AuthService`
- Uses `async` pipe on `isLoggedIn$` and `currentUser$`
- **Logged out:** shows "Sign in" link (routerLink to `/login`)
- **Logged in:** shows `<img [src]="user.picture">`, display name, and "Sign out" button that calls `authService.signOut()`

---

## Error Handling

| Scenario | Handling |
|---|---|
| GIS script blocked or slow to load | `initGoogleSignIn()` wrapped in `try/catch`; logs `console.warn`; app loads normally, login button won't render |
| JWT expired on boot | Cleared from `localStorage`; user treated as logged out |
| User dismisses Google popup | GIS error callback fires; `LoginComponent` shows dismissible `MatSnackBar` |
| Already-logged-in user navigates to `/login` | `LoginComponent` subscribes to `isLoggedIn$` and immediately redirects to `returnUrl` |
| TypeScript type for `google` global | Add `declare const google: any;` at the top of `auth.service.ts` and `login.component.ts` |

---

## Testing Notes

- **`app.component.spec.ts`**: Add a single stub `AuthService` (with no-op `initGoogleSignIn()`, and `isLoggedIn$`/`currentUser$` as `BehaviorSubject`s) to `TestBed` providers as `useValue`. This stub must satisfy both `AppComponent` (which now calls `initGoogleSignIn()`) and `HeaderComponent` (which already appears in the same `TestBed` and will now inject `AuthService`). One `{ provide: AuthService, useValue: stubAuthService }` entry covers both.
- **`AuthService`**: Mock `google.accounts.id` as `(window as any).google`; test `handleCredential` with a fixture Base64url-encoded JWT payload; test expiry logic in constructor.
- **`authGuard`**: Test redirect (returns `UrlTree` to `/login`) when `isLoggedIn$.value = false`; test `true` returned when `isLoggedIn$.value = true`.
- **`LoginComponent`**: Test that `returnUrl` query param is read correctly; test that `MatSnackBar` is called on Google error callback; test immediate redirect when already logged in.
- **`HeaderComponent`**: Test conditional rendering — "Sign in" link shown when logged out; avatar + name + sign-out shown when logged in.

---

## Out of Scope

- Backend token validation (client-side-only demo)
- Token refresh / silent renew
- Multiple OAuth providers
- Role-based access control
- Wildcard (`**`) catch-all route for unknown paths
