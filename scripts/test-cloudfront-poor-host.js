/* Local checks for scripts/cloudfront-poor-host.js. Node 12 compatible. */
'use strict';

var fs = require('fs');
var path = require('path');
var vm = require('vm');

var src = fs.readFileSync(path.join(__dirname, 'cloudfront-poor-host.js'), 'utf8');
var context = {};
vm.createContext(context);
vm.runInContext(src + '\nthis.handler = handler;', context);

function request(host, uri, query) {
  return context.handler({
    request: {
      headers: { host: { value: host } },
      uri: uri,
      querystring: query || {}
    }
  });
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function rewritten(host, uri, expected) {
  var out = request(host, uri);
  assert(out && out.uri === expected, host + uri + ' rewrote to ' + (out && out.uri) + ', expected ' + expected);
}

rewritten('poorschmucks.com', '/', '/poor-home');
rewritten('poorschmucks.com', '/sitemap.xml', '/sitemap-poor.xml');
rewritten('poorschmucks.com', '/robots.txt', '/robots-poor.txt');
rewritten('poorschmucks.com', '/llms.txt', '/llms-poor.txt');
rewritten('poorschmucks.com', '/llms-full.txt', '/llms-full-poor.txt');

var poorHome = request('poorschmucks.com', '/under-20');
assert(poorHome.uri === '/under-20', 'poor guide path should pass through');

var poorAsset = request('poorschmucks.com', '/sitemap-poor.xml');
assert(poorAsset.uri === '/sitemap-poor.xml', 'poor sitemap file should stay reachable');

var uglySitemap = request('www.uglyschmucks.com', '/sitemap.xml');
assert(uglySitemap.uri === '/sitemap.xml', 'ugly sitemap must stay unchanged');

var uglyRobots = request('www.uglyschmucks.com', '/robots.txt');
assert(uglyRobots.uri === '/robots.txt', 'ugly robots must stay unchanged');

var uglyLlms = request('www.uglyschmucks.com', '/llms.txt');
assert(uglyLlms.uri === '/llms.txt', 'ugly llms path should stay unchanged');

var uglyRoot = request('www.uglyschmucks.com', '/');
assert(uglyRoot.uri === '/index.html', 'ugly root should request index.html');

var wwwPoor = request('www.poorschmucks.com', '/sitemap.xml');
assert(wwwPoor.statusCode === 301, 'www.poorschmucks.com should redirect');
assert(wwwPoor.headers.location.value === 'https://poorschmucks.com/sitemap.xml', 'www poor redirect should keep the path');

console.log('cloudfront-poor-host checks passed');
