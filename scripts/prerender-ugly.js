/* Prerender public Ugly Schmucks pages into dist as HTML objects.
   Keeps Angular scripts so the SPA still boots. Poor Schmucks prerender
   stays in prerender-poor.js and is not modified here. */
const fs = require('fs'), path = require('path');
const dist = path.join(__dirname, '..', 'dist', 'dating-client-angular');
const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

const PROFILE_FIX = {
  '': {h1:'Your dating profile, but funnier.',
    desc:'Paste your bio, get a free score and a sample rewrite written from YOUR words — built for regular-looking people, not models.'},
  'bald-men': {h1:'Dating bio for bald men',
    desc:'Own the chrome dome. Funny, confident bios that turn bald into a feature, not a disclaimer.'},
  'short-guys': {h1:'Funny Tinder bio for short guys',
    desc:'Height jokes land when you make them first. Score and rewrite your bio in 30 seconds.'},
  'single-dads': {h1:'Dating profile for single dads',
    desc:'Dad jokes are an asset. Bios that are honest about kids and still get replies.'},
  'over-40': {h1:'Dating bio for men over 40',
    desc:'No "just ask", no fish photos. A bio that sounds like the life you\'ve actually built.'},
  'introverts': {h1:'Hinge prompts for introverts',
    desc:'Low-energy, high-charm prompt answers that start conversations without performing extroversion.'},
  'hinge-prompts': {h1:'Hinge prompt answers that get replies',
    desc:'Paste a prompt answer, get scored, roasted, and rewritten with an actual hook.'},
  'roast-my-profile': {h1:'Roast my dating profile',
    desc:'A loving roast and a score out of 100 — then the rewrite that fixes it.'}
};

const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');

function applyMeta(html, title, desc, url) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}">`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(desc)}">`)
    .replace(/<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${esc(url)}">`)
    .replace(/<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(title)}">`)
    .replace(/<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(desc)}">`)
    .replace(/<meta name="twitter:card"[^>]*>/, '<meta name="twitter:card" content="summary_large_image">')
    .replace(/<meta property="og:image"[^>]*>/, '<meta property="og:image" content="https://www.uglyschmucks.com/assets/img/ugly-schmucks-og.jpg">')
    .replace(/<meta name="twitter:image"[^>]*>/, '<meta name="twitter:image" content="https://www.uglyschmucks.com/assets/img/ugly-schmucks-og.jpg">')
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${esc(url)}">`);
}

function withBody(html, body) {
  return html.replace(/<app-root>[\s\S]*?<\/app-root>/, `<app-root>${body}</app-root>`);
}

const homeTitle = 'Ugly Schmucks | Ugly Dating Community';
const homeDesc = 'Ugly dating for people who want to be judged on personality, not looks. Join free, search, flirt, and read messages. Paid plans from $8.33/mo.';
// First paint used to be unstyled SEO text on the light body background,
// which read as a white flash until Angular replaced it. Keep the crawlable
// copy, and paint the same dark landing shell the app shows after boot.
const homeCriticalCss = '<style id="ugly-home-critical">' +
  'html,body{margin:0;background:#2b061a;font-family:Arial,Helvetica,sans-serif}' +
  'body{padding-top:56px}' +
  '.ugly-boot-nav{position:fixed;top:0;left:0;right:0;height:56px;background:#c3105b;color:#fff;display:flex;align-items:center;padding:0 16px;font-weight:700;z-index:1}' +
  '.ugly-boot-nav a{color:#fff;text-decoration:none;margin-right:16px}' +
  '.ugly-boot-hero{min-height:calc(100vh - 56px);background:#2b061a;color:#fff;padding:40px 20px 48px;box-sizing:border-box}' +
  '.ugly-boot-hero h1{font-size:2.2rem;line-height:1.15;margin:0 0 16px;color:#fff}' +
  '.ugly-boot-hero p{font-size:1.05rem;line-height:1.5;color:#f7e3ee;max-width:42rem}' +
  '.ugly-boot-hero a{color:#ffc9de}' +
  '</style>';

function withHomeCritical(html) {
  if (html.indexOf('id="ugly-home-critical"') !== -1) return html;
  // Keep this before the deferred stylesheet so the real landing colors win
  // after CSS loads. A later global body color made sample-card text white.
  const sheet = html.match(/<link rel="stylesheet" href="styles\.[^"]+\.css"/);
  if (sheet) return html.replace(sheet[0], homeCriticalCss + sheet[0]);
  return html.replace('</head>', homeCriticalCss + '</head>');
}
const homeBody = `<div class="ugly-boot-nav"><a href="https://www.uglyschmucks.com/">Ugly Schmucks</a><a href="https://www.uglyschmucks.com/login">Login</a><a href="https://www.uglyschmucks.com/">Sign up</a></div>
<main class="ugly-boot-hero">
  <h1>Love isn't a beauty contest. Good thing, too.</h1>
  <p>Ugly Schmucks is the dating site for people who'd rather be judged on personality than looks. Join free, search singles, flirt, and read messages. Paid plans from $8.33/mo via PayPal.</p>
  <p>Joining, searching, favoriting, flirting, and reading messages are free, and you get 1 free intro message. Paid membership is $19.99 for 1 month, $49.99 for 3 months, $79.99 for 6 months, or $99.99 for 12 months (USD).</p>
  <p><a href="https://www.uglyschmucks.com/profile-fix">Free dating profile fix</a> · <a href="https://www.uglyschmucks.com/support">Support</a></p>
</main>`;

let home = applyMeta(shell, homeTitle, homeDesc, 'https://www.uglyschmucks.com/');
if (home.indexOf('rel="canonical"') === -1) {
  home = home.replace('</head>', '  <link rel="canonical" href="https://www.uglyschmucks.com/">\n</head>');
}
home = withHomeCritical(home);
home = withBody(home, homeBody);
fs.writeFileSync(path.join(dist, 'index.html'), home);

let n = 1;
const profileFixPath = path.join(dist, 'profile-fix');
if (fs.existsSync(profileFixPath) && fs.statSync(profileFixPath).isFile()) {
  fs.unlinkSync(profileFixPath);
}
Object.keys(PROFILE_FIX).forEach(slug => {
  const p = PROFILE_FIX[slug];
  const url = 'https://www.uglyschmucks.com/profile-fix' + (slug ? '/' + slug : '');
  const title = p.h1 + ' | Schmuck Profile Fix';
  let html = applyMeta(shell, title, p.desc, url);
  if (html.indexOf('rel="canonical"') === -1) {
    html = html.replace('</head>', `  <link rel="canonical" href="${url}">\n</head>`);
  }
  html = withBody(html, `<main><p>SCHMUCK PROFILE FIX</p><h1>${esc(p.h1)}</h1><p>${esc(p.desc)}</p><p><a href="https://www.uglyschmucks.com/">Join Ugly Schmucks free</a></p></main>`);
  // Local FS cannot hold both a file named profile-fix and a directory
  // profile-fix/<slug>. Write the hub page beside the slug files; deploy
  // uploads it to the extensionless S3 key "profile-fix".
  const target = slug ? path.join(dist, 'profile-fix', slug) : path.join(dist, 'profile-fix-home');
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.writeFileSync(target, html);
  n++;
});

const notFound = applyMeta(shell, 'Page not found | Ugly Schmucks',
  'This Ugly Schmucks URL does not exist.', 'https://www.uglyschmucks.com/404')
  .replace('</head>', '  <meta name="robots" content="noindex,follow">\n</head>');
fs.writeFileSync(path.join(dist, '404.html'), withBody(notFound,
  '<main><h1>Page not found</h1><p>That URL is not a page on Ugly Schmucks.</p><p><a href="https://www.uglyschmucks.com/">Go to the homepage</a></p></main>'));

console.log('prerendered ugly pages:', n, '+ 404.html');
