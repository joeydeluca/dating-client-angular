import {Component, OnInit, OnDestroy} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {Title, Meta} from '@angular/platform-browser';
import {AnalyticsService} from '../services/analytics.service';

/**
 * Poor Schmucks — cheap-date planner. SEO-first, fun, soft funnel.
 * Direct-hosted poorschmucks.com (cutover 2026-12-27); canonical always
 * poorschmucks.com so the uglyschmucks.com copy consolidates there.
 * Sample profiles/testimonials are illustrative and disclosed as such.
 */
export const POOR_PAGES: any = {
  '': {h1:'Cheap date ideas that don\'t feel cheap', kw:'cheap date ideas',
    sub:'Broke but charming? Spin the planner: pick a budget and a vibe, get a full date plan — cost breakdown, timeline, and an opener that never apologizes for your wallet.',
    intro:'If you\'re nervous about <a href="https://poorschmucks.com/dating-when-broke">dating when you\'re broke</a>, remember that a great cheap date is not a sad version of an expensive date. It is a different game: short, playful, and built around doing something together instead of watching each other chew. The plans below all cost less than a downtown parking spot, most take about an hour, and every one gives you something to talk about besides work.',
    tips:['Activity beats dinner: shared doing creates conversation for free.','Cap it at about an hour — leaving wanting more is the whole trick.','Say the plan with confidence. "I know a spot" beats "sorry, it\'s cheap."','Split costs naturally by taking turns, not by itemizing a receipt.']},
  'under-20': {h1:'Date ideas under $20', kw:'date ideas under 20 dollars',
    sub:'Twenty bucks, two people, zero awkward bill moment. Plans that cost less than parking downtown.',
    intro:'Under $20 is the sweet spot for a first or second date: enough for coffee, snacks, or arcade tokens, not enough to create pressure. Every plan here fits a $20 budget for two, with the actual spend broken down so there are no surprises at the till.',
    tips:['Coffee + a walk is the undefeated under-$20 champion.','Bring cash in small bills — it makes splitting painless, and our guide to <a href="https://poorschmucks.com/dating-when-broke">dating when you\'re broke</a> has phrases for agreeing on payment beforehand.','Free-entry museums, markets, and bookstores stretch $20 furthest.','End with a small treat: the last $4 is what they remember.']},
  'first-date-on-a-budget': {h1:'First date on a budget', kw:'first date on a budget',
    sub:'First dates should be short, cheap, and easy to leave. Here\'s how to do all three without looking cheap.',
    intro:'The perfect first date is a screening date: 45–60 minutes, public, cheap, and easy to extend if it clicks or end kindly if it does not. Spending $80 on dinner with a stranger is not generous, it is a hostage situation with appetizers. Start small, escalate only when the chemistry earns it.',
    tips:['Meet there, don\'t pick them up — easier exit for both of you.','Daytime first dates feel safer and cost half as much.','Have a "phase two" ready if it\'s going great: a walk, a bakery, a view.','Judge the conversation, not the venue — a good rule for first dates and for anyone <a href="https://poorschmucks.com/dating-when-broke">dating when they\'re broke</a>.']},
  'dating-when-broke': {h1:'How to Keep Dating When You\'re Broke', kw:'dating when broke',
    title:'Dating When Broke: How to Plan Dates and Talk About Money',
    desc:'Dating when broke is doable when you plan around what you can spend. Find low-cost date ideas, set a simple budget, and learn how to talk about who pays.',
    sub:'Dating when broke gets awkward fast when someone you like suggests an expensive restaurant and you\'re tempted to leave the message unanswered.',
    intro:'You can keep dating when you\'re broke if you set your limit after paying for essentials and pick plans that fit it. Suggest a specific low-cost activity, agree on who pays before you meet, and switch to free dates when your money runs out. Keeping the conversation going doesn\'t require spending money every time you meet.',
    tips:[]},
  'free-date-ideas': {h1:'Free date ideas that actually work', kw:'free date ideas',
    sub:'$0 dates with a plan beat $80 dinners with no conversation. Pick a vibe, get the playbook.',
    intro:'Free dates work when they have structure: a route, a challenge, a small mission. "Wanna hang out?" is not a plan. "Sunset at the lookout, I\'ll bring the thermos, you pick the playlist" is. Every idea here costs literally nothing and still feels like you thought about it — because you did.',
    tips:['Golden hour is free production value. Use it.','Give the date a tiny quest: best photo, weirdest find, top-three list.','Bring one thoughtful thing: a thermos, a blanket, a question game.','Free does not mean last-minute. Planning is the romantic part.']}
};
const PLANS: any = {
  cozy: [
    {name:'Bookstore + coffee swap', emoji:'📚', max:12, mins:60, steps:['Meet at a used bookstore','Each picks a book for the other in 10 minutes','Coffee after — defend your pick'], cost:'$6–12', items:[['Two coffees',9],['Book (optional)',3]], opener:'"I found you a book. If you hate it, I owe you a coffee. If you love it, you owe me a second date."'},
    {name:'Sunset picnic, grocery edition', emoji:'🧺', max:18, mins:75, steps:['Grab baguette, cheese, grapes, sparkling water','Park with a view, arrive 30 min before sunset','Rate the sunset like Olympic judges'], cost:'$12–18', items:[['Groceries',15],['Sparkling water',3]], opener:'"Fancy picnic, grocery-store budget. I even brought the good cheese."'},
    {name:'Bakery crawl', emoji:'🥐', max:14, mins:50, steps:['Pick two bakeries within walking distance','Split one pastry at each','Crown a winner, loser plans date two'], cost:'$8–14', items:[['Pastry #1',6],['Pastry #2',6]], opener:'"Serious question: are you team croissant or team cinnamon roll? Choose wisely."'},
    {name:'Library + hot chocolate', emoji:'☕', max:8, mins:45, steps:['Wander the stacks, find your childhood favorite','Trade recommendations','Hot chocolate on the steps outside'], cost:'$0–8', items:[['Two hot chocolates',7]], opener:'"Show me the book that made you weird. I\'ll show you mine."'}],
  fun: [
    {name:'Arcade + loser buys slushies', emoji:'🕹️', max:16, mins:55, steps:['$10 in quarters, best of five games','Photo booth if there is one','Loser buys slushies, winner picks the flavor'], cost:'$10–16', items:[['Tokens',10],['Slushies',6]], opener:'"Warning: I\'m competitive about air hockey and terrible at claw machines."'},
    {name:'Thrift store outfit challenge', emoji:'👕', max:16, mins:60, steps:['Each gets $8 to build the other an outfit','Try-on fashion show, photos mandatory','Buy only if it is genuinely great'], cost:'$0–16', items:[['Outfit budget x2',16]], opener:'"You have 15 minutes and eight dollars to make me look like a movie star. Go."'},
    {name:'Dollar-store gift swap', emoji:'🎁', max:10, mins:40, steps:['Separate for 10 minutes, $5 each','Buy the most "them" gift you can find','Exchange over sodas, explain your choices'], cost:'$10', items:[['Gifts x2',10]], opener:'"Five dollars, ten minutes, maximum thoughtfulness. This is my Super Bowl."'},
    {name:'Mini-golf grudge match', emoji:'⛳', max:20, mins:60, steps:['Twilight rates if you can','Loser of each hole tells a story','Final hole decides who texts first'], cost:'$14–20', items:[['Two rounds',18]], opener:'"I should warn you, my mini-golf handicap is emotional."'}],
  outdoors: [
    {name:'Trail + thermos', emoji:'🌲', max:5, mins:60, steps:['Easy 45-minute loop trail','Thermos of coffee or cocoa','One bench with a view, phones away'], cost:'$0–5', items:[['Thermos refills',4]], opener:'"I know a trail with a bench that has main-character energy. Coffee\'s on me."'},
    {name:'Farmers market taste test', emoji:'🍓', max:14, mins:60, steps:['Wander the market, sample everything','Each picks one weird sample to try','Split a pastry at the end'], cost:'$5–14', items:[['Pastry to split',6],['Fruit haul',6]], opener:'"Market rules: we have to try the weirdest sample we find. No backing out."'},
    {name:'Photo scavenger hunt', emoji:'📸', max:0, mins:50, steps:['Five prompts: best door, worst statue, tiny art, golden light, us','Race or collaborate — your call','Loser buys the next coffee'], cost:'$0', items:[['Absolutely nothing',0]], opener:'"I made us a scavenger hunt. First prompt is already rigged in your favor."'},
    {name:'Stargazing + blanket', emoji:'✨', max:6, mins:70, steps:['Dark park or rooftop, blanket down','Free constellation app, find three','Hot drinks, big questions, no rush'], cost:'$0–6', items:[['Hot drinks',6]], opener:'"Forecast says clear skies and I know a spot. Bring a layer, I\'ll bring the stars."'}]
};
const BROKE_PLANS: any = {
  cozy: [
    {name:'Three-object show and tell', emoji:'📦', max:0, mins:45, steps:['Meet at a public library seating area or another indoor public place','Each of you brings three small things from home, or photos of them','Explain why you own each one'], cost:'estimated $0', items:[['Three objects from home',0]], opener:'"I\'d like to hear the rest of that terrible apartment story. Want to meet at the library on Sunday? We each bring three random things from home and explain them."'},
    {name:'Two-home movie and snack night', emoji:'🎬', max:0, mins:90, steps:['Pick a short film or a few episodes you can both already watch','Start at the same time on a video call','Eat whatever snacks are in your own kitchen'], cost:'estimated $0', items:[['Snacks from home',0]], opener:'"I\'m trying to spend less right now, but I still want to see you. Want to do a movie from our own couches on Friday and call during it?"'},
    {name:'Cook-along from separate kitchens', emoji:'🍳', max:12, mins:60, steps:['Choose a simple recipe, like pancakes or fried rice','Each make it at home while you are on a video call','Compare the results on camera'], cost:'estimated $0–12', items:[['Missing ingredients',8]], opener:'"Want to cook the same simple recipe tonight from our own kitchens and compare notes on camera?"'},
    {name:'Counter-service dumpling or taco order', emoji:'🥟', max:15, mins:60, steps:['Find a casual counter-service place and check the menu online first','Start with one shareable order that fits the budget','Pay at the counter'], cost:'estimated $8–15', items:[['Shareable order',12]], opener:'"It\'s a counter-order place, so we can each grab what we want. Want to share dumplings?"'}],
  fun: [
    {name:'Library board game afternoon', emoji:'🎲', max:0, mins:60, steps:['Check whether the library lends games or hosts a session','Choose a game neither of you has played','Learn the rules together'], cost:'estimated $0', items:[['Library games',0]], opener:'"Want to meet at the library on Sunday and learn a board game neither of us has played?"'},
    {name:'Grocery store snack challenge', emoji:'🛒', max:10, mins:60, steps:['Agree on a spending limit before you go','Each buy a small, unfamiliar snack','Meet nearby, try each other\'s picks, and rate them'], cost:'estimated $4–10', items:[['Two unfamiliar snacks',8]], opener:'"Want to each pick a weird grocery-store snack under a set limit and rate them on a bench?"'},
    {name:'Counter-service dumpling or taco order', emoji:'🥟', max:15, mins:60, steps:['Find a casual counter-service place and check the menu online first','Start with one shareable order that fits the budget','Pay at the counter'], cost:'estimated $8–15', items:[['Shareable order',12]], opener:'"It\'s a counter-order place, so we can each grab what we want. Want to share dumplings?"'},
    {name:'Local amateur sports game', emoji:'🏅', max:10, mins:60, steps:['Look for a community league or college game with free or low-cost admission','Pick teams to root for when you arrive','Stay for about an hour'], cost:'estimated $0–10', items:[['Admission',6]], opener:'"There\'s a community game this weekend. Want to pick teams when we get there, even if neither of us knows the rules?"'}],
  outdoors: [
    {name:'Community garden or public greenhouse visit', emoji:'🌱', max:0, mins:60, steps:['Look up the hours and admission fees first','Walk the garden or greenhouse together','Each pick a plant you would want at home and defend the choice'], cost:'estimated $0', items:[['Garden visit',0]], opener:'"You said you can\'t keep a houseplant alive. Want to visit the community garden on Saturday and pick out a plant that might actually survive?"'},
    {name:'Local amateur sports game', emoji:'🏅', max:10, mins:60, steps:['Look for a community league or college game with free or low-cost admission','Pick teams to root for when you arrive','Stay for about an hour'], cost:'estimated $0–10', items:[['Admission',6]], opener:'"There\'s a community game this weekend. Want to pick teams when we get there, even if neither of us knows the rules?"'},
    {name:'Grocery store snack challenge', emoji:'🛒', max:10, mins:60, steps:['Agree on a spending limit before you go','Each buy a small, unfamiliar snack','Meet on a bench nearby if the weather allows'], cost:'estimated $4–10', items:[['Two unfamiliar snacks',8]], opener:'"Want to each pick a weird grocery-store snack under a set limit and rate them on a bench?"'},
    {name:'Three-object show and tell', emoji:'📦', max:0, mins:45, steps:['Meet at a public library seating area or another indoor public place','Each of you brings three small things from home, or photos of them','Explain why you own each one'], cost:'estimated $0', items:[['Three objects from home',0]], opener:'"I\'d like to hear the rest of that terrible apartment story. Want to meet at the library on Sunday? We each bring three random things from home and explain them."'}]
};
const FAQS = [
  {q:'Are cheap dates a turn-off?', a:'Only when they feel apologetic. A planned, playful $15 date reads as confident and thoughtful; a vague "wanna hang out" reads as low effort at any price. Say the plan like you chose it — because you did.'},
  {q:'Who pays on a cheap date?', a:'Whoever suggested it can cover the small stuff, or split naturally by taking turns: you get coffee, they get pastries. At these prices the goal is zero awkwardness, not accounting.'},
  {q:'What is the best first date under $20?', a:'Coffee plus a walk, or a bookstore swap. Short, public, easy to extend if it clicks, easy to end kindly if it does not — and the activity gives you things to talk about.'},
  {q:'How do I suggest a cheap date without sounding cheap?', a:'Lead with the fun, not the price: "Arcade, loser buys slushies — you in?" beats "I can\'t afford dinner." Confidence is the whole presentation.'}
];
const BROKE_FAQS = [
  {q:'Is it okay to date while unemployed or between jobs?', a:'Yes, as long as your dates fit within what you can afford after covering essentials. You can say you\'re between jobs without going into detail. You can keep most dates free until your income is steadier.'},
  {q:'Should I pay for a dating app subscription if I can\'t afford much?', a:'Start with the free features and see whether they\'re helping you meet people. A subscription comes out of the same money as the dates themselves, so count it in your dating budget. Check renewal terms before starting a trial, and skip paid upgrades if they\'d make you cut into money for rent, groceries, or bills.'},
  {q:'What should I do if a free date suddenly turns into a paid one?', a:'You can suggest sticking with the original plan or doing something else that costs nothing. For example: "I\'m still having a great time. Let\'s keep talking here, or we can grab food another day." If the other person really wants to go, they can go ahead separately; don\'t feel obliged to follow if you can\'t afford it.'},
  {q:'Can I let my date pay for me if they earn more?', a:'Yes, if they offer freely and you\'re both comfortable with it. Say thank you, and suggest a free or low-cost way for you to contribute, like planning the next date. Let them know your usual budget too, so they don\'t assume you can match their spending later.'},
  {q:'Should I put my budget in my dating profile?', a:'You don\'t need to share numbers. A line like "Always up for a board game night or a community event" tells people what kind of dates you enjoy. If you want to be more direct, add "I prefer low-key dates over big nights out."'},
  {q:'When is it better to take a break from dating to save money?', a:'Consider pausing paid dates if you can\'t cover essentials, if you\'re borrowing to go out, or if worrying about money is making dates miserable. A break can mean only free dates, or no dating at all for a while. If you\'re already seeing someone, tell them what\'s going on and whether you\'d still like to keep in touch.'}
];

@Component({selector:'poor-schmucks',templateUrl:'./poor-schmucks.component.html',styleUrls:['./poor-schmucks.component.css']})
export class PoorSchmucksComponent implements OnInit, OnDestroy {
  slug=''; page:any=POOR_PAGES['']; faqs=FAQS; allPlans=[].concat(PLANS.cozy,PLANS.fun,PLANS.outdoors);
  budget=20; vibe='cozy'; planned=false; plan:any=null; copied=false; openerCopied=false; spins=0;
  slugs=Object.keys(POOR_PAGES).filter(s=>s);
  samples=[
    {name:'Sam', age:44, city:'Denver', photo:'assets/img/sample-profiles/sample-2.jpg', tag:'Bald, bold, house-trained. Arcade undefeated.'},
    {name:'Megan', age:38, city:'Columbus', photo:'assets/img/sample-profiles/sample-1.jpg', tag:'Great cook. Questionable dancer. Picnic enthusiast.'},
    {name:'Greg', age:52, city:'Nashville', photo:'assets/img/sample-profiles/sample-6.jpg', tag:'Dad jokes, professionally delivered. Coffee first.'},
    {name:'Grace', age:34, city:'Seattle', photo:'assets/img/sample-profiles/sample-7.jpg', tag:'Noodle critic. Hiking novice. Trail dates > dinners.'}];
  examples=[
    {text:'"$14 bookstore date. She picked me a terrible sci-fi novel, I defended it for an hour, second date booked itself."'},
    {text:'"Thrift-store challenge. He came out in a velvet blazer and I have never laughed that hard for $8."'},
    {text:'"Sunset picnic, grocery edition. The cheese was good. The company was better. Total damage: $16."'}];
  isPoorHost = typeof window!=='undefined' && /(^|\.)poorschmucks\.com$/.test(window.location.hostname);
  get isBrokeGuide(){ return this.slug==='dating-when-broke'; }
  get joinUrl(){ return 'https://www.uglyschmucks.com/?utm_source=poor_schmucks&utm_medium=funnel&utm_campaign='+(this.slug||'home'); }
  get homeLink(){ return this.isPoorHost ? '/' : '/poor-schmucks'; }
  slugLink(s:string){ return this.isPoorHost ? '/'+s : '/poor-schmucks/'+s; }
  slugTitle(s:string){ return POOR_PAGES[s].h1; }
  canonicalUrl(){ return 'https://poorschmucks.com'+(this.slug?'/'+this.slug:''); }
  get savings(){ return this.plan ? Math.max(0, 80 - this.plan.max) : 0; }
  get charm(){ return this.plan ? Math.min(99, 82 + this.spins*3 + (this.budget<=20?8:0)) : 0; }
  constructor(private route:ActivatedRoute, private title:Title, private meta:Meta, private analytics:AnalyticsService){}
  ngOnInit(){
    if (typeof document !== 'undefined') document.body.classList.add('standalone-page');
    this.route.paramMap.subscribe(p=>{
      this.slug=p.get('slug')||this.route.snapshot.data['slug']||''; this.page=POOR_PAGES[this.slug]||POOR_PAGES[''];
      this.faqs=this.isBrokeGuide?BROKE_FAQS:FAQS;
      this.allPlans=this.isBrokeGuide?this.uniquePlans(BROKE_PLANS):[].concat(PLANS.cozy,PLANS.fun,PLANS.outdoors);
      this.planned=false; this.plan=null; this.budget=20; this.vibe='cozy';
      if(this.slug==='under-20') this.budget=20;
      if(this.slug==='free-date-ideas') this.budget=0;
      const pageTitle=this.page.title|| (this.page.h1+' | Poor Schmucks');
      const pageDesc=this.page.desc|| (this.page.sub+' Free instant cheap-date planner by Ugly Schmucks.');
      this.title.setTitle(pageTitle);
      this.meta.updateTag({name:'description',content:pageDesc});
      const url=this.canonicalUrl();
      const ogImg='https://poorschmucks.com/assets/img/poor-schmucks-og.jpg';
      this.meta.updateTag({property:'og:title',content:pageTitle});this.meta.updateTag({property:'og:description',content:pageDesc});this.meta.updateTag({property:'og:url',content:url});this.meta.updateTag({property:'og:type',content:this.isBrokeGuide?'article':'website'});this.meta.updateTag({property:'og:site_name',content:'Poor Schmucks'});this.meta.updateTag({property:'og:image',content:ogImg});
      this.meta.updateTag({name:'twitter:card',content:'summary_large_image'});this.meta.updateTag({name:'twitter:title',content:pageTitle});this.meta.updateTag({name:'twitter:description',content:pageDesc});this.meta.updateTag({name:'twitter:image',content:ogImg});
      const uglyLd=document.getElementById('ugly-jsonld'); if(uglyLd) uglyLd.remove();
      let link=document.querySelector('link[rel=canonical]') as HTMLLinkElement; if(!link){link=document.createElement('link');link.rel='canonical';document.head.appendChild(link);} link.href=url;
      let ld=document.getElementById('poor-jsonld'); if(!ld){ld=document.createElement('script');ld.id='poor-jsonld';(ld as HTMLScriptElement).type='application/ld+json';document.head.appendChild(ld);}
      ld.textContent=JSON.stringify(this.isBrokeGuide?this.brokeJsonLd(url, pageDesc):{'@context':'https://schema.org','@graph':[
        {'@type':'WebApplication',name:'Poor Schmucks Cheap Date Planner',url:url,applicationCategory:'LifestyleApplication',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}},
        {'@type':'FAQPage',mainEntity:FAQS.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))}]});
      this.analytics.schmuckFix('poor_schmucks_viewed',{slug:this.slug||'home',host:window.location.hostname});
    });
  }
  ngOnDestroy(){
    if (typeof document !== 'undefined') document.body.classList.remove('standalone-page');
  }
  uniquePlans(groups:any){
    const seen:any={}; const out:any[]=[];
    [].concat(groups.cozy,groups.fun,groups.outdoors).forEach((p:any)=>{ if(!seen[p.name]){ seen[p.name]=1; out.push(p); } });
    return out;
  }
  brokeJsonLd(url:string, desc:string){
    return {'@context':'https://schema.org','@graph':[
      {'@type':'Organization','@id':'https://www.uglyschmucks.com/#organization',name:'Ugly Schmucks',url:'https://www.uglyschmucks.com/'},
      {'@type':'Organization','@id':'https://poorschmucks.com/#organization',name:'Poor Schmucks',alternateName:'Poor Schmucks by Ugly Schmucks',url:'https://poorschmucks.com/',parentOrganization:{'@id':'https://www.uglyschmucks.com/#organization'}},
      {'@type':'Article','@id':url+'#article',headline:this.page.h1,description:desc,mainEntityOfPage:{'@type':'WebPage','@id':url},url:url,image:'https://poorschmucks.com/assets/img/poor-schmucks-og.jpg',author:{'@id':'https://poorschmucks.com/#organization'},publisher:{'@id':'https://poorschmucks.com/#organization'},inLanguage:'en'},
      {'@type':'WebApplication','@id':url+'#planner',name:'Poor Schmucks Cheap Date Planner',url:url,applicationCategory:'LifestyleApplication',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}},
      {'@type':'FAQPage','@id':url+'#faq',mainEntity:BROKE_FAQS.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))}
    ]};
  }
  setBudget(b:number){ this.budget=b; }
  run(){
    const cap=Math.max(this.budget,0);
    const groups=this.isBrokeGuide?BROKE_PLANS:PLANS;
    const pool=this.isBrokeGuide?this.allPlans:[].concat(PLANS.cozy,PLANS.fun,PLANS.outdoors);
    let options=(groups[this.vibe]||groups.cozy).filter((x:any)=>x.max<=cap);
    if(!options.length) options=pool.filter((x:any)=>x.max<=cap);
    if(!options.length) options=groups[this.vibe]||groups.cozy;
    let next=options[Math.floor(Math.random()*options.length)];
    if(this.plan && options.length>1){ let guard=0; while(next.name===this.plan.name && guard++<8) next=options[Math.floor(Math.random()*options.length)]; }
    this.plan=next; this.planned=true; this.copied=false; this.openerCopied=false; this.spins++;
    this.analytics.schmuckFix('poor_schmucks_planned',{slug:this.slug||'home',host:window.location.hostname,budget:this.budget,vibe:this.vibe,plan:this.plan.name,spins:this.spins});
  }
  copyText(text:string, done:()=>void){
    const fallback=()=>{ const ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.focus(); ta.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch(e){} document.body.removeChild(ta); if(ok) done(); };
    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(done).catch(fallback); }
    else fallback();
  }
  copyOpener(){
    this.copyText(this.plan.opener.replace(/^"|"$/g,''), ()=>{
      this.openerCopied=true;
      this.analytics.schmuckFix('poor_schmucks_share',{slug:this.slug||'home',host:window.location.hostname,kind:'opener'});
    });
  }
  share(){
    const text='My $'+this.budget+' date plan: '+this.plan.name+' — '+this.plan.cost+'. Get yours free: '+this.canonicalUrl()+'?utm_source=share&utm_medium=social&utm_campaign=poor_schmucks';
    const done=()=>this.analytics.schmuckFix('poor_schmucks_share',{slug:this.slug||'home',host:window.location.hostname,kind:'plan'});
    if((navigator as any).share){ (navigator as any).share({text}).then(done).catch(()=>{}); }
    else this.copyText(text, ()=>{ this.copied=true; done(); });
  }
  cta(kind:string){ this.analytics.schmuckFix('poor_schmucks_cta',{slug:this.slug||'home',host:window.location.hostname,kind}); }
}
