import {Injectable} from '@angular/core';
import {environment} from '../../environments/environment';
import {HttpClient, HttpHeaders} from '@angular/common/http';
import {Observable} from 'rxjs';
import {AuthService} from './auth.service';
@Injectable()
export class AiProfileService {
  private apiUrl = environment.apiUrl + '/ai-profile';
  constructor(private http: HttpClient, private authService: AuthService) {}
  private headers(): HttpHeaders { return new HttpHeaders({'Content-Type':'application/json','authorization':this.authService.getAuthContextFromLocal().token}); }
  status(): Observable<any> { return this.http.get(this.apiUrl+'/status',{headers:this.headers()}); }
  rewrite(text:string): Observable<any> { return this.http.post(this.apiUrl+'/rewrite',{text},{headers:this.headers()}); }
  firstMessage(text:string): Observable<any> { return this.http.post(this.apiUrl+'/first-message',{text},{headers:this.headers()}); }
}
