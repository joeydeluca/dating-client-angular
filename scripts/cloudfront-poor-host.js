// CloudFront Function (viewer-request) for distribution E3SP3XCFM7I566.
// Poor Schmucks host rewrites stay in place. Bare uglyschmucks.com 301s to
// www with the same path and query string. Unknown Ugly Schmucks URLs
// return 404 instead of the homepage shell. Known SPA routes still pass
// through so deep links keep working. Link-preview crawlers that open a
// shared photo roast are sent to the API card; browsers still get the app.
function handler(event) {
  var req = event.request, host = req.headers.host.value, uri = req.uri || '/';
  if (host === 'www.poorschmucks.com') {
    return {statusCode:301, statusDescription:'Moved Permanently',
      headers:{location:{value:'https://poorschmucks.com' + uri}}};
  }
  if (host === 'poorschmucks.com') {
    if (uri === '/') { req.uri = '/poor-home'; return req; }
    if (uri === '/poor-home' || uri === '/poor-home/') {
      return {statusCode:301, statusDescription:'Moved Permanently',
        headers:{location:{value:'https://poorschmucks.com/' + querySuffix(req.querystring)},
          'cache-control':{value:'no-cache'}}};
    }
    // Same S3 bucket as Ugly Schmucks, so host-specific SEO files are rewritten
    // here. uglyschmucks.com keeps serving /sitemap.xml, /robots.txt, and the
    // existing /llms.txt fallback.
    var poorSeo = {
      '/sitemap.xml':'/sitemap-poor.xml',
      '/robots.txt':'/robots-poor.txt',
      '/llms.txt':'/llms-poor.txt',
      '/llms-full.txt':'/llms-full-poor.txt'
    };
    if (poorSeo[uri]) { req.uri = poorSeo[uri]; return req; }
    var poorPages = {
      '/under-20':1,'/first-date-on-a-budget':1,
      '/dating-when-broke':1,'/free-date-ideas':1
    };
    // Trailing-slash variants of real pages go to the canonical URL
    // instead of falling through to the Ugly Schmucks shell.
    if (uri.length > 1 && uri.charAt(uri.length - 1) === '/' &&
        poorPages[uri.slice(0, -1)]) {
      return {statusCode:301, statusDescription:'Moved Permanently',
        headers:{location:{value:'https://poorschmucks.com' + uri.slice(0, -1) + querySuffix(req.querystring)},
          'cache-control':{value:'no-cache'}}};
    }
    if (poorPages[uri] || uri.indexOf('/assets/') === 0 ||
        /\.(js|css|map|ico|png|jpg|jpeg|gif|svg|webp|xml|txt|json|woff|woff2|ttf)$/i.test(uri)) {
      return req;
    }
    // Unknown Poor URLs are a real 404, not the Ugly homepage shell.
    return {
      statusCode: 404,
      statusDescription: 'Not Found',
      headers: {
        'content-type': { value: 'text/html; charset=utf-8' },
        'cache-control': { value: 'no-cache' }
      },
      body: '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Page not found | Poor Schmucks</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://poorschmucks.com/"></head><body><h1>Page not found</h1><p>That URL is not a page on Poor Schmucks.</p><p><a href="https://poorschmucks.com/">Cheap date ideas that do not feel cheap</a></p></body></html>'
    };
  }

  // Bare uglyschmucks.com goes to www, keeping the path and query string
  // (UTM tags, share ids). Only reached once the bare domain points at
  // this distribution instead of GoDaddy forwarding.
  if (host === 'uglyschmucks.com') {
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: {
        location: { value: 'https://www.uglyschmucks.com' + uri + querySuffix(req.querystring) },
        'cache-control': { value: 'no-cache' }
      }
    };
  }

  // This distribution serves "/" through the error fallback when the
  // default root object is not applied. After the fallback became the
  // neutral shell, "/" has to request index.html explicitly.
  if (uri === '/') req.uri = '/index.html';

  // S3 treats ?restore= as RestoreObject and returns 405. Rewrite old
  // restore emails onto a harmless query key before the origin request.
  if (req.querystring && req.querystring.restore) {
    req.querystring.closedAccount = req.querystring.restore;
    delete req.querystring.restore;
  }

  var preview = sharePreviewRedirect(req, host, uri);
  if (preview) return preview;

  if (allowed(uri)) return req;
  return {
    statusCode: 404,
    statusDescription: 'Not Found',
    headers: {
      'content-type': { value: 'text/html; charset=utf-8' },
      'cache-control': { value: 'no-cache' }
    },
    body: '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Page not found | Ugly Schmucks</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://www.uglyschmucks.com/404"></head><body><h1>Page not found</h1><p>That URL is not a page on Ugly Schmucks.</p><p><a href="https://www.uglyschmucks.com/">Go to the homepage</a></p></body></html>'
  };
}

function sharePreviewRedirect(req, host, uri) {
  if (host !== 'www.uglyschmucks.com' && host !== 'uglyschmucks.com') return null;
  if (uri !== '/photo-roast' && uri !== '/photo-roast/') return null;
  var share = req.querystring && req.querystring.share && req.querystring.share.value;
  if (!share || !/^[A-Za-z0-9_-]{32}$/.test(share)) return null;
  var ua = '';
  if (req.headers['user-agent'] && req.headers['user-agent'].value) ua = req.headers['user-agent'].value;
  if (!isPreviewCrawler(ua)) return null;
  return {
    statusCode: 302,
    statusDescription: 'Found',
    headers: {
      location: { value: 'https://d2vsxmtba5ou2b.cloudfront.net/api/photo-roast/share/' + share + '/card' + querySuffix(req.querystring) },
      'cache-control': { value: 'no-cache' }
    }
  };
}

function isPreviewCrawler(ua) {
  ua = (ua || '').toLowerCase();
  return /facebookexternalhit|facebot|meta-externalagent|twitterbot|linkedinbot|slackbot|whatsapp|telegrambot|discordbot|redditbot|pinterest|skypeuripreview|applebot|imessage|embedly|vkshare/.test(ua);
}

function querySuffix(qs) {
  if (!qs) return '';
  var parts = [];
  for (var key in qs) {
    if (!Object.prototype.hasOwnProperty.call(qs, key)) continue;
    var item = qs[key];
    var value = item && item.value != null ? item.value : '';
    parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
  }
  return parts.length ? '?' + parts.join('&') : '';
}

function allowed(uri) {
  if (uri === '/' || uri === '/index.html' || uri === '/404.html' || uri === '/404') return true;
  if (uri.indexOf('/assets/') === 0) return true;
  if (/\.(js|css|map|ico|png|jpg|jpeg|gif|svg|webp|xml|txt|json|woff|woff2|ttf)$/i.test(uri)) return true;
  var exact = {
    '/login':1,'/doc':1,'/forgot-password':1,'/password-reset':1,'/support':1,
    '/join-completion':1,'/join-upload-photo':1,'/search':1,'/update-profile':1,
    '/messages':1,'/favorites':1,'/flirts':1,'/profile-views':1,'/upgrade':1,
    '/verify-payment':1,'/ai-profile':1,'/settings':1,'/testchat':1,
    '/profile-fix':1,'/photo-roast':1,'/poor-schmucks':1,'/poor-home':1,'/admin/moderation':1,
    '/dating-personality':1,'/dating-sunday':1,
    '/under-20':1,'/first-date-on-a-budget':1,'/dating-when-broke':1,'/free-date-ideas':1
  };
  if (exact[uri]) return true;
  if (uri.indexOf('/view-profile/') === 0) return true;
  if (uri.indexOf('/messages/') === 0) return true;
  if (uri.indexOf('/poor-schmucks/') === 0) return true;
  if (uri.indexOf('/dating-personality/') === 0) return true;
  var fix = {
    '/profile-fix/bald-men':1,'/profile-fix/short-guys':1,'/profile-fix/single-dads':1,
    '/profile-fix/over-40':1,'/profile-fix/introverts':1,'/profile-fix/hinge-prompts':1,
    '/profile-fix/roast-my-profile':1
  };
  return !!fix[uri];
}
