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

  handleCredential(response: any): void {
    const parts = response.credential.split('.');
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));

    if (!payload.exp || payload.exp <= Date.now() / 1000) {
      console.warn('Google credential has expired or missing exp');
      return;
    }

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
