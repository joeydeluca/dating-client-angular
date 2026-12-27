import {Component, OnInit} from '@angular/core';
import {AiProfileService} from '../services/ai-profile.service';
import {AnalyticsService} from '../services/analytics.service';
import {environment} from '../../environments/environment';
@Component({selector:'ai-profile',templateUrl:'./ai-profile.component.html',styleUrls:['./ai-profile.component.css']})
export class AiProfileComponent implements OnInit {
  enabledFlag = (environment as any).aiProfileEnabled === true;
  status:any; text=''; recipient=''; preview=''; result=''; messages=''; loading=false; error=''; showUpsell=false; upsellMessage='';
  constructor(private ai:AiProfileService, private analytics:AnalyticsService){}
  ngOnInit(){ if(!this.enabledFlag) return; this.analytics.aiProfileViewed();
    this.ai.status().subscribe(s=>{this.status=s; if(s&&s.enabled===false) this.error='Our AI helper is taking a quick breather. Please try again in a few minutes.';},()=>{}); }
  rewrite(){ this.loading=true; this.error='';
    this.ai.rewrite(this.text).subscribe(r=>{this.loading=false; this.analytics.aiProfileGenerated(r.teaser?'teaser':'full');
      if(r.teaser){this.preview=r.preview; this.analytics.aiProfilePaywall(); this.upsellMessage='That was your free teaser. Upgrade to unlock your full AI Profile Fix and first-message help.'; this.showUpsell=true;} else this.result=r.result;},
      e=>{this.loading=false; if(e.status===402){this.analytics.aiProfilePaywall(); this.upsellMessage='Upgrade to unlock your full AI Profile Fix and first-message help.'; this.showUpsell=true;} else this.error=this.friendly(e);}); }
  first(){ this.loading=true;
    this.ai.firstMessage(this.recipient).subscribe(r=>{this.loading=false; this.messages=r.result; this.analytics.aiProfileGenerated('first_message');},
      e=>{this.loading=false; if(e.status===402){this.analytics.aiProfilePaywall(); this.upsellMessage='First-message help is included with membership, along with your full AI Profile Fix.'; this.showUpsell=true;} else this.error=this.friendly(e);}); }

  friendly(e:any): string {
    const code=e&&e.error&&e.error.error;
    if(e&&e.status===503||code==='ai_disabled'||code==='ai_unavailable') return 'Our AI helper is taking a quick breather. Please try again in a few minutes.';
    if(code&&code.indexOf('_')<0) return code;
    return 'Hmm, that didn\'t work. Give it another try in a moment.';
  }
  get score(): number {
    const t=(this.text||'').trim(); if(!t) return 12;
    let s=15;
    s+=Math.min(30, t.length/12);
    s+=Math.min(15, (t.match(/[.!?]/g)||[]).length*4);
    if(/\d/.test(t)) s+=8;
    if(/\?/.test(t)) s+=8;
    if(/(love|hate|best|worst|taco|coffee|dog|cat|hike|music|movie|book|cook|travel|gym|game)/i.test(t)) s+=12;
    if(t.split(/\s+/).length>=40) s+=10;
    return Math.max(5,Math.min(96,Math.round(s)));
  }
  get scoreLabel(): string { return this.score>=75?'Strong — let\'s polish it':this.score>=50?'Getting there':'Room to shine ✨'; }
  get scoreTip(): string {
    const t=(this.text||'').trim();
    if(t.length<40) return 'A few more details would help people picture a date with you. The AI can stretch what you\'ve got.';
    if(!/\?/.test(t)) return 'Good start. A question or a specific detail gives people an easy first message.';
    return 'Nice — this has hooks. A polish could turn views into messages.';
  }
}
