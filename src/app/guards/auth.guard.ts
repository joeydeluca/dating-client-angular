import {Injectable} from '@angular/core';
import {CanActivate, Router, RouterStateSnapshot, ActivatedRouteSnapshot} from '@angular/router';
import {AuthService} from '../services/auth.service';

// CompletionStatus ids from the API: INCOMPLETE = 1, COMPLETE = 2.
export const COMPLETION_INCOMPLETE = 1;
export const COMPLETION_COMPLETE = 2;

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) { }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    const authContext = this.authService.getAuthContext();
    if (!authContext) {
      console.info('Login required. Redirecting to login page.');
      this.router.navigate(['/login'], { queryParams: {redirect: state.url}});
      return false;
    }

    // Resume onboarding: a signed-in user who never finished the basics
    // step is invisible in search, so send them back to finish it instead
    // of dropping them into the member area. Only an explicit INCOMPLETE
    // status redirects; legacy/unknown values pass through untouched.
    const url = state.url.split('?')[0];
    if (authContext.completionStatus === COMPLETION_INCOMPLETE
        && url !== '/join-completion' && url !== '/join-upload-photo') {
      this.router.navigate(['/join-completion']);
      return false;
    }

    return true;
  }
}
