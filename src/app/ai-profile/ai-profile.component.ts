import {Component, OnInit} from '@angular/core';
import {AiProfileService} from '../services/ai-profile.service';
import {AnalyticsService} from '../services/analytics.service';
import {environment} from '../../environments/environment';
@Component({selector:'ai-profile',templateUrl:'./ai-profile.component.html',styleUrls:['./ai-profile.component.css']})
export class AiProfileComponent implements OnInit {
  enabledFlag = (environment as any).aiProfileEnabled === true;
  status:any; text=''; recipient=''; preview=''; result=''; messages=''; loading=false; error='';
  constructor(private ai:AiProfileService, private analytics:AnalyticsService){}
  ngOnInit(){ if(!this.enabledFlag) return; this.analytics.aiProfileViewed();
    this.ai.status().subscribe(s=>this.status=s,()=>this.error='Unavailable'); }
  rewrite(){ this.loading=true; this.error='';
    this.ai.rewrite(this.text).subscribe(r=>{this.loading=false; this.analytics.aiProfileGenerated(r.teaser?'teaser':'full');
      if(r.teaser){this.preview=r.preview; this.analytics.aiProfilePaywall();} else this.result=r.result;},
      e=>{this.loading=false; if(e.status===402){this.analytics.aiProfilePaywall(); this.error='Upgrade to unlock full AI Profile Fix.';} else this.error=(e.error&&e.error.error)||'Try again.';}); }
  first(){ this.loading=true;
    this.ai.firstMessage(this.recipient).subscribe(r=>{this.loading=false; this.messages=r.result; this.analytics.aiProfileGenerated('first_message');},
      e=>{this.loading=false; if(e.status===402){this.analytics.aiProfilePaywall(); this.error='First-message help is a paid feature.';} else this.error='Try again.';}); }
}
