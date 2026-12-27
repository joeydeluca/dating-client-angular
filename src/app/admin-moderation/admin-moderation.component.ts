import {Component} from '@angular/core';
import {HttpClient, HttpHeaders} from '@angular/common/http';
import {environment} from '../../environments/environment';

@Component({
  selector: 'admin-moderation',
  templateUrl: './admin-moderation.component.html'
})
export class AdminModerationComponent {
  token = sessionStorage.getItem('moderationAdminToken') || '';
  reports: any[] = [];
  testimonials: any[] = [];
  error = '';
  loading = false;

  constructor(private http: HttpClient) {}

  saveToken() {
    sessionStorage.setItem('moderationAdminToken', this.token || '');
    this.reload();
  }

  reload() {
    this.error = '';
    this.loading = true;
    const headers = new HttpHeaders({'X-Admin-Token': this.token || ''});
    this.http.get<any[]>(environment.apiUrl + '/admin/reports?status=open', {headers}).subscribe(
      (rows) => { this.reports = rows || []; this.loading = false; },
      () => { this.error = 'Could not load reports. Check the admin token.'; this.loading = false; }
    );
    this.http.get<any[]>(environment.apiUrl + '/admin/testimonials?status=pending', {headers}).subscribe(
      (rows) => { this.testimonials = rows || []; },
      () => {}
    );
  }

  resolve(report: any, action: string) {
    const headers = new HttpHeaders({'Content-Type': 'application/json', 'X-Admin-Token': this.token || ''});
    this.http.post(environment.apiUrl + '/admin/reports/' + report.id + '/resolve', {action: action}, {headers})
      .subscribe(() => this.reload(), () => this.error = 'Could not resolve that report.');
  }

  review(item: any, approve: boolean) {
    const headers = new HttpHeaders({'Content-Type': 'application/json', 'X-Admin-Token': this.token || ''});
    this.http.post(environment.apiUrl + '/admin/testimonials/' + item.id + '/review', {approve: approve}, {headers})
      .subscribe(() => this.reload(), () => this.error = 'Could not review that testimonial.');
  }
}
