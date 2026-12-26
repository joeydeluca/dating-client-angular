import {Injectable} from '@angular/core';
import {environment} from '../../environments/environment';
import {HttpClient, HttpHeaders} from '@angular/common/http';
import {Observable, throwError} from 'rxjs';
import {map, catchError} from 'rxjs/operators';
import {AuthService} from './auth.service';
import {BlockedUser} from '../models/Block';

/**
 * Block endpoints (Phase 1 API):
 *   POST   /api/blocks {blockedUserId}
 *   DELETE /api/blocks/{blockedUserId}
 *   GET    /api/blocks
 * List items are normalized defensively so minor DTO shape differences
 * (blockedUserId vs userId, nested blockedUser, paged content) don't
 * break the settings screen during rollout.
 */
@Injectable()
export class BlockService {
  private apiUrl = environment.apiUrl + '/blocks';

  constructor(private http: HttpClient, private authService: AuthService) {
  }

  blockUser(blockedUserId: number): Observable<any> {
    return this.http
      .post(this.apiUrl, JSON.stringify({blockedUserId: blockedUserId}), {headers: this.getHeaders()})
      .pipe(catchError(this.handleError));
  }

  unblockUser(blockedUserId: number): Observable<any> {
    return this.http
      .delete(`${this.apiUrl}/${blockedUserId}`, {headers: this.getHeaders()})
      .pipe(catchError(this.handleError));
  }

  getBlockedUsers(): Observable<BlockedUser[]> {
    return this.http
      .get<any>(this.apiUrl, {headers: this.getHeaders()})
      .pipe(map((res: any) => this.normalizeList(res)), catchError(this.handleError));
  }

  private normalizeList(res: any): BlockedUser[] {
    const items = Array.isArray(res) ? res : (res && Array.isArray(res.content) ? res.content : []);
    return items.map((item: any) => {
      const nested = item.blockedUser || item.user || {};
      const blocked = new BlockedUser();
      blocked.userId = item.blockedUserId != null ? item.blockedUserId
        : (item.userId != null ? item.userId
        : (nested.userId != null ? nested.userId
        : (nested.id != null ? nested.id : item.id)));
      blocked.username = item.username || item.blockedUsername || nested.username || 'Member';
      blocked.profilePhotoUrl = item.profilePhotoUrl || nested.profilePhotoUrl
        || (nested.profile ? nested.profile.profilePhotoUrl : null);
      return blocked;
    }).filter(b => b.userId != null);
  }

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'authorization': this.authService.getAuthContextFromLocal().token
    });
  }

  private handleError(res: any) {
    const error = res && res.error;
    const errMsg = (error && error.message) ? error.message :
      (res && res.status) ? `${res.status} - ${res.statusText}` : 'Server error';
    return throwError(errMsg);
  }
}
