#!/bin/bash
# Upload the production build to s3://dating-client with cache headers.
# Hashed JS/CSS stay cached for a year. HTML and SEO text files stay short.
# CircleCI runs this on master. Do not run it by hand unless you mean to deploy.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="$ROOT/dist/dating-client-angular"
BUCKET="s3://dating-client"
LONG_CACHE="public, max-age=31536000, immutable"
SHORT_CACHE="public, max-age=60, must-revalidate"
TEXT_CACHE="public, max-age=300, must-revalidate"

if [ ! -d "$DIST" ]; then
  echo "Missing $DIST; build and prerender first."
  exit 1
fi

HTML_EXCLUDES=(
  --exclude login
  --exclude support
  --exclude forgot-password
  --exclude password-reset
  --exclude doc
  --exclude under-20
  --exclude first-date-on-a-budget
  --exclude dating-when-broke
  --exclude free-date-ideas
  --exclude poor-home
  --exclude poor-schmucks-home
  --exclude 'poor-schmucks/*'
  --exclude profile-fix
  --exclude profile-fix-home
  --exclude 'profile-fix/*'
  --exclude photo-roast
  --exclude dating-sunday
  --exclude dating-personality-home
  --exclude 'dating-personality/*'
  --exclude 404.html
  --exclude '*.html'
)

echo "Syncing hashed and static assets"
aws s3 sync "$DIST" "$BUCKET" --delete \
  "${HTML_EXCLUDES[@]}" \
  --exclude '*.txt' \
  --exclude '*.xml' \
  --exclude '*.json' \
  --cache-control "$LONG_CACHE" \
  --metadata-directive REPLACE

echo "Syncing SEO and JSON files"
aws s3 sync "$DIST" "$BUCKET" --delete \
  --exclude '*' \
  --include '*.txt' \
  --include '*.xml' \
  --include '*.json' \
  --cache-control "$TEXT_CACHE" \
  --metadata-directive REPLACE

echo "Uploading HTML shells and prerendered pages"
aws s3 sync "$DIST" "$BUCKET" \
  --exclude '*' \
  --include '*.html' \
  --cache-control "$SHORT_CACHE" \
  --content-type 'text/html; charset=utf-8' \
  --metadata-directive REPLACE

HTML_OBJECTS=(
  login support forgot-password password-reset doc
  under-20 first-date-on-a-budget dating-when-broke free-date-ideas
  poor-home
  poor-schmucks/under-20 poor-schmucks/first-date-on-a-budget
  poor-schmucks/dating-when-broke poor-schmucks/free-date-ideas
  profile-fix/bald-men profile-fix/short-guys profile-fix/single-dads
  profile-fix/over-40 profile-fix/introverts profile-fix/hinge-prompts
  profile-fix/roast-my-profile photo-roast dating-sunday
  dating-personality/coffee-shop-philosopher dating-personality/chaos-gremlin
  dating-personality/slow-burn-romantic dating-personality/hype-friend
  dating-personality/quiet-spark dating-personality/adventure-snack
  404.html
)

for f in "${HTML_OBJECTS[@]}"; do
  aws s3 cp "$DIST/$f" "$BUCKET/$f" \
    --content-type 'text/html; charset=utf-8' \
    --cache-control "$SHORT_CACHE" \
    --metadata-directive REPLACE
done

aws s3 cp "$DIST/profile-fix-home" "$BUCKET/profile-fix" \
  --content-type 'text/html; charset=utf-8' \
  --cache-control "$SHORT_CACHE" \
  --metadata-directive REPLACE
aws s3 cp "$DIST/poor-schmucks-home" "$BUCKET/poor-schmucks" \
  --content-type 'text/html; charset=utf-8' \
  --cache-control "$SHORT_CACHE" \
  --metadata-directive REPLACE
aws s3 cp "$DIST/dating-personality-home" "$BUCKET/dating-personality" \
  --content-type 'text/html; charset=utf-8' \
  --cache-control "$SHORT_CACHE" \
  --metadata-directive REPLACE

# Existing objects keep old metadata unless it is rewritten in place.
# Hashed filenames often stay the same across deploys that only change HTML.
echo "Refreshing Cache-Control on hashed JS/CSS already in the bucket"
aws s3 cp "$BUCKET" "$BUCKET" --recursive \
  --exclude '*' --include '*.js' \
  --metadata-directive REPLACE \
  --cache-control "$LONG_CACHE" \
  --content-type 'application/javascript; charset=utf-8'
aws s3 cp "$BUCKET" "$BUCKET" --recursive \
  --exclude '*' --include '*.css' \
  --metadata-directive REPLACE \
  --cache-control "$LONG_CACHE" \
  --content-type 'text/css; charset=utf-8'

echo "Refreshing Cache-Control on HTML already in the bucket"
aws s3 cp "$BUCKET" "$BUCKET" --recursive \
  --exclude '*' --include '*.html' \
  --metadata-directive REPLACE \
  --cache-control "$SHORT_CACHE" \
  --content-type 'text/html; charset=utf-8'

for f in "${HTML_OBJECTS[@]}" profile-fix poor-schmucks dating-personality; do
  aws s3 cp "$BUCKET/$f" "$BUCKET/$f" \
    --metadata-directive REPLACE \
    --cache-control "$SHORT_CACHE" \
    --content-type 'text/html; charset=utf-8'
done

echo "Refreshing Cache-Control on SEO text files"
aws s3 cp "$BUCKET" "$BUCKET" --recursive \
  --exclude '*' --include '*.txt' \
  --metadata-directive REPLACE \
  --cache-control "$TEXT_CACHE" \
  --content-type 'text/plain; charset=utf-8'
aws s3 cp "$BUCKET" "$BUCKET" --recursive \
  --exclude '*' --include '*.xml' \
  --metadata-directive REPLACE \
  --cache-control "$TEXT_CACHE" \
  --content-type 'application/xml'

echo "S3 deploy finished"
