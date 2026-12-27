// The file contents for the current environment will overwrite these during build.
// The build system defaults to the dev environment which uses `environment.ts`, but if you do
// `ng build --env=prod` then `environment.prod.ts` will be used instead.
// The list of which env maps to which file can be found in `.angular-cli.json`.

export const environment = {
  production: false,
  apiUrl: 'https://d2vsxmtba5ou2b.cloudfront.net/api',
  // Phase 2 contextual paywall + proposed pricing tiers. OFF until Joey
  // approves AND the API serves the proposed prices (see common/paywall.ts).
  paywallV2Enabled: true,
  aiProfileEnabled: true,
  schmuckFixCheckoutEnabled: false
  //apiUrl: 'http://localhost:8080/api'
};
