/* Prerender Poor Schmucks SEO pages into dist as extensionless HTML objects
   (S3/CloudFront serves them at /under-20 etc. before SPA fallback).
   Root "/" is shared with Ugly Schmucks, so poor home prerender lives at
   /poor-schmucks and /poor-home (CloudFront Function can rewrite poor-host
   "/" -> "/poor-home" once UI-account CLI access exists; see
   scripts/cloudfront-poor-host.js). */
const fs = require('fs'), path = require('path');
const dist = path.join(__dirname, '..', 'dist', 'dating-client-angular');
const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const OG = 'https://poorschmucks.com/assets/img/poor-schmucks-og.jpg';
const PLANS = [
  ['Bookstore + coffee swap','$6–12','60 min','Each picks a used book for the other in 10 minutes, then coffee to defend the pick.'],
  ['Sunset picnic, grocery edition','$12–18','75 min','Baguette, cheese, grapes and sparkling water at a park with a view, 30 minutes before sunset.'],
  ['Bakery crawl','$8–14','50 min','Split one pastry at two bakeries within walking distance and crown a winner.'],
  ['Library + hot chocolate','$0–8','45 min','Find your childhood favourite in the stacks, trade recommendations, hot chocolate outside.'],
  ['Arcade + loser buys slushies','$10–16','55 min','Ten dollars in tokens, best of five games, loser buys slushies.'],
  ['Thrift store outfit challenge','$0–16','60 min','Eight dollars each to build the other person an outfit. Try-on fashion show mandatory.'],
  ['Dollar-store gift swap','$10','40 min','Separate for 10 minutes with $5 each; buy the most "them" gift you can find.'],
  ['Mini-golf grudge match','$14–20','60 min','Twilight rates, loser of each hole tells a story, final hole decides who texts first.'],
  ['Trail + thermos','$0–5','60 min','An easy 45-minute loop trail, a thermos of coffee, one bench with a view, phones away.'],
  ['Farmers market taste test','$5–14','60 min','Sample everything, each pick one weird sample to try, split a pastry at the end.'],
  ['Photo scavenger hunt','$0','50 min','Five prompts: best door, worst statue, tiny art, golden light, and the two of you.'],
  ['Stargazing + blanket','$0–6','70 min','Dark park or rooftop, free constellation app, hot drinks, big questions.']];
const FAQS = [
  ['Are cheap dates a turn-off?','Only when they feel apologetic. A planned, playful $15 date reads as confident and thoughtful; a vague "wanna hang out" reads as low effort at any price.'],
  ['Who pays on a cheap date?','Whoever suggested it can cover the small stuff, or split naturally by taking turns: you get coffee, they get pastries.'],
  ['What is the best first date under $20?','Coffee plus a walk, or a bookstore swap. Short, public, easy to extend if it clicks and easy to end kindly if it does not.'],
  ['How do I suggest a cheap date without sounding cheap?','Lead with the fun, not the price: "Arcade, loser buys slushies — you in?" beats "I can\'t afford dinner."']];
const PAGES = {
  '': {h1:"Cheap date ideas that don't feel cheap", title:'Cheap Date Ideas That Don\'t Feel Cheap | Poor Schmucks',
    desc:'Free cheap-date planner: pick a budget and vibe, get an instant date plan with real cost breakdown and an opener. Plans from $0 to $50 for two.',
    intro:'A great cheap date is not a sad version of an expensive date. It is a different game: short, playful, and built around doing something together instead of watching each other chew. The plans on this page all cost less than a downtown parking spot, most take about an hour, and every one gives you something to talk about besides work. Activity beats dinner because shared doing creates conversation for free, and capping the date at about an hour leaves both of you wanting more — which is the whole trick. Say the plan with confidence: "I know a spot" beats "sorry, it\'s cheap" every time. Split costs naturally by taking turns rather than itemizing a receipt, and remember that planning is the romantic part. A $15 date with a route, a challenge and an ending treat will be remembered longer than an $80 dinner where two strangers interview each other over pasta.'},
  'under-20': {h1:'Date ideas under $20', title:'Date Ideas Under $20 for Two | Poor Schmucks',
    desc:'Date ideas under $20 for two people: coffee walks, arcade tokens, bakery crawls and picnic plans with exact cost breakdowns. Free instant planner.',
    intro:'Under $20 is the sweet spot for a first or second date: enough for coffee, snacks or arcade tokens, not enough to create pressure. Every plan here fits a $20 budget for two, with the actual spend broken down so there are no surprises at the till. Coffee plus a walk is the undefeated under-$20 champion, but free-entry museums, markets and bookstores stretch twenty dollars furthest. Bring cash in small bills to make splitting painless, and always end with a small treat — the last $4 is what they remember. Twenty bucks, two people, zero awkward bill moment: that is the entire design goal. If the date goes well, the money you saved funds date two, which is a better investment than one expensive dinner with someone you met yesterday.'},
  'first-date-on-a-budget': {h1:'First date on a budget', title:'First Date on a Budget: Short, Cheap, Easy | Poor Schmucks',
    desc:'How to plan a first date on a budget: 45–60 minutes, public, under $20, easy to extend or end kindly. Free plans with openers included.',
    intro:'The perfect first date is a screening date: 45 to 60 minutes, public, cheap, and easy to extend if it clicks or end kindly if it does not. Spending $80 on dinner with a stranger is not generous, it is a hostage situation with appetizers. Start small and escalate only when the chemistry earns it. Meet there rather than picking them up, so both of you have an easy exit. Daytime first dates feel safer and cost half as much as evening ones. Always have a phase two ready if it is going great — a walk, a bakery, a view — so extending the date feels spontaneous instead of desperate. And judge the conversation, not the venue: that is the actual test a first date is running.'},
  'dating-when-broke': {h1:'Dating when you\'re broke', title:'Dating When You\'re Broke (Without Apologizing) | Poor Schmucks',
    desc:'Dating when broke: honest, confident date plans and openers for people between paychecks. Free and under-$20 ideas that lean on charm, not cash.',
    intro:'Dating while broke is not a character flaw, it is a budgeting constraint — and honestly a useful filter. Anyone who needs a $100 dinner to enjoy your company is telling you something important early, for free. Be upfront lightly: "I\'m saving right now, so I plan good cheap dates" is confident, not apologetic. Cooking together costs a third of eating out and shows more personality than any restaurant. Libraries, trails, markets and free events are your infrastructure. One hard rule: never borrow money to date, because the interest rate on that is brutal and the resentment compounds faster. Being broke is temporary. Being boring is a choice. These plans lean on charm, planning, and places that are free because they are public, not because they are sad.'},
  'free-date-ideas': {h1:'Free date ideas that actually work', title:'Free Date Ideas That Actually Work ($0 Plans) | Poor Schmucks',
    desc:'Free date ideas with structure: scavenger hunts, sunset lookouts, library dates and stargazing plans that cost $0 and still feel thoughtful.',
    intro:'Free dates work when they have structure: a route, a challenge, a small mission. "Wanna hang out?" is not a plan. "Sunset at the lookout, I\'ll bring the thermos, you pick the playlist" is. Golden hour is free production value, so use it. Give the date a tiny quest — best photo, weirdest find, top-three list — because a shared mission manufactures conversation. Bring one thoughtful thing: a thermos, a blanket, a question game. Free does not mean last-minute; planning is the romantic part, and it costs nothing. Every idea here costs literally zero dollars and still feels like you thought about it, because you did. A $0 date with a plan beats an $80 dinner with no conversation, every single time.'}};
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
function page(slug) {
  const p = PAGES[slug], url = 'https://poorschmucks.com' + (slug ? '/' + slug : '');
  const ld = JSON.stringify({'@context':'https://schema.org','@graph':[
    {'@type':'WebApplication',name:'Poor Schmucks Cheap Date Planner',url,applicationCategory:'LifestyleApplication',operatingSystem:'Web',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}},
    {'@type':'FAQPage',mainEntity:FAQS.map(f=>({'@type':'Question',name:f[0],acceptedAnswer:{'@type':'Answer',text:f[1]}}))},
    {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Poor Schmucks',item:'https://poorschmucks.com/'},{'@type':'ListItem',position:2,name:p.h1,item:url}]}]});
  const rows = PLANS.map(x=>`<li><strong>${esc(x[0])}</strong> — ${esc(x[1])} for two, about ${esc(x[2])}. ${esc(x[3])}</li>`).join('');
  const faqs = FAQS.map(f=>`<h3>${esc(f[0])}</h3><p>${esc(f[1])}</p>`).join('');
  const links = Object.keys(PAGES).map(s=>`<a href="https://poorschmucks.com${s?'/'+s:''}">${esc(PAGES[s].h1)}</a>`).join(' · ');
  const body = `<main><p>POOR SCHMUCKS by Ugly Schmucks</p><h1>${esc(p.h1)}</h1><p>${esc(p.desc)}</p><p>${esc(p.intro)}</p>` +
    `<h2>12 cheap date plans with real costs</h2><ul>${rows}</ul>` +
    `<h2>Cheap dating FAQ</h2>${faqs}` +
    `<p>Sample profiles with AI-generated photos — not real members. Examples on this site are illustrative, not real member testimonials.</p>` +
    `<p>Still need someone to take? <a href="https://www.uglyschmucks.com/?utm_source=poor_schmucks&amp;utm_medium=referral&amp;utm_campaign=${slug||'home'}">Join free at Ugly Schmucks</a> — dating for real people, not models. Personality over looks.</p>` +
    `<nav>${links}</nav><footer>Poor Schmucks · <a href="https://www.uglyschmucks.com/support">Support / contact</a> · <a href="https://www.uglyschmucks.com/">Ugly Schmucks</a></footer></main>`;
  let html = shell
    .replace(/<link rel="canonical"[^>]*>\s*/g, '')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(p.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(p.desc)}">`)
    .replace(/<meta name="keywords"[^>]*>\s*/, '')
    .replace(/<meta property="og:type"[^>]*>/, '<meta property="og:type" content="website">')
    .replace(/<meta property="og:site_name"[^>]*>/, '<meta property="og:site_name" content="Poor Schmucks">')
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(p.title)}">`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(p.desc)}">`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}">\n  <meta property="og:image" content="${OG}">\n  <meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">\n  <link rel="canonical" href="${url}">`)
    .replace(/<meta name="twitter:card"[^>]*>/, '<meta name="twitter:card" content="summary_large_image">')
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(p.title)}">`)
    .replace(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(p.desc)}">\n  <meta name="twitter:image" content="${OG}">`)
    .replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/, `<script type="application/ld+json" id="poor-jsonld">${ld}</script>`)
    .replace(/<app-root>[\s\S]*?<\/app-root>/, `<app-root>${body}</app-root>`);
  return html;
}
let n = 0;
for (const slug of Object.keys(PAGES)) {
  const html = page(slug);
  const targets = slug ? [slug, 'poor-schmucks/' + slug] : ['poor-home'] /* /poor-schmucks conflicts with poor-schmucks/<slug> dir locally; SPA fallback + canonical covers it */;
  for (const t of targets) {
    const f = path.join(dist, t);
    fs.mkdirSync(path.dirname(f), {recursive:true});
    fs.writeFileSync(f, html); n++;
  }
}
console.log('prerendered poor pages:', n);
