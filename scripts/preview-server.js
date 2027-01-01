/* Local preview server that mirrors the intended production routing:
   homepage at /, dedicated prerendered objects for public routes,
   spa-shell.html for other app routes, and 404 for unknown URLs. */
'use strict';

var fs = require('fs');
var path = require('path');
var http = require('http');

var dist = path.join(__dirname, '..', 'dist', 'dating-client-angular');
var port = Number(process.env.PORT || 4173);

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
  '.txt': 'text/plain',
  '.xml': 'application/xml'
};

var EXACT = {
  '/': 'index.html',
  '/login': 'login',
  '/support': 'support',
  '/forgot-password': 'forgot-password',
  '/password-reset': 'password-reset',
  '/doc': 'doc',
  '/404': '404.html',
  '/404.html': '404.html',
  '/profile-fix': 'profile-fix-home',
  '/photo-roast': 'photo-roast',
  '/poor-schmucks': 'poor-schmucks-home',
  '/dating-personality': 'dating-personality-home',
  '/poor-home': 'poor-home',
  '/spa-shell.html': 'spa-shell.html',
  '/under-20': 'under-20',
  '/first-date-on-a-budget': 'first-date-on-a-budget',
  '/dating-when-broke': 'dating-when-broke',
  '/free-date-ideas': 'free-date-ideas',
  '/join-completion': 'spa-shell.html',
  '/join-upload-photo': 'spa-shell.html',
  '/search': 'spa-shell.html',
  '/update-profile': 'spa-shell.html',
  '/messages': 'spa-shell.html',
  '/favorites': 'spa-shell.html',
  '/flirts': 'spa-shell.html',
  '/profile-views': 'spa-shell.html',
  '/upgrade': 'spa-shell.html',
  '/verify-payment': 'spa-shell.html',
  '/ai-profile': 'spa-shell.html',
  '/settings': 'spa-shell.html',
  '/testchat': 'spa-shell.html',
  '/admin/moderation': 'spa-shell.html'
};

function allowed(uri) {
  if (EXACT[uri]) return true;
  if (uri.indexOf('/assets/') === 0) return true;
  if (/\.(js|css|map|ico|png|jpg|jpeg|gif|svg|webp|xml|txt|json|woff|woff2|ttf)$/i.test(uri)) return true;
  if (uri.indexOf('/view-profile/') === 0) return true;
  if (uri.indexOf('/messages/') === 0) return true;
  if (uri.indexOf('/poor-schmucks/') === 0) return true;
  if (uri.indexOf('/profile-fix/') === 0) return true;
  if (uri.indexOf('/dating-personality/') === 0) return true;
  return false;
}

function sendFile(res, file, status) {
  var ext = path.extname(file).toLowerCase();
  var type = MIME[ext] || (ext ? 'application/octet-stream' : 'text/html; charset=utf-8');
  res.writeHead(status || 200, {'Content-Type': type, 'Cache-Control': 'no-store'});
  res.end(fs.readFileSync(file));
}

var server = http.createServer(function (req, res) {
  var host = (req.headers.host || '').split(':')[0];
  var uri = decodeURIComponent((req.url || '/').split('?')[0]);
  if (host === 'www.poorschmucks.com') {
    res.writeHead(301, {Location: 'http://poorschmucks.com:' + port + uri});
    return res.end();
  }
  if (host === 'poorschmucks.com' && uri === '/') uri = '/poor-home';
  if (host === 'poorschmucks.com') {
    if (uri === '/sitemap.xml') uri = '/sitemap-poor.xml';
    else if (uri === '/robots.txt') uri = '/robots-poor.txt';
    else if (uri === '/llms.txt') uri = '/llms-poor.txt';
    else if (uri === '/llms-full.txt') uri = '/llms-full-poor.txt';
  }

  if (!allowed(uri) && uri !== '/index.html') {
    var notFound = path.join(dist, '404.html');
    if (fs.existsSync(notFound)) return sendFile(res, notFound, 404);
    res.writeHead(404, {'Content-Type': 'text/html; charset=utf-8'});
    return res.end('Page not found');
  }

  var rel = EXACT[uri];
  if (!rel) {
    if (uri.indexOf('/poor-schmucks/') === 0 || uri.indexOf('/profile-fix/') === 0 || uri.indexOf('/dating-personality/') === 0) rel = uri.slice(1);
    else if (uri.indexOf('/view-profile/') === 0 || uri.indexOf('/messages/') === 0) rel = 'spa-shell.html';
    else rel = uri.slice(1);
  }
  var file = path.normalize(path.join(dist, rel));
  if (file.indexOf(dist) !== 0 || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    var shell = path.join(dist, 'spa-shell.html');
    if (fs.existsSync(shell)) return sendFile(res, shell, 200);
    res.writeHead(404);
    return res.end('missing');
  }
  sendFile(res, file, 200);
});

server.listen(port, '0.0.0.0', function () {
  console.log('preview server on http://127.0.0.1:' + port);
});
