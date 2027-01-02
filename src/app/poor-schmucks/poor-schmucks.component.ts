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
    tips:[
      'Activity beats dinner: shared doing creates conversation for free, whether you play billiards or try another of these <a href="https://poorschmucks.com/under-20">date ideas under $20</a>, or plan one of these <a href="https://poorschmucks.com/free-date-ideas">free date ideas</a> without spending anything.',
      'Cap it at about an hour — leaving wanting more is the whole trick, especially on a <a href="https://poorschmucks.com/first-date-on-a-budget">first date on a budget</a> with someone you\'ve just met.',
      'Say the plan with confidence. "I know a spot" beats "sorry, it\'s cheap."',
      'Split costs naturally by taking turns, not by itemizing a receipt.']},
  'under-20': {h1:'10 Date Ideas Under $20 for Two People', kw:'date ideas under 20 dollars',
    title:'Date Ideas Under $20: 10 Plans for Two With Cost Breakdowns',
    desc:'Try 10 date ideas under $20 for two people, each with an estimated cost breakdown. See what to buy, allow for tax and tips, and keep the total under $20.',
    sub:'A list of date ideas under $20 doesn\'t help much when you get to the register and realize the tickets alone cost more than that.',
    intro:'Date ideas under $20 for two people include making homemade pizza, swimming at a community pool, and doing a used jigsaw puzzle together. Add up everything both of you buy, including tax, tips, rentals, and travel. Pick one main thing to spend on, then build the rest of the date around it.',
    tips:[]},
  'first-date-on-a-budget': {h1:'First Date on a Budget: 8 Cheap Plans You Can End or Extend', kw:'first date on a budget',
    title:'First Date on a Budget: 8 Cheap Ideas and How to Plan One',
    desc:'Plan a first date on a budget with 8 cheap ideas that are easy to leave or extend. Learn where to meet safely, how long to stay, how to ask, and who pays.',
    sub:'A first date on a budget can be nerve-racking when you\'ve only messaged the person and you\'re already wondering how to leave politely if you don\'t click.',
    intro:'For a first date on a budget, meet at a busy public place and plan an activity that lasts about 45 to 60 minutes. Pick something with a natural stopping point, get there and back on your own, and decide together afterward whether to stay longer or say goodbye.',
    tips:[]},
  'dating-when-broke': {h1:'How to Keep Dating When You\'re Broke', kw:'dating when broke',
    title:'Dating When Broke: How to Plan Dates and Talk About Money',
    desc:'Dating when broke is doable when you plan around what you can spend. Find low-cost date ideas, set a simple budget, and learn how to talk about who pays.',
    sub:'Dating when broke gets awkward fast when someone you like suggests an expensive restaurant and you\'re tempted to leave the message unanswered.',
    intro:'You can keep dating when you\'re broke if you set your limit after paying for essentials and pick plans that fit it. Suggest a specific low-cost activity, agree on who pays before you meet, and switch to free dates when your money runs out. Keeping the conversation going doesn\'t require spending money every time you meet.',
    tips:[]},
  'free-date-ideas': {h1:'12 Free Date Ideas That Really Cost Nothing', kw:'free date ideas',
    title:'Free Date Ideas: 12 Indoor and Outdoor Dates That Cost $0',
    desc:'Try 12 free date ideas for couples, from murals and museums to nights at home. Every plan costs $0, with simple steps and clear notes on optional extras.',
    sub:'Searching for free date ideas gets annoying when the list promises a date for nothing and then asks you to buy tickets, groceries, or a new subscription.',
    intro:'Free date ideas include making up stories about neighborhood murals, visiting a free museum, catching a free concert, or putting on a fashion show from your closets. Every idea below costs $0 if you stay home or walk to a nearby spot and use things you already have. Any optional extra costs are labeled.',
    tips:[]}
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
const FIRST_PLANS: any = {
  cozy: [
    {name:'Record store soundtrack picks', emoji:'💿', max:0, mins:45, steps:['Browse a busy record store together','Each choose an album for your week and one for a movie villain','Explain the picks, then head out or keep talking'], cost:'estimated $0', items:[['Browsing, no purchase',0]], opener:'"Want to go to the record store downtown on Saturday at three? I need help picking an album for my week."'},
    {name:'Furniture showroom dream apartment', emoji:'🛋️', max:0, mins:45, steps:['Walk the free display rooms at a large furniture store','Give yourselves an imaginary apartment','Each insist on one piece of furniture'], cost:'estimated $0', items:[['Showroom visit',0]], opener:'"Want to walk a furniture showroom and furnish an imaginary apartment for 45 minutes?"'},
    {name:'Animal shelter visit', emoji:'🐾', max:0, mins:45, steps:['Find a shelter with public visiting hours and check allergies','Walk through at a comfortable pace','Talk about pets you have had, then stop at the agreed time'], cost:'estimated $0', items:[['Shelter visit',0]], opener:'"Would you rather check out an animal shelter with me this weekend? I was thinking around three for an hour."'},
    {name:'Single scoop at an ice cream shop', emoji:'🍦', max:14, mins:45, steps:['Eat a meal before you meet','Get one small dessert each','Leave when the cups are empty, or stay if you both want to'], cost:'estimated $6–14', items:[['Two small scoops',12]], opener:'"Should we grab a scoop each and pay for our own?"'}],
  fun: [
    {name:'Table tennis at a community center', emoji:'🏓', max:10, mins:45, steps:['Find drop-in hours or a busy park with public tables','Play one short game','Quit after one game or ask for a rematch'], cost:'estimated $0–10', items:[['Table time if charged',6]], opener:'"Want to play a few games of table tennis around three for an hour or so?"'},
    {name:'One game of bowling', emoji:'🎳', max:20, mins:60, steps:['Check the price of a single game and shoe rental first','Pay only for the first game','Sit together between turns so you can talk'], cost:'estimated $10–20', items:[['One game and shoes',18]], opener:'"Want to bowl one game and stop there unless we both want another?"'},
    {name:'Animal shelter visit', emoji:'🐾', max:0, mins:45, steps:['Find a shelter with public visiting hours and check allergies','Walk through at a comfortable pace','Talk about pets you have had, then stop at the agreed time'], cost:'estimated $0', items:[['Shelter visit',0]], opener:'"Would you rather check out an animal shelter with me this weekend? I was thinking around three for an hour."'},
    {name:'Record store soundtrack picks', emoji:'💿', max:0, mins:45, steps:['Browse a busy record store together','Each choose an album for your week and one for a movie villain','Explain the picks, then head out or keep talking'], cost:'estimated $0', items:[['Browsing, no purchase',0]], opener:'"Want to go to the record store downtown on Saturday at three? I need help picking an album for my week."'}],
  outdoors: [
    {name:'Bocce in a busy park', emoji:'🟢', max:0, mins:45, steps:['Check for a public court or bring a set you already own','Play a short round in daylight near other people','Rematch or sit on a nearby bench if you want to extend'], cost:'estimated $0', items:[['Public court',0]], opener:'"Want to play a short bocce round in the park on Saturday afternoon?"'},
    {name:'Short ride on a public ferry or streetcar', emoji:'🚋', max:10, mins:45, steps:['Choose a busy daytime route between two central stops','Check fares and the return schedule','Ride a few stops, then get off at the planned stop'], cost:'estimated $0–10', items:[['Fares',8]], opener:'"Want to ride the streetcar a few stops and guess what is inside the buildings?"'},
    {name:'Table tennis at a community center', emoji:'🏓', max:10, mins:45, steps:['Find drop-in hours or a busy park with public tables','Play one short game','Quit after one game or ask for a rematch'], cost:'estimated $0–10', items:[['Table time if charged',6]], opener:'"Want to play a few games of table tennis around three for an hour or so?"'},
    {name:'Animal shelter visit', emoji:'🐾', max:0, mins:45, steps:['Find a shelter with public visiting hours and check allergies','Walk through at a comfortable pace','Talk about pets you have had, then stop at the agreed time'], cost:'estimated $0', items:[['Shelter visit',0]], opener:'"Would you rather check out an animal shelter with me this weekend? I was thinking around three for an hour."'}]
};
const FREE_PLANS: any = {
  cozy: [
    {name:'Narrate a free museum tour', emoji:'🖼️', max:0, mins:60, steps:['Confirm general admission is free','Take turns giving a quiet tour of one room','Skip paid audio guides and the gift shop'], cost:'$0', items:[['Free admission',0]], opener:'"Want to visit the free museum and take turns giving each other a tour?"'},
    {name:'Take a free community class', emoji:'📝', max:0, mins:60, steps:['Find a free class with materials included','Confirm there is no registration fee','Try something neither of you has done'], cost:'$0', items:[['Free class',0]], opener:'"The library has a free class this week. Want to try it together?"'},
    {name:'Free author reading or lecture', emoji:'🎤', max:0, mins:60, steps:['Find a free reading or lecture','Share what you expect to hear before it starts','Talk afterward on a bench or while walking home'], cost:'$0', items:[['Free event',0]], opener:'"There is a free author reading at the library. Want to go and talk about it after?"'},
    {name:'Compare old and new neighborhood maps', emoji:'🗺️', max:0, mins:45, steps:['Visit a library or archive with free map access','Find a street or corner that still exists','Spot what has changed without printing anything'], cost:'$0', items:[['Library maps',0]], opener:'"Want to look at old maps of the neighborhood at the library and see what changed?"'},
    {name:'Closet fashion show', emoji:'👗', max:0, mins:45, steps:['Each choose two outfits for the other from clothes you already own','Give each look a theme','Take turns walking a short runway'], cost:'$0', items:[['Clothes you already own',0]], opener:'"Want to put on a fashion show with clothes from our closets?"'},
    {name:'Teach each other a dance', emoji:'💃', max:0, mins:40, steps:['Move furniture out of the way','Each teach a few moves','Use music you already have, or clap'], cost:'$0', items:[['Living room dance',0]], opener:'"Want to teach each other a dance in the living room?"'},
    {name:'Read a short story aloud', emoji:'📖', max:0, mins:40, steps:['Pick a story you already own or can borrow free','Take turns reading with ridiculous voices','Swap parts halfway through'], cost:'$0', items:[['Book you already have',0]], opener:'"Want to read a short story aloud and do the voices?"'},
    {name:'Draw each other\'s worst portraits', emoji:'✏️', max:0, mins:30, steps:['Use scrap paper and pens from home','Draw for about five minutes with your non-dominant hand','Reveal both portraits and give them titles'], cost:'$0', items:[['Scrap paper',0]], opener:'"Want to draw each other\'s worst portraits and give them grand titles?"'}],
  fun: [
    {name:'Closet fashion show', emoji:'👗', max:0, mins:45, steps:['Each choose two outfits for the other from clothes you already own','Give each look a theme','Take turns walking a short runway'], cost:'$0', items:[['Clothes you already own',0]], opener:'"Want to put on a fashion show with clothes from our closets?"'},
    {name:'Teach each other a dance', emoji:'💃', max:0, mins:40, steps:['Move furniture out of the way','Each teach a few moves','Use music you already have, or clap'], cost:'$0', items:[['Living room dance',0]], opener:'"Want to teach each other a dance in the living room?"'},
    {name:'Draw each other\'s worst portraits', emoji:'✏️', max:0, mins:30, steps:['Use scrap paper and pens from home','Draw for about five minutes with your non-dominant hand','Reveal both portraits and give them titles'], cost:'$0', items:[['Scrap paper',0]], opener:'"Want to draw each other\'s worst portraits and give them grand titles?"'},
    {name:'Volunteer at a neighborhood cleanup', emoji:'🧹', max:0, mins:90, steps:['Find a cleanup that supplies gloves and bags','Sign up together','Skip events that charge a fee or require you to buy supplies'], cost:'$0', items:[['Volunteer time',0]], opener:'"There is a neighborhood cleanup this weekend. Want to go together?"'}],
  outdoors: [
    {name:'Make up stories about murals', emoji:'🎨', max:0, mins:45, steps:['Find murals, statues, or other public art','Take turns inventing a backstory','Compare your stories with any plaque'], cost:'$0', items:[['Public art walk',0]], opener:'"Want to walk the murals nearby and invent stories about them?"'},
    {name:'Watch airplanes or trains', emoji:'✈️', max:0, mins:60, steps:['Find a public viewing area','Stay away from tracks and restricted areas','Each pick a plane or train and invent where it is going'], cost:'$0', items:[['Public viewing',0]], opener:'"Want to watch planes or trains from a public spot and invent where everyone is going?"'},
    {name:'Catch a free concert', emoji:'🎶', max:0, mins:60, steps:['Check parks and community listings for free music','Arrive early enough to find a place to stand or sit','Bring a blanket only if you already own one'], cost:'$0', items:[['Free performance',0]], opener:'"There is a free outdoor concert nearby. Want to go?"'},
    {name:'Volunteer at a neighborhood cleanup', emoji:'🧹', max:0, mins:90, steps:['Find a cleanup that supplies gloves and bags','Sign up together','Skip events that charge a fee or require you to buy supplies'], cost:'$0', items:[['Volunteer time',0]], opener:'"There is a neighborhood cleanup this weekend. Want to go together?"'}]
};
const UNDER_PLANS: any = {
  cozy: [
    {name:'Make two personal pizzas', emoji:'🍕', max:15, mins:90, steps:['Each make a pizza for the other person','Use store-bought dough, sauce, cheese, and one or two toppings','Eat them straight from the tray'], cost:'estimated $15', items:[['Dough, sauce, cheese, toppings',13],['Tax allowance',2]], opener:'"Want to each make a pizza for the other person and keep it under $20?"'},
    {name:'Shape air-dry clay trinket dishes', emoji:'🏺', max:18, mins:60, steps:['Make each other a small dish','Press a leaf or fork into the clay','Share one package of clay and one sweet treat'], cost:'estimated $18', items:[['Clay and paint',13],['Treat and tax',5]], opener:'"Want to make each other little clay dishes and keep the whole date under $20?"'},
    {name:'Turn one bouquet into two arrangements', emoji:'💐', max:16, mins:60, steps:['Cut one grocery bouquet in half','Arrange the flowers in jars from home','Skip the candles if the bouquet costs more'], cost:'estimated $16', items:[['Bouquet and candles',14],['Tax allowance',2]], opener:'"Want to split one grocery bouquet and each make an arrangement?"'},
    {name:'Used puzzle and popcorn', emoji:'🧩', max:13, mins:120, steps:['Check that the used puzzle is complete','Start with the edges','Share popcorn and hot drinks made at home'], cost:'estimated $13', items:[['Puzzle, popcorn, drinks',11],['Tax allowance',2]], opener:'"Want to work on a used puzzle with popcorn and keep it well under $20?"'},
    {name:'Ice cream sundae contest', emoji:'🍨', max:15, mins:60, steps:['Give each sundae a ridiculous name','Take turns serving','Award categories like best crunch'], cost:'estimated $15', items:[['Ice cream, toppings, sauce',13],['Tax allowance',2]], opener:'"Want to hold an ice cream sundae contest at home?"'}],
  fun: [
    {name:'Play billiards for one hour', emoji:'🎱', max:20, mins:60, steps:['Book one hour and ask how the table is charged','Play a round of eight-ball','Have water if the drinks cost more'], cost:'estimated $20', items:[['One hour at the table',12],['Two soft drinks',5],['Tax and tip',3]], opener:'"Want to play billiards for one hour and keep the total at $20?"'},
    {name:'Laugh through an open mic night', emoji:'🎙️', max:18, mins:90, steps:['Pick a no-cover open mic','Decide whether to watch or sign up','Stick to basic drinks and one shared snack'], cost:'estimated $18', items:[['Shared fries and drinks',13],['Tip and tax',5]], opener:'"Want to catch an open mic and name the performer we would see again?"'},
    {name:'Trivia night with one drink each', emoji:'❓', max:20, mins:120, steps:['Find trivia with no entry fee','Order drinks and one shared side at the start','Switch to tap water after that'], cost:'estimated $20', items:[['Two drinks and a shared side',16],['Tax and tip',4]], opener:'"Want to enter trivia as a team of two and keep it to one drink each?"'},
    {name:'Find one useful thing at a flea market', emoji:'🧺', max:18, mins:60, steps:['Agree on a short shopping list first','Buy only one thing','Skip the purchase if nothing fits the budget'], cost:'estimated $18', items:[['One used item and lemonades',16],['Tax allowance',2]], opener:'"Want to browse a flea market and buy only one useful thing?"'}],
  outdoors: [
    {name:'Community pool, then ice cream', emoji:'🏊', max:17, mins:90, steps:['Look for drop-in swim hours','Bring your own towels and lock','Skip the ice cream if admission costs more'], cost:'estimated $17', items:[['Two admissions and cones',15],['Tax and fees',2]], opener:'"Want to swim at the community pool and get cones after?"'},
    {name:'Find one useful thing at a flea market', emoji:'🧺', max:18, mins:60, steps:['Agree on a short shopping list first','Buy only one thing','Skip the purchase if nothing fits the budget'], cost:'estimated $18', items:[['One used item and lemonades',16],['Tax allowance',2]], opener:'"Want to browse a flea market and buy only one useful thing?"'},
    {name:'Laugh through an open mic night', emoji:'🎙️', max:18, mins:90, steps:['Pick a no-cover open mic','Decide whether to watch or sign up','Stick to basic drinks and one shared snack'], cost:'estimated $18', items:[['Shared fries and drinks',13],['Tip and tax',5]], opener:'"Want to catch an open mic and name the performer we would see again?"'},
    {name:'Play billiards for one hour', emoji:'🎱', max:20, mins:60, steps:['Book one hour and ask how the table is charged','Play a round of eight-ball','Have water if the drinks cost more'], cost:'estimated $20', items:[['One hour at the table',12],['Two soft drinks',5],['Tax and tip',3]], opener:'"Want to play billiards for one hour and keep the total at $20?"'}]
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
const FIRST_FAQS = [
  {q:'Is it rude to suggest a cheap first date?', a:'No. A short, inexpensive first date gives you both a chance to see if you enjoy each other\'s company. Ask with enthusiasm and describe what you\'ll do. If they\'d prefer something fancier, you can suggest saving that for another time.'},
  {q:'What should I wear to a casual first date?', a:'Wear clean, comfortable clothes you\'d normally choose for the place you\'re going. If the plan involves walking or playing a game, pick shoes that suit it. You don\'t need to buy an outfit for a first meeting.'},
  {q:'How long should I wait if my first date is late?', a:'Send a short message after about ten minutes to check that they\'re okay and haven\'t gone to the wrong entrance. Wait somewhere public. If they don\'t reply after a reasonable time, usually around 20 to 30 minutes, you\'re allowed to leave.'},
  {q:'Is it a good idea to meet for a video call before the first date?', a:'Yes, if you both want to. A short video call can help you confirm that the person matches their profile and see whether conversation comes easily. Use the app\'s own calling feature if it has one, and avoid showing anything in the background that reveals your address.'},
  {q:'What should I text after a first date?', a:'If you\'d like to see them again, mention something specific you enjoyed and suggest meeting again. If you didn\'t feel a connection, a brief, polite message is enough, such as: "Thanks for meeting me. I don\'t think we\'re a romantic match, but I wish you the best."'},
  {q:'What should I do if my first date cancels at the last minute?', a:'If they offer another day, you can reschedule with the same low-cost plan. If they cancel and don\'t suggest a new time, let it go or ask once whether they\'d still like to meet. Choosing a first date without prepaid tickets means a cancellation usually won\'t cost you anything.'}
];
const FREE_FAQS = [
  {q:'How can I tell if a local event is completely free?', a:'Check the organizer\'s own listing for the day you plan to go. Look for charges beyond admission, such as required reservations with a fee, equipment rentals, parking, or a requested contribution. If the listing says "pay what you can," ask whether entering without paying is allowed. You can reserve a free ticket where the event requires one, as long as there\'s no booking fee.'},
  {q:'Can a library card get me into museums for free?', a:'Some public libraries lend museum passes or let cardholders reserve them. Check your library\'s website or ask at the desk, because passes can have limits on availability, the number of visitors, and which exhibits they cover. Also check whether the library card itself is free for your address; some systems charge people who live outside their service area.'},
  {q:'What free things can we do on a date in bad weather?', a:'Go to a free museum or art gallery, take a free community class, or stay home for a closet fashion show, a dance lesson, or a read-aloud evening. If you\'ve already planned an outdoor date, agree on an indoor backup before you leave. That way neither of you ends up suggesting the nearest café just to get out of the rain.'},
  {q:'Which free dates work if we don\'t want to walk much?', a:'Watching planes or trains works well if the viewing area has benches or other seating you can reach easily. A free lecture, author reading, or indoor concert also lets you sit most of the time. At home, reading aloud or drawing each other\'s portraits needs no extra space or movement. If you need step-free access, contact the venue beforehand.'},
  {q:'How do free date ideas for couples feel different from a normal night at home?', a:'Give the evening a start time and an activity you don\'t usually do together. Put your phones away, unless you\'re using one for music or as a timer, and finish with something small, like choosing which of you won the portrait contest. Even half an hour can feel like a date when you\'ve both set that time aside.'},
  {q:'Are free online events and subscriptions safe to use for a no-spend date?', a:'Use an event or service that lets you attend without entering payment details. Be careful with free trials: they often turn into paid subscriptions unless you cancel in time. If a service asks for a card, check the renewal terms or choose a different free activity.'}
];
const UNDER_FAQS = [
  {q:'Is a $20 date budget per person or for the couple?', a:'On this page, $20 is the total for two people, which is $10 per person if you split it evenly. If each person spent $20, the date would cost $40. Say "twenty dollars total" when you make plans so you\'re both working with the same number.'},
  {q:'Can two people go to a movie for $20 or less?', a:'Sometimes. Look for a discount theater or an early showing, and add up the price of both tickets and any booking fees. For example, two tickets at an estimated $8 per person plus an estimated $4 for two in fees would use all $20, with nothing left for snacks. If each ticket costs more than $10, pick a different outing or watch something at home.'},
  {q:'Can you have dinner for two for under $20?', a:'It\'s easier at home. The homemade pizza estimate on this page is $15 for two, including an allowance for tax. To eat out for the same amount, choose a single dish or a lunch special for each person and add up the menu prices, tax, and tip before you order.'},
  {q:'What can you do if local prices are higher than these estimates?', a:'Swap an optional item for something cheaper, or pick a plan with fewer purchases. For the pool date, skipping the estimated $5 for two ice cream cones leaves more room for admission. Add everything up again before you pay.'},
  {q:'Should leftover groceries count toward the $20 limit?', a:'Yes, count the full price of anything you buy for the date, even if some of it is left over. That\'s what you\'ll actually pay at checkout. You can use the leftovers for another date and spend less that time, but don\'t subtract them from today\'s total.'},
  {q:'Can a $20 date include transportation?', a:'Yes. Subtract the cost of getting there and back from the $20 first. For example, if travel for both of you is an estimated $4, you have $16 left for the activity and food. Walking or meeting near home leaves more money for the date itself.'}
];
const GUIDE_FAQS: any = {
  'dating-when-broke': BROKE_FAQS,
  'first-date-on-a-budget': FIRST_FAQS,
  'free-date-ideas': FREE_FAQS,
  'under-20': UNDER_FAQS
};
const GUIDE_PLANS: any = {
  'dating-when-broke': BROKE_PLANS,
  'first-date-on-a-budget': FIRST_PLANS,
  'free-date-ideas': FREE_PLANS,
  'under-20': UNDER_PLANS
};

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
  get isArticleGuide(){ return !!GUIDE_FAQS[this.slug]; }
  get isBrokeGuide(){ return this.slug==='dating-when-broke'; }
  get joinUrl(){ return 'https://www.uglyschmucks.com/?utm_source=poor_schmucks&utm_medium=referral&utm_campaign='+(this.slug||'home'); }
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
      const groups=this.planGroups();
      this.faqs=GUIDE_FAQS[this.slug]||FAQS;
      this.allPlans=this.isArticleGuide?this.uniquePlans(groups):[].concat(PLANS.cozy,PLANS.fun,PLANS.outdoors);
      this.planned=false; this.plan=null; this.vibe='cozy';
      this.budget=this.slug==='free-date-ideas'?0:20;
      const pageTitle=this.page.title|| (this.page.h1+' | Poor Schmucks');
      const pageDesc=this.page.desc|| (this.page.sub+' Free instant cheap-date planner by Ugly Schmucks.');
      this.title.setTitle(pageTitle);
      this.meta.updateTag({name:'description',content:pageDesc});
      const url=this.canonicalUrl();
      const ogImg='https://poorschmucks.com/assets/img/poor-schmucks-og.jpg';
      this.meta.updateTag({property:'og:title',content:pageTitle});this.meta.updateTag({property:'og:description',content:pageDesc});this.meta.updateTag({property:'og:url',content:url});this.meta.updateTag({property:'og:type',content:this.isArticleGuide?'article':'website'});this.meta.updateTag({property:'og:site_name',content:'Poor Schmucks'});this.meta.updateTag({property:'og:image',content:ogImg});
      this.meta.updateTag({name:'twitter:card',content:'summary_large_image'});this.meta.updateTag({name:'twitter:title',content:pageTitle});this.meta.updateTag({name:'twitter:description',content:pageDesc});this.meta.updateTag({name:'twitter:image',content:ogImg});
      const uglyLd=document.getElementById('ugly-jsonld'); if(uglyLd) uglyLd.remove();
      let link=document.querySelector('link[rel=canonical]') as HTMLLinkElement; if(!link){link=document.createElement('link');link.rel='canonical';document.head.appendChild(link);} link.href=url;
      let ld=document.getElementById('poor-jsonld'); if(!ld){ld=document.createElement('script');ld.id='poor-jsonld';(ld as HTMLScriptElement).type='application/ld+json';document.head.appendChild(ld);}
      ld.textContent=JSON.stringify(this.isArticleGuide?this.articleJsonLd(url, pageDesc):{'@context':'https://schema.org','@graph':[
        {'@type':'WebApplication',name:'Poor Schmucks Cheap Date Planner',url:url,applicationCategory:'LifestyleApplication',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}},
        {'@type':'FAQPage',mainEntity:FAQS.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))}]});
      this.analytics.schmuckFix('poor_schmucks_viewed',{slug:this.slug||'home',host:window.location.hostname});
    });
  }
  ngOnDestroy(){
    if (typeof document !== 'undefined') document.body.classList.remove('standalone-page');
  }
  planGroups(){ return GUIDE_PLANS[this.slug]||PLANS; }
  uniquePlans(groups:any){
    const seen:any={}; const out:any[]=[];
    [].concat(groups.cozy,groups.fun,groups.outdoors).forEach((p:any)=>{ if(!seen[p.name]){ seen[p.name]=1; out.push(p); } });
    return out;
  }
  articleJsonLd(url:string, desc:string){
    return {'@context':'https://schema.org','@graph':[
      {'@type':'Organization','@id':'https://www.uglyschmucks.com/#organization',name:'Ugly Schmucks',url:'https://www.uglyschmucks.com/'},
      {'@type':'Organization','@id':'https://poorschmucks.com/#organization',name:'Poor Schmucks',alternateName:'Poor Schmucks by Ugly Schmucks',url:'https://poorschmucks.com/',parentOrganization:{'@id':'https://www.uglyschmucks.com/#organization'}},
      {'@type':'Article','@id':url+'#article',headline:this.page.h1,description:desc,mainEntityOfPage:{'@type':'WebPage','@id':url},url:url,image:'https://poorschmucks.com/assets/img/poor-schmucks-og.jpg',author:{'@id':'https://poorschmucks.com/#organization'},publisher:{'@id':'https://poorschmucks.com/#organization'},inLanguage:'en'},
      {'@type':'WebApplication','@id':url+'#planner',name:'Poor Schmucks Cheap Date Planner',url:url,applicationCategory:'LifestyleApplication',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}},
      {'@type':'FAQPage','@id':url+'#faq',mainEntity:this.faqs.map((f:any)=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))}
    ]};
  }
  setBudget(b:number){ this.budget=b; }
  run(){
    let cap=Math.max(this.budget,0);
    if(this.slug==='under-20') cap=Math.min(cap,20);
    if(this.slug==='free-date-ideas' && this.budget===0) cap=0;
    const groups=this.planGroups();
    const pool=this.allPlans;
    let options=(groups[this.vibe]||groups.cozy).filter((x:any)=>x.max<=cap);
    if(!options.length) options=pool.filter((x:any)=>x.max<=cap);
    if(this.slug==='free-date-ideas' && this.budget===0) options=options.filter((x:any)=>x.max===0);
    if(this.slug==='under-20') options=options.filter((x:any)=>x.max<=20);
    if(!options.length){ this.plan=null; this.planned=false; return; }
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
