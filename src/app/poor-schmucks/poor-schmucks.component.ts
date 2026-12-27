import {Component, OnInit} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {Title, Meta} from '@angular/platform-browser';
import {AnalyticsService} from '../services/analytics.service';

/**
 * Poor Schmucks — public cheap-date planner funnel (MVP, 2026-12-27).
 * Funnel: SEO/social -> free instant date plan (budget/vibe) -> shareable
 * result -> free Ugly Schmucks join (UTM) -> membership upsell.
 * Client-side only; no payment. Direct hosting (2026-12-27): the same SPA
 * is served on poorschmucks.com (CloudFront alternate domain) with the
 * planner at the root; canonical/OG/share URLs are hostname-aware so each
 * host self-canonicalises until DNS/ACM cutover, after which the ugly host
 * copy should canonicalise/redirect to poorschmucks.com.
 */
export const POOR_PAGES: any = {
  '': {h1:'Cheap date ideas that don\'t feel cheap', kw:'cheap date ideas',
    sub:'Broke but charming? Pick a budget and a vibe — get an instant date plan with costs and an opener that doesn\'t apologize for your wallet.'},
  'under-20': {h1:'Date ideas under $20', kw:'date ideas under 20 dollars',
    sub:'Twenty bucks, two people, zero awkward bill moment. Plans that cost less than parking downtown.'},
  'first-date-on-a-budget': {h1:'First date on a budget', kw:'first date on a budget',
    sub:'First dates should be short, cheap, and easy to leave. Here\'s how to do all three without looking cheap.'},
  'dating-when-broke': {h1:'Dating when you\'re broke', kw:'dating when broke',
    sub:'Being broke is temporary. Being boring is a choice. Date plans and openers for people between paychecks.'},
  'free-date-ideas': {h1:'Free date ideas that actually work', kw:'free date ideas',
    sub:'$0 dates with a plan beat $80 dinners with no conversation. Pick a vibe, get the playbook.'}
};
const PLANS: any = {
  cozy: [
    {name:'Bookstore + coffee swap', steps:'Meet at a used bookstore. Each picks a book for the other in 10 minutes. Coffee after, defend your pick.', cost:'$6–12 for two coffees', opener:'"I found you a book. If you hate it, I owe you a coffee. If you love it, you owe me a second date."'},
    {name:'Sunset picnic, grocery edition', steps:'Baguette, cheese, grapes, sparkling water. Park with a view. Arrive 30 min before sunset.', cost:'$12–18 total', opener:'"Fancy picnic, grocery-store budget. I even brought the good cheese."'}],
  fun: [
    {name:'Arcade + loser buys slushies', steps:'$10 in quarters, best of five games, photo booth if there is one. Keep it under an hour.', cost:'$10–16 total', opener:'"Warning: I\'m competitive about air hockey and terrible at claw machines."'},
    {name:'Thrift store outfit challenge', steps:'Each gets $8 to build the other an outfit. Try-on fashion show. Buy only if it\'s genuinely great.', cost:'$0–16 total', opener:'"You have 15 minutes and eight dollars to make me look like a movie star. Go."'}],
  outdoors: [
    {name:'Trail + thermos', steps:'Easy 45-min loop trail, thermos of coffee or cocoa, one bench with a view. Phones away.', cost:'$0–5 total', opener:'"I know a trail with a bench that has main-character energy. Coffee\'s on me."'},
    {name:'Farmers market taste test', steps:'Wander the market, each picks one weird sample to try, split a pastry at the end.', cost:'$5–14 total', opener:'"Market rules: we have to try the weirdest sample we find. No backing out."'}]
};

@Component({selector:'poor-schmucks',templateUrl:'./poor-schmucks.component.html',styleUrls:['./poor-schmucks.component.css']})
export class PoorSchmucksComponent implements OnInit {
  slug=''; page:any=POOR_PAGES[''];
  budget=20; vibe='cozy'; planned=false; plan:any=null; copied=false;
  slugs=Object.keys(POOR_PAGES).filter(s=>s);
  isPoorHost = typeof window!=='undefined' && /(^|\.)poorschmucks\.com$/.test(window.location.hostname);
  get joinUrl(){ return 'https://www.uglyschmucks.com/?utm_source=poor_schmucks&utm_medium=funnel&utm_campaign='+(this.slug||'home'); }
  get homeLink(){ return this.isPoorHost ? '/' : '/poor-schmucks'; }
  slugLink(s:string){ return this.isPoorHost ? '/'+s : '/poor-schmucks/'+s; }
  canonicalUrl(){ return this.isPoorHost
    ? 'https://poorschmucks.com'+(this.slug?'/'+this.slug:'')
    : 'https://www.uglyschmucks.com/poor-schmucks'+(this.slug?'/'+this.slug:''); }
  constructor(private route:ActivatedRoute, private title:Title, private meta:Meta, private analytics:AnalyticsService){}
  ngOnInit(){
    this.route.paramMap.subscribe(p=>{
      this.slug=p.get('slug')||this.route.snapshot.data['slug']||''; this.page=POOR_PAGES[this.slug]||POOR_PAGES[''];
      if(this.slug==='under-20') this.budget=20;
      if(this.slug==='free-date-ideas') this.budget=0;
      this.title.setTitle(this.page.h1+' | Poor Schmucks');
      this.meta.updateTag({name:'description',content:this.page.sub+' Free instant cheap-date planner by Ugly Schmucks.'});
      const url=this.canonicalUrl();
      this.meta.updateTag({property:'og:title',content:this.page.h1});this.meta.updateTag({property:'og:description',content:this.page.sub});this.meta.updateTag({property:'og:url',content:url});
      let link=document.querySelector('link[rel=canonical]') as HTMLLinkElement; if(!link){link=document.createElement('link');link.rel='canonical';document.head.appendChild(link);} link.href=url;
      this.analytics.schmuckFix('poor_schmucks_viewed',{slug:this.slug||'home',host:window.location.hostname});
    });
  }
  run(){
    const options=PLANS[this.vibe]||PLANS.cozy;
    this.plan=options[Math.floor(Math.random()*options.length)];
    this.planned=true; this.copied=false;
    this.analytics.schmuckFix('poor_schmucks_planned',{slug:this.slug||'home',host:window.location.hostname,budget:this.budget,vibe:this.vibe,plan:this.plan.name});
  }
  share(){
    const text='My $'+this.budget+' date plan: '+this.plan.name+' — '+this.plan.cost+'. Get yours free: '+this.canonicalUrl()+'?utm_source=share&utm_medium=social&utm_campaign=poor_schmucks';
    if((navigator as any).share){ (navigator as any).share({text}).catch(()=>{}); }
    else if(navigator.clipboard){ navigator.clipboard.writeText(text); this.copied=true; }
    this.analytics.schmuckFix('poor_schmucks_share',{slug:this.slug||'home',host:window.location.hostname});
  }
  cta(kind:string){ this.analytics.schmuckFix('poor_schmucks_cta',{slug:this.slug||'home',host:window.location.hostname,kind}); }
}
