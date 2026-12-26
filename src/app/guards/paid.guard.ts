import {Injectable} from '@angular/core';
import {ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot} from '@angular/router';
import {AuthService} from '../services/auth.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {PAYWALL_V2_ENABLED} from '../common/paywall';


@Injectable()
export class PaidGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router, private snackBar: MatSnackBar) { }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot) {
    if (this.authService.getAuthContext().paid) {
      return true;
    }

    const url = (state && state.url ? state.url : '').split('?')[0];

    // Phase 2 (flagged off by default): free users may open a conversation;
    // the API enforces the continued-messaging limit and returns a
    // structured paywall error, which the conversation page turns into the
    // contextual paywall modal. Flag off = historical behaviour below.
    if (PAYWALL_V2_ENABLED && url.indexOf('/messages/') === 0) {
      return true;
    }

    this.snackBar.open('This feature requires an upgraded membership', null, {
            duration: 4000,
            panelClass: ['bg-warning', 'snackbar']
    });

    if (PAYWALL_V2_ENABLED) {
      const trigger = url.indexOf('/profile-views') === 0 ? 'profile_views' : 'paid_feature';
      this.router.navigate(['/upgrade'], {queryParams: {trigger}});
    } else {
      this.router.navigate(['/upgrade']);
    }

    return false;
  }
}
