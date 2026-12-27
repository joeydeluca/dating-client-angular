// CloudFront Function (viewer-request) for distribution E3SP3XCFM7I566.
// Attach once UI-account (510473972944) CLI/browser access is available:
//  - www.poorschmucks.com -> 301 https://poorschmucks.com<uri>
//  - poorschmucks.com/    -> rewrite to /poor-home (prerendered poor home)
//  - poorschmucks.com/<slug> served as-is (prerendered objects exist)
function handler(event) {
  var req = event.request, host = req.headers.host.value;
  if (host === 'www.poorschmucks.com') {
    return {statusCode:301, statusDescription:'Moved Permanently',
      headers:{location:{value:'https://poorschmucks.com' + req.uri}}};
  }
  if (host === 'poorschmucks.com' && req.uri === '/') req.uri = '/poor-home';
  return req;
}
