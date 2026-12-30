import {Component, OnInit, OnDestroy} from '@angular/core';
import {Title, Meta} from '@angular/platform-browser';
import {AnalyticsService} from '../services/analytics.service';

/**
 * Dating Sunday Reset — free seasonal funnel tool.
 * Dating Sunday = first Sunday of January, the dating apps' busiest day
 * (Hinge/Tinder company figures: likes +31%, messages +25% vs average
 * Sunday). Peak season runs to Valentine's Day. This page gives a
 * 20-minute profile reset checklist + first-message builder, then funnels
 * to free join (UTM-attributed) and Profile Fix. No AI calls, no cost,
 * nothing stored: templates run entirely in the browser.
 */
const FAQS = [
  {q:'What is Dating Sunday?', a:'Dating Sunday is the first Sunday of January. Dating apps call it their busiest day of the year, because people come home from the holidays, make resolutions, and open the apps again. Hinge has reported about 31% more likes and 25% more messages than an average Sunday, and Tinder has reported roughly 10-22% more messages. Those are the apps\' own numbers, so treat them as company figures, not independent research.'},
  {q:'When is Dating Sunday in 2027?', a:'Sunday, January 3, 2027. Activity tends to peak in the evening, around 7-9 p.m. local time in the US and Canada. The busy stretch does not end that night: peak dating season runs from early January through Valentine\'s Day.'},
  {q:'How do I get ready in 20 minutes?', a:'Spend 4 minutes on photos (recent, clear face first, no group-photo guessing game), 4 on a three-line bio, 4 on one prompt someone can actually reply to, 4 on saying plainly what you are looking for, and 4 widening one filter a notch. Then be on in the evening and reply while conversations are warm.'},
  {q:'What should my first message say?', a:'Comment on something specific in their profile, in one or two lines, and end with a question that is easy to answer. "Hey" gives them nothing to work with. A specific observation plus an easy question is the whole formula. The builder above writes three versions for you.'},
  {q:'Do I need to pay for a dating app in January?', a:'No. Start free, see if anyone real is actually there, and only pay once a conversation is worth continuing. On Ugly Schmucks joining is free, your first intro is free, and you only pay to keep a conversation going.'}
];

const OPENERS: any = {
  dog: {
    warm: ['Your dog has better photos than most people on here. What is their name, and are they the boss of the house?', 'Okay, the dog photo worked. Is that a daily-walk dog or a couch-supervisor dog?', 'Important question: does your dog approve of your matches, or do you have to bribe them with treats?'],
    funny: ['I am mostly here because your dog looks like they give great advice. Do they?', 'Your dog is clearly the main character. What is my role in this household, snack provider?', 'On a scale of 1 to zoomies, how much energy am I signing up for?'],
    bold: ['Your dog already likes me, I can tell. Coffee this week so they can confirm it in person?', 'Skip the small talk: best dog-friendly coffee spot near you, and when are we going?', 'I will bring treats for the dog and decent conversation for you. Fair trade?']
  },
  travel: {
    warm: ['That trip photo looks like a story. Where was it, and would you go back?', 'You look happiest in the travel photo. What is the best place you have been so far?', 'Travel question: one place you would return to tomorrow, no thinking allowed. Where?'],
    funny: ['Your travel photos are making my couch jealous. Where should it be jealous of most?', 'I need the unfiltered version of that trip. What went wrong that never made the photo?', 'Are you a planned-itinerary traveller or a wander-and-find-snacks traveller? This matters.'],
    bold: ['Best trip you have taken, worst travel story, coffee is on me while you tell both. When?', 'If we could teleport to one of your photo spots this weekend, which one are you picking?', 'I am a great travel buddy: snacks, playlists, zero airport drama. Test me on a day trip?']
  },
  food: {
    warm: ['Your food photos are dangerous. What is the one dish you would drive across town for?', 'Okay, serious question: best cheap eat near you that nobody talks about?', 'You clearly know food. What is your comfort meal when the week has been a lot?'],
    funny: ['I trust your taste already, which is rare. What is the most overrated restaurant in town?', 'Your profile made me hungry, so you owe me a recommendation. Best taco, go.', 'Are you team breakfast-for-dinner? Answer carefully, this is a compatibility test.'],
    bold: ['You pick the spot, I will be there hungry and on time. What night works?', 'Cheap date challenge: best meal under $20 for two. I have ideas if you are brave.', 'Cook-off or restaurant crawl? Pick one and a day, I will handle the rest.']
  },
  outdoors: {
    warm: ['That trail photo looks peaceful. Is that a regular spot or a one-time adventure?', 'You seem like an outdoors person for real, not just for photos. Favourite easy trail near you?', 'Sunrise hike or sunset walk? I am trying to figure out your schedule and your soul.'],
    funny: ['Your hiking photos vs my current fitness: be honest, am I surviving that trail?', 'I will bring the thermos if you bring the route. What is the best short trail around here?', 'Are we talking gentle nature walk or suffering-with-a-view? Both fine, just need to dress right.'],
    bold: ['Walk this weekend? I know a loop with a good bench and I will bring coffee.', 'Pick a trail under an hour and a morning. I will show up with snacks and questions.', 'First date idea: farmers market, sample everything, split a pastry. You in?']
  },
  book: {
    warm: ['Your book taste tells me a lot. What was the last one you could not put down?', 'Okay, the bookshelf photo. Which of those would you hand a stranger first?', 'What are you reading right now, and is it actually good or just good-looking?'],
    funny: ['I judge people by their bookshelf and yours passed. What is the weirdest book on it?', 'Bookstore date: we each pick a book for the other in 10 minutes. Loser buys coffee. Deal?', 'What book made you weird? I will trade you mine.'],
    bold: ['Used bookstore, 10 minutes, pick me a book. If I hate it, coffee is on me. When?', 'Tell me your favourite book over coffee and I will tell you if we are compatible.', 'I need a recommendation and a reason to leave the house. Solve both this week?']
  },
  funny: {
    warm: ['Your prompt actually made me laugh, which is rare here. Is that your real sense of humour or your profile voice?', 'Okay, that answer earned a message. What is the story behind it?', 'You seem fun in a normal-person way. What does a good weekend look like for you?'],
    funny: ['Your prompt set a high bar. I am responding under pressure, please grade kindly.', 'I was going to open with something clever but your profile already won. Rematch over coffee?', 'On a scale of dad joke to unhinged, where does your humour actually live?'],
    bold: ['Funny profile, zero small talk: coffee or a walk this week?', 'You are clearly the fun one. Prove it in person, cheap date, my treat.', 'Skip twenty messages. One hour, public place, see if the banter survives real life?']
  }
};

@Component({selector:'dating-sunday',templateUrl:'./dating-sunday.component.html',styleUrls:['./dating-sunday.component.css']})
export class DatingSundayComponent implements OnInit, OnDestroy {
  faqs = FAQS;
  checks = [
    {id:'photos', mins:'0-4 min', title:'Photos: recent and clearly you', detail:'First photo: clear face, good light, just you. Delete anything over a year old or where a friend could be mistaken for you.', done:false},
    {id:'bio', mins:'4-8 min', title:'Bio: three lines, no novel', detail:'Line 1: something you did this month. Line 2: what you are looking for. Line 3: one thing a stranger can ask you about.', done:false},
    {id:'prompt', mins:'8-12 min', title:'One prompt people can reply to', detail:'Pick your weakest answer and rewrite it so replying is easy. Specific beats clever. "Best cheap taco in town?" beats "I love food."', done:false},
    {id:'intent', mins:'12-16 min', title:'Say what you want, plainly', detail:'One honest sentence. Serious, casual, not sure yet: all fine. Vague is the only bad answer, it wastes everyone\'s January.', done:false},
    {id:'filters', mins:'16-20 min', title:'Widen one filter a notch', detail:'Five more miles or two more years, one notch only. Peak season means more people, do not filter them all out before hello.', done:false}
  ];
  signal = 'dog';
  tone = 'warm';
  openers: string[] = [];
  generated = false;
  copiedIdx = -1;
  copiedShare = false;
  signals = [
    {id:'dog', label:'🐶 A dog', hint:'pet in photos'},
    {id:'travel', label:'✈️ Travel', hint:'trip photos'},
    {id:'food', label:'🌮 Food', hint:'foodie profile'},
    {id:'outdoors', label:'🌲 Outdoors', hint:'trails, nature'},
    {id:'book', label:'📚 Books', hint:'reader energy'},
    {id:'funny', label:'😂 Funny prompt', hint:'made you laugh'}
  ];
  tones = [
    {id:'warm', label:'Warm', hint:'friendly, safe'},
    {id:'funny', label:'Funny', hint:'a little playful'},
    {id:'bold', label:'Bold', hint:'asks them out'}
  ];

  constructor(private title:Title, private meta:Meta, private analytics:AnalyticsService){}

  get doneCount(){ return this.checks.filter(c=>c.done).length; }
  get readiness(){ return Math.round(this.doneCount / this.checks.length * 100); }
  get readinessLabel(){
    if (this.readiness === 100) return 'Dating Sunday ready. Be on around 7-9 p.m. and reply while it is warm.';
    if (this.readiness >= 60) return 'Almost there. Finish the list, it takes minutes, not hours.';
    if (this.readiness > 0) return 'Good start. Twenty minutes total, that is the whole job.';
    return 'Tick each step as you do it. Twenty minutes, then you are done.';
  }

  /** Next Dating Sunday (first Sunday of January), 9 p.m. local. */
  datingSunday(): Date {
    const now = new Date();
    for (let y = now.getFullYear(); y <= now.getFullYear() + 1; y++) {
      const jan1 = new Date(y, 0, 1);
      const offset = (7 - jan1.getDay()) % 7;
      const ds = new Date(y, 0, 1 + offset, 21, 0, 0);
      // Keep showing this year's date through Valentine's Day (peak season).
      const seasonEnd = new Date(y, 1, 14, 23, 59, 59);
      if (now <= seasonEnd) return ds;
    }
    return new Date(now.getFullYear() + 1, 0, 3, 21, 0, 0);
  }
  get dsLabel(){
    return this.datingSunday().toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'});
  }
  get daysTo(){
    const ms = this.datingSunday().getTime() - Date.now();
    return Math.max(0, Math.ceil(ms / 86400000));
  }
  get countdownLabel(){
    const d = this.daysTo;
    if (d === 0) return 'That is today. Peak time is tonight, around 7-9 p.m.';
    if (d === 1) return 'That is tomorrow. Do the 20-minute reset tonight.';
    return 'That is in ' + d + ' days. Peak season runs through Valentine\'s Day.';
  }

  get joinUrl(){ return '/?utm_source=dating_sunday&utm_medium=funnel&utm_campaign=reset'; }
  get fixUrl(){ return '/profile-fix?utm_source=dating_sunday&utm_medium=funnel&utm_campaign=profile_fix'; }
  get poorUrl(){ return '/poor-schmucks?utm_source=dating_sunday&utm_medium=funnel&utm_campaign=cheap_date'; }

  ngOnInit(){
    if (typeof document !== 'undefined') document.body.classList.add('standalone-page');
    const title = 'Dating Sunday 2027: 20-Minute Profile Reset + First Messages | Ugly Schmucks';
    const desc = 'Dating Sunday is January 3, 2027, the busiest day on dating apps. Do the free 20-minute profile reset, grab a first message that gets replies, and join free.';
    const url = 'https://www.uglyschmucks.com/dating-sunday';
    this.title.setTitle(title);
    this.meta.updateTag({name:'description', content:desc});
    this.meta.updateTag({property:'og:title', content:title});
    this.meta.updateTag({property:'og:description', content:desc});
    this.meta.updateTag({property:'og:url', content:url});
    this.meta.updateTag({property:'og:type', content:'website'});
    this.meta.updateTag({property:'og:site_name', content:'Ugly Schmucks'});
    this.meta.updateTag({name:'twitter:card', content:'summary'});
    this.meta.updateTag({name:'twitter:title', content:title});
    this.meta.updateTag({name:'twitter:description', content:desc});
    let link = document.querySelector('link[rel=canonical]') as HTMLLinkElement;
    if (!link){ link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = url;
    let ld = document.getElementById('dating-sunday-jsonld');
    if (!ld){ ld = document.createElement('script'); ld.id = 'dating-sunday-jsonld'; (ld as HTMLScriptElement).type = 'application/ld+json'; document.head.appendChild(ld); }
    ld.textContent = JSON.stringify({'@context':'https://schema.org','@graph':[
      {'@type':'WebApplication', name:'Dating Sunday Reset', url:url, applicationCategory:'LifestyleApplication', offers:{'@type':'Offer', price:'0', priceCurrency:'USD'}},
      {'@type':'FAQPage', mainEntity:FAQS.map(f=>({'@type':'Question', name:f.q, acceptedAnswer:{'@type':'Answer', text:f.a}}))}
    ]});
    this.analytics.schmuckFix('dating_sunday_viewed', {days_to:this.daysTo});
  }
  ngOnDestroy(){
    if (typeof document !== 'undefined') document.body.classList.remove('standalone-page');
  }

  toggle(c:any){
    c.done = !c.done;
    this.analytics.schmuckFix('dating_sunday_checklist', {step:c.id, done:c.done, readiness:this.readiness});
  }
  generate(){
    this.openers = (OPENERS[this.signal] || OPENERS.dog)[this.tone] || [];
    this.generated = true;
    this.copiedIdx = -1;
    this.analytics.schmuckFix('dating_sunday_opener_generated', {signal:this.signal, tone:this.tone, readiness:this.readiness});
  }
  copyOpener(i:number){
    if (navigator.clipboard) navigator.clipboard.writeText(this.openers[i]);
    this.copiedIdx = i;
    this.analytics.schmuckFix('dating_sunday_opener_copied', {signal:this.signal, tone:this.tone, index:i});
  }
  share(){
    const text = 'Dating Sunday is ' + this.dsLabel + ', the busiest day on dating apps. I did the free 20-minute profile reset (' + this.readiness + '% ready): https://www.uglyschmucks.com/dating-sunday?utm_source=share&utm_medium=social&utm_campaign=dating_sunday';
    if ((navigator as any).share){ (navigator as any).share({text}).catch(()=>{}); }
    else if (navigator.clipboard){ navigator.clipboard.writeText(text); this.copiedShare = true; }
    this.analytics.schmuckFix('dating_sunday_share', {readiness:this.readiness});
  }
  cta(kind:string){ this.analytics.schmuckFix('dating_sunday_cta', {kind, readiness:this.readiness, generated:this.generated}); }
}
