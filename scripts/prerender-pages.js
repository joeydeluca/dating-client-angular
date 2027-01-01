/* Prerender the real Angular pages so the first HTML paint matches the
   loaded page. Each public route gets its own HTML object. index.html is
   the Ugly Schmucks homepage only. Other SPA routes use spa-shell.html,
   which has no page content of its own.
   Written for the CircleCI Node 12 image. */
'use strict';

var fs = require('fs');
var path = require('path');
var http = require('http');
var puppeteer = require('puppeteer-core');

var dist = path.join(__dirname, '..', 'dist', 'dating-client-angular');
var shellPath = path.join(dist, 'index.html');
var shell = fs.readFileSync(shellPath, 'utf8');
if (shell.indexOf('ng-version') !== -1 || shell.indexOf('ugly-boot-hero') !== -1) {
  throw new Error('dist/index.html is already prerendered; rebuild before prerendering again');
}

var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
  '.map': 'application/json'
};

var POOR_SLUGS = ['under-20', 'first-date-on-a-budget', 'dating-when-broke', 'free-date-ideas'];
var FIX_SLUGS = ['bald-men', 'short-guys', 'single-dads', 'over-40', 'introverts', 'hinge-prompts', 'roast-my-profile'];
var QUIZ_SLUGS = ['coffee-shop-philosopher', 'chaos-gremlin', 'slow-burn-romantic', 'hype-friend', 'quiet-spark', 'adventure-snack'];

function chromePath() {
  var candidates = [
    process.env.CHROME_PATH,
    process.env.GOOGLE_CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/local/bin/google-chrome',
    '/opt/google/chrome/chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ];
  var names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  var pathEnv = (process.env.PATH || '').split(':');
  for (var n = 0; n < names.length; n++) {
    for (var p = 0; p < pathEnv.length; p++) {
      if (pathEnv[p]) candidates.push(path.join(pathEnv[p], names[n]));
    }
  }
  for (var i = 0; i < candidates.length; i++) {
    if (candidates[i] && fs.existsSync(candidates[i])) return candidates[i];
  }
  throw new Error('Chrome was not found for prerendering');
}

function send(res, status, body, type) {
  res.writeHead(status, {'Content-Type': type || 'text/plain', 'Cache-Control': 'no-store'});
  res.end(body);
}

function startServer() {
  var server = http.createServer(function (req, res) {
    var urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (urlPath === '/spa-shell.html') {
      return send(res, 200, shell, 'text/html; charset=utf-8');
    }
    var rel = urlPath === '/' ? '' : urlPath;
    var file = path.normalize(path.join(dist, rel));
    if (file.indexOf(dist) !== 0) return send(res, 403, 'forbidden');
    var ext = path.extname(file).toLowerCase();
    // Always boot Angular from the original build shell. Serving a page that
    // was already prerendered would leak that page's markup and styles into
    // the next capture.
    if (!ext || ext === '.html') {
      return send(res, 200, shell, 'text/html; charset=utf-8');
    }
    fs.stat(file, function (err, st) {
      if (!err && st.isFile()) {
        return send(res, 200, fs.readFileSync(file), MIME[ext] || 'application/octet-stream');
      }
      send(res, 404, 'missing');
    });
  });
  return new Promise(function (resolve) {
    server.listen(0, '127.0.0.1', function () {
      resolve(server);
    });
  });
}

function readLinkedCss(html) {
  var hrefs = [];
  html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, function (tag) {
    var m = tag.match(/href=["']([^"']+)["']/i);
    if (m && m[1].indexOf('http') !== 0 && m[1].indexOf('fonts.googleapis.com') === -1) hrefs.push(m[1]);
    return tag;
  });
  var css = '';
  var seen = {};
  hrefs.forEach(function (href) {
    var clean = href.split('?')[0].replace(/^\//, '');
    if (seen[clean]) return;
    seen[clean] = true;
    var file = path.join(dist, clean);
    if (fs.existsSync(file)) css += fs.readFileSync(file, 'utf8') + '\n';
  });
  return css;
}

function makeStylesBlocking(html, extraCss) {
  html = html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, function (tag) {
    if (/fonts\.googleapis\.com/.test(tag)) return tag;
    return tag
      .replace(/\smedia=(["'])print\1/i, '')
      .replace(/\sonload=(["']).*?\1/i, '');
  });
  // Drop the duplicate print/onload stylesheet Angular emits beside the
  // noscript copy, then inline the built CSS so first paint is styled.
  var seen = {};
  html = html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, function (tag) {
    var m = tag.match(/href=["']([^"']+\.css)["']/i);
    if (!m || /fonts\.googleapis\.com/.test(tag)) return tag;
    if (seen[m[1]]) return '';
    seen[m[1]] = true;
    return tag;
  });
  var block = '<style id="prerender-css">' + extraCss + '</style>';
  if (html.indexOf('id="prerender-css"') === -1) {
    html = html.replace('</head>', block + '</head>');
  }
  return html;
}

var UGLY_OG_IMAGE = 'https://www.uglyschmucks.com/assets/img/ugly-schmucks-og.jpg';

function withUglyPreviewImage(html) {
  if (html.indexOf('poor-schmucks-og') !== -1) return html;
  var tags = ''
    + '<meta property="og:image" content="' + UGLY_OG_IMAGE + '">'
    + '<meta property="og:image:width" content="1200">'
    + '<meta property="og:image:height" content="630">'
    + '<meta property="og:image:type" content="image/jpeg">'
    + '<meta name="twitter:card" content="summary_large_image">'
    + '<meta name="twitter:image" content="' + UGLY_OG_IMAGE + '">';
  html = html.replace(/<meta property="og:image"[^>]*>/g, '');
  html = html.replace(/<meta property="og:image:width"[^>]*>/g, '');
  html = html.replace(/<meta property="og:image:height"[^>]*>/g, '');
  html = html.replace(/<meta property="og:image:type"[^>]*>/g, '');
  html = html.replace(/<meta name="twitter:image"[^>]*>/g, '');
  html = html.replace(/<meta name="twitter:card"[^>]*>/g, '');
  return html.replace('</head>', tags + '</head>');
}

function withPublicMeta(html, title, desc, url) {
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + title + '</title>');
  html = html.replace(/<meta name="description"[^>]*>/, '<meta name="description" content="' + desc + '">');
  html = html.replace(/<link rel="canonical"[^>]*>/, '<link rel="canonical" href="' + url + '">');
  html = html.replace(/<meta property="og:url"[^>]*>/, '<meta property="og:url" content="' + url + '">');
  html = html.replace(/<meta property="og:title"[^>]*>/, '<meta property="og:title" content="' + title + '">');
  html = html.replace(/<meta property="og:description"[^>]*>/, '<meta property="og:description" content="' + desc + '">');
  html = html.replace(/<meta name="twitter:title"[^>]*>/, '<meta name="twitter:title" content="' + title + '">');
  html = html.replace(/<meta name="twitter:description"[^>]*>/, '<meta name="twitter:description" content="' + desc + '">');
  return withUglyPreviewImage(html);
}

function torontoYmd(now) {
  var parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Toronto',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);
  var map = {};
  parts.forEach(function (part) { map[part.type] = part.value; });
  return map.year + '-' + map.month + '-' + map.day;
}

function datingSundayCountdownLabel(now) {
  var hideAt = Date.parse('2027-01-04T00:00:00-05:00');
  var today = torontoYmd(now);
  var days = Math.round((Date.UTC(2027, 0, 3) - Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10))) / 86400000);
  if (days < 0 || now.getTime() >= hideAt) {
    return {past: true, text: 'Dating Sunday was January 3. Peak season still runs through Valentine\'s Day.'};
  }
  if (days === 0) return {past: false, text: 'That is today. Peak time is tonight, around 7-9 p.m.'};
  if (days === 1) return {past: false, text: 'That is tomorrow. Do the 20-minute reset tonight.'};
  return {past: false, text: 'That is in ' + days + ' days. Peak season runs through Valentine\'s Day.'};
}

function refreshDatingSundayCountdown(html) {
  var state = datingSundayCountdownLabel(new Date());
  if (state.past) {
    html = html.replace(
      /<span[^>]*id="dating-sunday-countdown"[^>]*>[\s\S]*?<\/span>/,
      '<span id="dating-sunday-past">' + state.text + '</span>'
    );
    html = html.replace(
      /<span[^>]*id="dating-sunday-past"[^>]*>[\s\S]*?<\/span>/,
      '<span id="dating-sunday-past">' + state.text + '</span>'
    );
  } else {
    html = html.replace(
      /(<span[^>]*id="dating-sunday-countdown"[^>]*>)[\s\S]*?(<\/span>)/,
      '$1' + state.text + '$2'
    );
  }
  if (html.indexOf('id="dating-sunday-countdown"') === -1 && html.indexOf('id="dating-sunday-past"') === -1) {
    throw new Error('dating-sunday prerender countdown rewrite missed the countdown element');
  }
  if (html.indexOf(state.text) === -1) {
    throw new Error('dating-sunday prerender still has a stale countdown: expected ' + state.text);
  }
  if (html.indexOf('__applyDatingSundayCountdown()') === -1) {
    html = html.replace('</body>', '<script>if(window.__applyDatingSundayCountdown)window.__applyDatingSundayCountdown();</script></body>');
  }
  return html;
}

function writeHtml(rel, html) {
  var target = path.join(dist, rel);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.writeFileSync(target, html);
}

function capture(browser, url, waitFor) {
  return browser.newPage().then(function (page) {
    return page.setViewport({width: 1280, height: 800}).then(function () {
      return captureOn(page, url, waitFor);
    }).then(function (html) {
      return page.close().then(function () { return html; });
    }, function (err) {
      return page.close().then(function () { throw err; });
    });
  });
}

function captureOn(page, url, waitFor) {
  return page.goto(url, {waitUntil: 'networkidle0', timeout: 60000}).then(function () {
    return page.waitForSelector(waitFor, {timeout: 30000});
  }).then(function () {
    return page.evaluate(function () {
      var imgs = Array.prototype.slice.call(document.images || []);
      return Promise.all(imgs.map(function (img) {
        if (img.complete) return true;
        return new Promise(function (resolve) {
          img.addEventListener('load', resolve);
          img.addEventListener('error', resolve);
          setTimeout(resolve, 2500);
        });
      }));
    });
  }).then(function () {
    return new Promise(function (resolve) { setTimeout(resolve, 400); });
  }).then(function () {
    return page.content();
  }).then(function (html) {
    return makeStylesBlocking(html, readLinkedCss(html));
  });
}

function buildShell(loginHtml) {
  var nav = '';
  var navMatch = loginHtml.match(/<nav[\s\S]*?<\/nav>/i);
  if (navMatch) nav = navMatch[0];
  var html = makeStylesBlocking(shell, readLinkedCss(shell));
  var styles = loginHtml.match(/<style[\s\S]*?<\/style>/gi) || [];
  styles.forEach(function (tag) {
    if (tag.indexOf('id="prerender-css"') === -1 && html.indexOf(tag) === -1) {
      html = html.replace('</head>', tag + '</head>');
    }
  });
  html = html.replace('</head>', '<style id="spa-shell-nav">.nav-icon{width:1.15em;height:1.15em;fill:currentColor;vertical-align:-0.22em;margin-right:.3rem}</style></head>');
  var body = '<app-root>' + nav + '<main class="container mt-3"></main></app-root>';
  if (/<app-root>[\s\S]*<\/app-root>/.test(html)) {
    html = html.replace(/<app-root>[\s\S]*<\/app-root>/, body);
  } else {
    html = html.replace(/<app-root>[\s\S]*?<\/app-root>/, body);
  }
  html = html.replace(/<body([^>]*)>/i, function (m, attrs) {
    if (/standalone-page/.test(attrs)) return m;
    return '<body' + attrs + '>';
  });
  return html;
}

async function main() {
  var server = await startServer();
  var port = server.address().port;
  var browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--host-resolver-rules=MAP www.uglyschmucks.com 127.0.0.1, MAP uglyschmucks.com 127.0.0.1, MAP poorschmucks.com 127.0.0.1, MAP www.poorschmucks.com 127.0.0.1'
    ]
  });
  var ugly = 'http://www.uglyschmucks.com:' + port;
  var poor = 'http://poorschmucks.com:' + port;
  var n = 0;

  var home = await capture(browser, ugly + '/', 'landing .hero');
  var sampleNames = [];
  home.replace(/<article[^>]*sample-card[\s\S]*?<h3[^>]*>([^<]+)<\/h3>/g, function (m, name) {
    sampleNames.push(name.split(',')[0].trim());
    return m;
  });
  if (sampleNames.length) {
    home = home.replace('</head>', '<script>window.__LANDING_SAMPLES=' + JSON.stringify(sampleNames) + ';</script></head>');
  }
  home = home.replace(/<meta property="og:url"[^>]*>/, '<meta property="og:url" content="https://www.uglyschmucks.com/">');
  home = home.replace(/<link rel="canonical"[^>]*>/, '<link rel="canonical" href="https://www.uglyschmucks.com/">');
  home = withUglyPreviewImage(home);
  if (home.indexOf('2027-01-04T00:00:00-05:00') === -1) {
    throw new Error('homepage prerender is missing the Dating Sunday promo expiry script');
  }
  writeHtml('index.html', home);
  n++;

  var login = await capture(browser, ugly + '/login', 'login .card-title');
  writeHtml('login', withPublicMeta(login, 'Login | Ugly Schmucks', 'Log in to Ugly Schmucks.', 'https://www.uglyschmucks.com/login'));
  n++;

  writeHtml('support', withPublicMeta(await capture(browser, ugly + '/support', 'support .card-header'), 'Support | Ugly Schmucks', 'Contact Ugly Schmucks support.', 'https://www.uglyschmucks.com/support'));
  n++;
  writeHtml('forgot-password', withPublicMeta(await capture(browser, ugly + '/forgot-password', 'h4.card-title'), 'Password Reset | Ugly Schmucks', 'Reset your Ugly Schmucks password.', 'https://www.uglyschmucks.com/forgot-password'));
  n++;
  writeHtml('password-reset', withPublicMeta(await capture(browser, ugly + '/password-reset', '.card-title'), 'Password Reset | Ugly Schmucks', 'Choose a new Ugly Schmucks password.', 'https://www.uglyschmucks.com/password-reset'));
  n++;
  writeHtml('doc', withUglyPreviewImage(await capture(browser, ugly + '/doc', 'd-nav')));
  n++;
  var notFound = await capture(browser, ugly + '/404', 'h1');
  notFound = withPublicMeta(notFound, 'Page not found | Ugly Schmucks', 'This Ugly Schmucks URL does not exist.', 'https://www.uglyschmucks.com/404');
  if (notFound.indexOf('name="robots"') === -1) {
    notFound = notFound.replace('</head>', '<meta name="robots" content="noindex,follow"></head>');
  }
  writeHtml('404.html', notFound);
  n++;

  var datingSunday = withUglyPreviewImage(await capture(browser, ugly + '/dating-sunday', 'dating-sunday h1'));
  if (datingSunday.indexOf('2027-01-04T00:00:00-05:00') === -1) {
    throw new Error('dating-sunday prerender is missing the countdown calendar-day script');
  }
  if (datingSunday.indexOf('id="dating-sunday-countdown"') === -1 && datingSunday.indexOf('id="dating-sunday-past"') === -1) {
    throw new Error('dating-sunday prerender is missing the countdown element');
  }
  datingSunday = refreshDatingSundayCountdown(datingSunday);
  if (datingSunday.indexOf('__applyDatingSundayCountdown') === -1) {
    throw new Error('dating-sunday prerender is missing the live countdown updater');
  }
  writeHtml('dating-sunday', datingSunday);
  n++;

  writeHtml('photo-roast', withUglyPreviewImage(await capture(browser, ugly + '/photo-roast', 'photo-roast h1')));
  n++;

  writeHtml('profile-fix-home', withUglyPreviewImage(await capture(browser, ugly + '/profile-fix', 'schmuck-profile-fix h1')));
  n++;
  for (var i = 0; i < FIX_SLUGS.length; i++) {
    writeHtml(path.join('profile-fix', FIX_SLUGS[i]), withUglyPreviewImage(await capture(browser, ugly + '/profile-fix/' + FIX_SLUGS[i], 'schmuck-profile-fix h1')));
    n++;
  }

  writeHtml('poor-schmucks-home', await capture(browser, ugly + '/poor-schmucks', 'poor-schmucks h1'));
  n++;

  // Hub page cannot share a filesystem name with dating-personality/<slug>.
  writeHtml('dating-personality-home', withUglyPreviewImage(await capture(browser, ugly + '/dating-personality', 'dating-personality .intro')));
  n++;
  for (var q = 0; q < QUIZ_SLUGS.length; q++) {
    writeHtml(path.join('dating-personality', QUIZ_SLUGS[q]), withUglyPreviewImage(await capture(browser, ugly + '/dating-personality/' + QUIZ_SLUGS[q], 'dating-personality .result')));
    n++;
  }
  for (var j = 0; j < POOR_SLUGS.length; j++) {
    writeHtml(path.join('poor-schmucks', POOR_SLUGS[j]), await capture(browser, ugly + '/poor-schmucks/' + POOR_SLUGS[j], 'poor-schmucks h1'));
    n++;
  }

  writeHtml('poor-home', await capture(browser, poor + '/', 'poor-schmucks h1'));
  n++;
  for (var k = 0; k < POOR_SLUGS.length; k++) {
    writeHtml(POOR_SLUGS[k], await capture(browser, poor + '/' + POOR_SLUGS[k], 'poor-schmucks h1'));
    n++;
  }

  writeHtml('spa-shell.html', buildShell(login));

  await browser.close();
  server.close();
  console.log('prerendered pages:', n, '+ spa-shell.html');
}

main().catch(function (err) {
  console.error(err);
  process.exit(1);
});
