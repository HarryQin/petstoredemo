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
