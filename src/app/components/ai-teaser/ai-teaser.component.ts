import {Component, Input, OnChanges, OnInit} from '@angular/core';
import {AiProfileService} from '../../services/ai-profile.service';
import {AnalyticsService} from '../../services/analytics.service';
import {environment} from '../../../environments/environment';
@Component({selector:'ai-teaser',templateUrl:'./ai-teaser.component.html',styleUrls:['./ai-teaser.component.css']})
export class AiTeaserComponent implements OnInit, OnChanges {
  @Input() source='embed'; @Input() mode='rewrite'; @Input() initialText=''; @Input() username='';
  @Input() guest=false;
  enabled=(environment as any).aiProfileEnabled===true;
  text=''; preview=''; result=''; loading=false; error=''; showUpsell=false; upsell='';
  constructor(private ai:AiProfileService, private analytics:AnalyticsService){}
  ngOnInit(){ if(this.enabled) this.analytics.aiEmbedViewed(this.source); }
  ngOnChanges(){ if(this.initialText && !this.text) this.text=this.initialText; }
  get score(){const t=(this.text||'').trim(); if(!t)return 12; let s=15+Math.min(30,t.length/12)+Math.min(15,(t.match(/[.!?]/g)||[]).length*4); if(/\d/.test(t))s+=8; if(/\?/.test(t))s+=8; if(/(love|hate|best|worst|taco|coffee|dog|cat|hike|music|movie|book|cook|travel|gym|game)/i.test(t))s+=12; if(t.split(/\s+/).length>=40)s+=10; return Math.max(5,Math.min(96,Math.round(s)));}
  get heading(){return this.mode==='first' ? ('Stuck on a first message'+(this.username?' to '+this.username:'')+'? 💌') : 'Your profile, but funnier ✨';}
  get sub(){return this.mode==='first' ? 'Members get AI openers based on their profile — human, not copy-paste.' : 'See your profile score and a free AI sample. Full fix + first-message help come with membership.';}
  run(){
    this.analytics.aiEmbedClicked(this.source);
    if(this.guest){ try{localStorage.setItem('paywall_attribution','ai_profile');}catch(e){} document.getElementById('join')?.scrollIntoView({behavior:'smooth'}); return; }
    this.loading=true; this.error='';
    const call=this.mode==='first'?this.ai.firstMessage(this.text):this.ai.rewrite(this.text);
    call.subscribe((r:any)=>{this.loading=false; this.analytics.aiProfileGenerated((r.teaser?'teaser_':'full_')+this.source);
      if(r.teaser){this.preview=r.preview; this.paywall('That was your free sample. Upgrade to unlock your full AI Profile Fix and first-message help.');}
      else this.result=r.result;},
      (e:any)=>{this.loading=false; if(e.status===402) this.paywall(this.mode==='first'?'First-message help is included with membership, along with your full AI Profile Fix.':'Upgrade to unlock your full AI Profile Fix and first-message help.');
      else this.error=(e.status===503)?'Our AI helper is taking a quick breather. Try again in a few minutes.':'Hmm, that didn\'t work. Give it another try in a moment.';});
  }
  paywall(msg:string){this.upsell=msg; this.showUpsell=true; this.analytics.aiProfilePaywall(this.source); try{localStorage.setItem('paywall_attribution','ai_profile');}catch(e){}}
}
