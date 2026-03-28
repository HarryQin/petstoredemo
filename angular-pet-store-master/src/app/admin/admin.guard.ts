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
