import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';
import { adminGuard } from './admin.guard';
import { AdminAuthService } from './admin-auth.service';

function runGuard(url: string, loggedIn: boolean): boolean | UrlTree | Observable<boolean | UrlTree> | Promise<boolean | UrlTree> {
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
