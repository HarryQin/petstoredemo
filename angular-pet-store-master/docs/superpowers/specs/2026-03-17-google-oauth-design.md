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
| `src/app/auth/auth.service.ts` | Wraps GIS SDK; exposes `signIn()`, `signOut()`, `isLoggedIn$`, `currentUser$`; decodes JWT with `atob` |
| `src/app/auth/auth.guard.ts` | `CanActivateFn`; redirects unauthenticated users to `/login?returnUrl=...` |
| `src/app/auth/login/login.component.ts` | `/login` route; renders Google button via `renderButton()`; redirects to `returnUrl` after sign-in |
| `src/app/auth/login/login.component.html` | Template for login page |
| `src/app/auth/login/login.component.scss` | Styles for login page |

---

## Modified Files

| File | Change |
|---|---|
| `src/index.html` | Add `<script src="https://accounts.google.com/gsi/client" async></script>` |
| `src/environments/environment.ts` | Add `googleClientId: 'YOUR_CLIENT_ID'` |
| `src/app/routing/routing.module.ts` | Add `/login` route; apply `authGuard` to `/todolist` |
| `src/app/app.module.ts` | Declare `LoginComponent`; provide `AuthService` |
| `src/app/app.component.ts` | Call `AuthService.initGoogleSignIn()` in `ngOnInit()` |
| `src/app/header/header.component.ts` | Inject `AuthService`; show user avatar + sign-out when logged in |
| `src/app/header/header.component.html` | Add sign-in link / user info + sign-out button to toolbar |

---

## AuthService API

```typescript
class AuthService {
  isLoggedIn$: BehaviorSubject<boolean>
  currentUser$: BehaviorSubject<{ name: string; email: string; picture: string } | null>

  initGoogleSignIn(): void
  // Called once from AppComponent.ngOnInit().
  // Calls google.accounts.id.initialize({ client_id, callback: handleCredential }).
  // Wrapped in try/catch — safe if GIS script is blocked.

  handleCredential(response: google.accounts.id.CredentialResponse): void
  // Decodes JWT with atob(), persists to localStorage, updates subjects.

  signOut(): void
  // Calls google.accounts.id.disableAutoSelect(), clears localStorage,
  // resets subjects, navigates to /inventory.
}
```

**localStorage key:** `google_auth_user`
**Stored value:** `{ name, email, picture, exp }` (from decoded JWT payload)
**On boot:** Constructor reads `localStorage`, checks `exp` — restores session if valid, clears if expired.

---

## Auth Flow

```
User visits /todolist
       │
       ▼
  authGuard checks isLoggedIn$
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
  Google calls onSuccess callback with JWT credential
       │
       ▼
  AuthService.handleCredential()
    - decode JWT payload
    - persist to localStorage
    - isLoggedIn$ = true
       │
       ▼
  Router.navigate([returnUrl])  ──► TodoList renders
```

**Sign-out:** Header → `AuthService.signOut()` → clear `localStorage` → `isLoggedIn$ = false` → navigate to `/inventory`.

---

## LoginComponent

- Reads `returnUrl` from `ActivatedRoute.queryParams` (defaults to `/todolist`)
- On `ngAfterViewInit`: calls `google.accounts.id.renderButton(el, { theme: 'outline', size: 'large' })`
- Subscribes to `isLoggedIn$` — if already logged in on load, immediately navigates to `returnUrl` (handles back-button case)
- On Google error callback (popup dismissed): shows Angular Material `MatSnackBar` with "Sign-in cancelled" message

---

## HeaderComponent

- Injects `AuthService`
- Uses `async` pipe on `isLoggedIn$` and `currentUser$`
- **Logged out:** shows "Sign in" link that navigates to `/login`
- **Logged in:** shows user avatar (`<img>` from `picture`), display name, and "Sign out" button

---

## Error Handling

| Scenario | Handling |
|---|---|
| GIS script blocked or slow to load | `initGoogleSignIn()` wrapped in `try/catch`; logs warning; app loads normally, login button won't render |
| JWT expired on boot | Silently cleared from `localStorage`; user treated as logged out |
| User dismisses Google popup | GIS error callback fires; `LoginComponent` shows dismissible `MatSnackBar` |
| Guard redirects already-logged-in user to `/login` | `LoginComponent` detects `isLoggedIn$ = true` and immediately redirects away |

---

## Testing Notes

- `AuthService`: mock `google.accounts.id` global; test `handleCredential` with a fixture JWT; test expiry logic
- `authGuard`: test redirect when `isLoggedIn$ = false`; test pass-through when `isLoggedIn$ = true`
- `LoginComponent`: test `returnUrl` routing; test snackbar on error callback
- `HeaderComponent`: test conditional rendering of sign-in vs user info

---

## Out of Scope

- Backend token validation (this is a client-side-only demo)
- Token refresh / silent renew
- Multiple OAuth providers
- Role-based access control
