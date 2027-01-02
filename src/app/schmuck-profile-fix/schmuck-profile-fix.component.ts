import {Component, OnInit, OnDestroy} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {Title, Meta} from '@angular/platform-browser';
import {AnalyticsService} from '../services/analytics.service';
import {Router} from '@angular/router';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../environments/environment';

/**
 * Schmuck Profile Fix — public SEO funnel (MVP, 2026-12-27).
 * Free client-side score/roast; full AI rewrite reuses the existing
 * authenticated AI Profile backend (free teaser after join, full for paid).
 * One-off PayPal checkout (Joey approved 2026-12-27): server creates an
 * order token, PayPal _xclick with custom=pf_<token>, IPN fulfils the
 * order in isolation — never touches subscription paid state.
 */
export const PROFILE_FIX_PAGES: any = {
  '': {h1:'Your dating profile, but funnier.', kw:'dating bio generator',
    sub:'Paste your bio, get a free score and a sample rewrite written from YOUR words — built for regular-looking people, not models.',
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
export class SchmuckProfileFixComponent implements OnInit, OnDestroy {
  slug=''; page:any=PROFILE_FIX_PAGES['']; text=''; roasted=false;
  checkoutEnabled=(environment as any).schmuckFixCheckoutEnabled===true;
  price='9.99';
  slugs=Object.keys(PROFILE_FIX_PAGES).filter(s=>s);
  paying=false; payError=''; orderStatus=''; result:any=null; resultRaw='';
  sample=''; sampleLoading=false; sampleError=''; sampleSource='';
  constructor(private route:ActivatedRoute, private title:Title, private meta:Meta, private analytics:AnalyticsService, private http:HttpClient, private router:Router){}
  ngOnInit(){
    if (typeof document !== 'undefined') document.body.classList.add('standalone-page');
    this.route.paramMap.subscribe(p=>{
      this.slug=p.get('slug')||'';
      if(this.slug && !PROFILE_FIX_PAGES[this.slug]){ this.router.navigate(['/404']); return; }
      this.page=PROFILE_FIX_PAGES[this.slug]||PROFILE_FIX_PAGES[''];
      this.title.setTitle(this.page.h1+' | Schmuck Profile Fix');
      this.meta.updateTag({name:'description',content:this.page.sub+' Free score + roast. Full AI rewrite $'+this.price+' one-off or free sample with Ugly Schmucks membership.'});
      const url='https://www.uglyschmucks.com/profile-fix'+(this.slug?'/'+this.slug:'');
      this.meta.updateTag({property:'og:title',content:this.page.h1});this.meta.updateTag({property:'og:description',content:this.page.sub});this.meta.updateTag({property:'og:url',content:url});
      this.meta.updateTag({property:'og:type',content:'website'});
      this.meta.updateTag({property:'og:image',content:'https://www.uglyschmucks.com/assets/img/ugly-schmucks-og.jpg'});
      this.meta.updateTag({name:'twitter:card',content:'summary_large_image'});
      this.meta.updateTag({name:'twitter:image',content:'https://www.uglyschmucks.com/assets/img/ugly-schmucks-og.jpg'});
      let ld=document.getElementById('pf-jsonld'); if(!ld){ld=document.createElement('script');ld.id='pf-jsonld';(ld as any).type='application/ld+json';document.head.appendChild(ld);}
      ld.textContent=JSON.stringify({'@context':'https://schema.org','@graph':[
        {'@type':'WebApplication',name:'Schmuck Profile Fix',url:url,applicationCategory:'LifestyleApplication',offers:{'@type':'Offer',price:this.price,priceCurrency:'USD'}},
        {'@type':'FAQPage',mainEntity:[
          {'@type':'Question',name:'Is the dating bio score free?',acceptedAnswer:{'@type':'Answer',text:'Yes. Paste your bio for a free score, roast and sample rewrite. The full fix is $'+this.price+' one-off or included with membership.'}},
          {'@type':'Question',name:'Does it work for Tinder, Bumble and Hinge?',acceptedAnswer:{'@type':'Answer',text:'Yes, bios for Tinder/Bumble and prompt answers tuned for Hinge.'}},
          {'@type':'Question',name:'Is it a subscription?',acceptedAnswer:{'@type':'Answer',text:'No, one-time PayPal payment, no recurring charges.'}}]}]});
      let link=document.querySelector('link[rel=canonical]') as HTMLLinkElement; if(!link){link=document.createElement('link');link.rel='canonical';document.head.appendChild(link);} link.href=url;
      this.analytics.schmuckFix('schmuck_fix_viewed',{slug:this.slug||'home'});
      const q=new URLSearchParams(window.location.search);
      const token=q.get('order')||localStorage.getItem('pf_order')||'';
      if(token) this.pollOrder(token,0);
    });
  }
  ngOnDestroy(){
    if (typeof document !== 'undefined') document.body.classList.remove('standalone-page');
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
  onTextChange(){ this.roasted=false; this.sample=''; this.sampleError=''; this.sampleSource=''; }
  run(){
    if(!this.text || this.text.trim().length<10){ this.sampleError='Paste a bit more first — a sentence or two about you.'; this.roasted=true; return; }
    this.roasted=true; this.sample=''; this.sampleError=''; this.sampleLoading=true;
    this.analytics.schmuckFix('schmuck_fix_roasted',{slug:this.slug||'home',score:this.score});
    // Personalized AI teaser from the visitor's own text (was: static page.fix).
    this.http.post<any>(environment.apiUrl+'/profile-fix/teaser',{text:this.text}).subscribe(r=>{
      this.sampleLoading=false;
      if(r && r.sample){ this.sample=r.sample; this.sampleSource='ai'; }
      else { this.sample=this.instantSample(); this.sampleSource='instant'; }
      this.analytics.schmuckFix('schmuck_fix_sample',{slug:this.slug||'home',entry_point:this.sampleSource});
    },err=>{
      this.sampleLoading=false;
      if(err && err.status===400 && err.error && err.error.error){ this.sampleError=err.error.error; }
      else { this.sample=this.instantSample(); this.sampleSource='instant'; }
      this.analytics.schmuckFix('schmuck_fix_sample',{slug:this.slug||'home',entry_point:this.sampleSource||'error'});
    });
  }
  /** Instant fallback sample built from the visitor's own words — never the
   *  static example. Pulls their real interests/details into a hook. */
  instantSample():string{
    const t=(this.text||'').trim();
    const topics:[RegExp,string,string][]=[
      [/\bdog|puppy\b/i,'dog person','What does your dog think of your dating choices?'],
      [/\bcat\b/i,'cat staff','Does your cat approve of visitors, or is that a whole process?'],
      [/coffee/i,'coffee-powered','What is your usual coffee order — no judgement, some judgement?'],
      [/taco|pizza|burger|food|cook|baking/i,'serious about good food','What is your most controversial food opinion?'],
      [/hike|hiking|trail|outdoors|camping/i,'happiest outside','Best trail you have done lately?'],
      [/travel|trip|flight/i,'always planning the next trip','Where are you going next, and can I steal the itinerary?'],
      [/music|concert|guitar|vinyl/i,'music on constantly','What song is on repeat for you right now?'],
      [/movie|film|netflix|tv show/i,'movie-night loyalist','What film do you quote way too often?'],
      [/book|reading|novel/i,'book in hand','What are you reading right now?'],
      [/gym|run|running|lift|fitness|bjj|jiu/i,'gym regular','Morning workout or evening workout person?'],
      [/game|gaming|board game|trivia/i,'competitive at games','What game are you weirdly good at?'],
      [/dad|father|kid|kids|son|daughter/i,'dad, tiny-boss manager','What is your best dad joke? I will rate it honestly.'],
      [/bald/i,'aerodynamic and unbothered','Team hat or team shiny?'],
      [/introvert|homebody|quiet/i,'low-key by design','Ideal quiet night in: what are we watching?'],
      [/sarcas/i,'fluent in sarcasm','Sarcasm aside, what are you actually into?']];
    const found=topics.filter(x=>x[0].test(t));
    const bits=found.slice(0,2).map(x=>x[1]);
    const hook=found.length?found[0][2]:'What is something small that instantly makes your day better?';
    const first=t.replace(/just ask\.?/i,'').replace(/good vibes\.?/i,'').split(/[.!\n]/)[0].trim();
    const lead=bits.length?bits.join(', ')+'. ':(first&&first.length>12&&first.length<90?first.replace(/\s+/g,' ')+'. ':'Regular person, good conversation. ');
    return lead.charAt(0).toUpperCase()+lead.slice(1)+'Easy first date, no pressure. '+hook;
  }
  cta(kind:string){ this.analytics.schmuckFix('schmuck_fix_cta',{slug:this.slug||'home',kind}); }
  pay(){
    if(this.paying) return;
    if(!this.text || this.text.trim().length<10){ this.payError='Paste your bio above first — that\'s what we rewrite.'; return; }
    this.paying=true; this.payError=''; this.cta('paypal');
    this.analytics.schmuckFix('begin_checkout',{currency:'USD',value:9.99,items:[{item_id:'schmuck-profile-fix',item_name:'Schmuck Profile Fix',price:9.99,quantity:1}]});
    this.http.post<any>(environment.apiUrl+'/profile-fix/orders',{text:this.text}).subscribe(o=>{
      try{localStorage.setItem('pf_order',o.token);}catch(e){}
      const ret='https://www.uglyschmucks.com/profile-fix'+(this.slug?'/'+this.slug:'')+'?order='+o.token;
      const f=document.createElement('form'); f.method='post'; f.action='https://www.paypal.com/cgi-bin/webscr';
      const fields:any={cmd:'_xclick',business:'joeydeluca@hotmail.com',item_name:'Schmuck Profile Fix',
        item_number:'schmuck-profile-fix',amount:this.price,currency_code:'USD',custom:o.custom,
        notify_url:'https://d2vsxmtba5ou2b.cloudfront.net/api/payment/ipn',return:ret,cancel_return:ret,no_shipping:'1'};
      Object.keys(fields).forEach(k=>{const i=document.createElement('input');i.type='hidden';i.name=k;i.value=fields[k];f.appendChild(i);});
      document.body.appendChild(f); f.submit();
    },err=>{ this.paying=false; this.payError=(err&&err.error&&err.error.error)||'Checkout hiccup — try again in a minute.'; });
  }
  pollOrder(token:string,tries:number){
    this.http.get<any>(environment.apiUrl+'/profile-fix/orders/'+token).subscribe(o=>{
      this.orderStatus=o.status;
      if(o.status==='fulfilled'){
        this.resultRaw=o.result||'';
        try{this.result=JSON.parse(o.result);}catch(e){this.result=null;}
        // Purchase tracked server-side from IPN (deduped by txn_id);
        // client firing would double-count.
        this.cta('fulfilled');
      } else if((o.status==='pending'||o.status==='paid') && tries<40){
        setTimeout(()=>this.pollOrder(token,tries+1),3000);
      }
    },()=>{ if(tries<10) setTimeout(()=>this.pollOrder(token,tries+1),3000); });
  }
}
