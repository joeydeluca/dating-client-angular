import {Component, OnInit} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {Title, Meta} from '@angular/platform-browser';
import {AnalyticsService} from '../services/analytics.service';
import {environment} from '../../environments/environment';

/**
 * Schmuck Profile Fix — public SEO funnel (MVP, 2026-12-27).
 * Free client-side score/roast; full AI rewrite reuses the existing
 * authenticated AI Profile backend (free teaser after join, full for paid).
 * One-off PayPal checkout is flag-gated OFF until Joey approves an IPN
 * product/fulfilment path — do not enable without that (protects live IPN).
 */
export const PROFILE_FIX_PAGES: any = {
  '': {h1:'Your dating profile, but funnier.', kw:'dating bio generator',
    sub:'Paste your bio. Get a free score, an honest roast, and a sample rewrite — built for regular-looking people, not models.',
    example:'"I like travel and good vibes. Just ask."', fix:'"Part-time taco critic, full-time overthinker. I will lose at mini golf and buy the winner a coffee. What\'s your most controversial food opinion?"'},
  'bald-men': {h1:'Dating bio for bald men', kw:'dating bio for bald men',
    sub:'Own the chrome dome. Funny, confident bios that turn bald into a feature, not a disclaimer.',
    example:'"Bald but still handsome lol"', fix:'"Aerodynamic and unbothered. I save a fortune on shampoo and spend it on tacos. Bonus: no bad hair days, ever."'},
  'short-guys': {h1:'Funny Tinder bio for short guys', kw:'funny tinder bio for short guys',
    sub:'Height jokes land when you make them first. Score and rewrite your bio in 30 seconds.',
    example:'"5\'6 but personality 6\'2"', fix:'"5\'6, fun-sized, closer to the snacks. I\'ll reach the top shelf with confidence and a step stool."'},
  'single-dads': {h1:'Dating profile for single dads', kw:'dating profile for single dad',
    sub:'Dad jokes are an asset. Bios that are honest about kids and still get replies.',
    example:'"Dad of 2, my kids come first"', fix:'"Dad of two tiny bosses. I can braid hair (badly), cook pancakes (well), and I\'m free every other weekend for a proper date."'},
  'over-40': {h1:'Dating bio for men over 40', kw:'dating bio over 40',
    sub:'No "just ask", no fish photos. A bio that sounds like the life you\'ve actually built.',
    example:'"Divorced, looking for something real"', fix:'"Forty-something, house-trained, still curious. Sunday hikes, good coffee, and I actually reply to messages."'},
  'introverts': {h1:'Hinge prompts for introverts', kw:'hinge prompts for introverts',
    sub:'Low-energy, high-charm prompt answers that start conversations without performing extroversion.',
    example:'"Introvert, homebody"', fix:'"Ideal first date: bookstore, coffee, home by nine to tell my cat about it. Bonus points if you also cancel plans gracefully."'},
  'hinge-prompts': {h1:'Hinge prompt answers that get replies', kw:'hinge prompt answers examples',
    sub:'Paste a prompt answer, get scored, roasted, and rewritten with an actual hook.',
    example:'"Two truths and a lie: I like pizza"', fix:'"Two truths and a lie: I\'ve won a trivia night, I make elite grilled cheese, I\'m normal about my houseplants."'},
  'roast-my-profile': {h1:'Roast my dating profile', kw:'roast my dating profile',
    sub:'A loving roast and a score out of 100 — then the rewrite that fixes it.',
    example:'"Fluent in sarcasm"', fix:'"Fluent in sarcasm, conversational in feelings. I\'ll remember your coffee order and your dog\'s birthday."'}
};

@Component({selector:'schmuck-profile-fix',templateUrl:'./schmuck-profile-fix.component.html',styleUrls:['./schmuck-profile-fix.component.css']})
export class SchmuckProfileFixComponent implements OnInit {
  slug=''; page:any=PROFILE_FIX_PAGES['']; text=''; roasted=false;
  checkoutEnabled=(environment as any).schmuckFixCheckoutEnabled===true;
  price='9.99';
  slugs=Object.keys(PROFILE_FIX_PAGES).filter(s=>s);
  constructor(private route:ActivatedRoute, private title:Title, private meta:Meta, private analytics:AnalyticsService){}
  ngOnInit(){
    this.route.paramMap.subscribe(p=>{
      this.slug=p.get('slug')||''; this.page=PROFILE_FIX_PAGES[this.slug]||PROFILE_FIX_PAGES[''];
      this.title.setTitle(this.page.h1+' | Schmuck Profile Fix');
      this.meta.updateTag({name:'description',content:this.page.sub+' Free score + roast. Full AI rewrite $'+this.price+' one-off or free sample with Ugly Schmucks membership.'});
      const url='https://www.uglyschmucks.com/profile-fix'+(this.slug?'/'+this.slug:'');
      this.meta.updateTag({property:'og:title',content:this.page.h1});this.meta.updateTag({property:'og:description',content:this.page.sub});this.meta.updateTag({property:'og:url',content:url});
      let link=document.querySelector('link[rel=canonical]') as HTMLLinkElement; if(!link){link=document.createElement('link');link.rel='canonical';document.head.appendChild(link);} link.href=url;
      this.analytics.schmuckFix('schmuck_fix_viewed',{slug:this.slug||'home'});
    });
  }
  get score():number{
    const t=(this.text||'').trim(); if(!t) return 12; let s=15;
    s+=Math.min(30,t.length/12); s+=Math.min(15,(t.match(/[.!?]/g)||[]).length*4);
    if(/\d/.test(t))s+=8; if(/\?/.test(t))s+=8;
    if(/(taco|coffee|dog|cat|hike|music|movie|book|cook|travel|gym|game|dad|kid)/i.test(t))s+=12;
    if(/(just ask|good vibes|fluent in sarcasm|partner in crime|work hard play hard)/i.test(t))s-=18;
    if(t.split(/\s+/).length>=40)s+=10;
    return Math.max(5,Math.min(96,Math.round(s)));
  }
  get roast():string{
    const t=(this.text||'').toLowerCase();
    if(t.length<40) return 'That\'s not a bio, that\'s a shrug. Nobody can reply to a shrug.';
    if(/just ask/.test(t)) return '"Just ask" — ask what? You\'ve given them homework with no textbook.';
    if(/good vibes/.test(t)) return '"Good vibes" is doing a lot of heavy lifting for zero specifics.';
    if(!/\?/.test(t)) return 'Decent raw material, but no hook. Give them a question they can actually answer.';
    return 'Okay, there\'s a person in there. Now let\'s make them impossible to ignore.';
  }
  run(){ this.roasted=true; this.analytics.schmuckFix('schmuck_fix_roasted',{slug:this.slug||'home',score:this.score}); }
  cta(kind:string){ this.analytics.schmuckFix('schmuck_fix_cta',{slug:this.slug||'home',kind}); }
}
