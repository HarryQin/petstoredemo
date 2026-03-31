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
