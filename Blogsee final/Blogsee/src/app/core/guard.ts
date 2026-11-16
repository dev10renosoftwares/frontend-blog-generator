import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from './services/auth';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);

  return authService.requireAuthentication(
    String(route.data['authAction'] ?? 'access this page'),
    state.url
  );
};
