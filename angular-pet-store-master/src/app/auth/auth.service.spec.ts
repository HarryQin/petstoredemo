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
