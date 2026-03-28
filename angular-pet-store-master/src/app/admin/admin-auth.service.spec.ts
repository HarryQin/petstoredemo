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
