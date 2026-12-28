#!/usr/bin/env bash
set -euo pipefail
set +x
umask 077
cd "$HOME/MrMJ-Cloudflare"
export WRANGLER_SEND_METRICS=false
test -x ./node_modules/.bin/wrangler
tmp=$(mktemp -d ./ops.XXXXXXXX)
trap 'rm -rf -- "$tmp"' EXIT
base="https://raw.githubusercontent.com/mrmj888/Mr.majong/$1/cloudflare-staff"
for file in worker.js test.mjs; do curl -fsSL "$base/$file" -o "$tmp/$file"; done
(
cd "$tmp"
echo '0a174c322033cb52a0b13cce4c9681a4265ca622d073d5f75773629db01fac74  worker.js' | sha256sum -c -
echo 'a2f2392c305b2bbfe6b04b63c0000145d96f17cc777539099c568c6777fbfde5  test.mjs' | sha256sum -c -
node test.mjs
)
node -e "const c=require('./wrangler.json'); if(c.name!=='mrmj-staff-auth'||c.account_id!=='582913b2bc218298308bc2c82fea3026'||c.main!=='worker.js')process.exit(1)"
gcloud iam roles describe MrMJStaffReset --project=mr-majong --format=json | python3 -c 'import json,sys; p=set(json.load(sys.stdin)["includedPermissions"]);assert p-{"firebaseauth.users.delete"}=={"firebaseauth.users.get","firebaseauth.users.update"}'
read -rsp 'Cloudflare Token: ' CLOUDFLARE_API_TOKEN </dev/tty
echo
test -n "$CLOUDFLARE_API_TOKEN"
CLOUDFLARE_API_TOKEN="$CLOUDFLARE_API_TOKEN" ./node_modules/.bin/wrangler deploy "$tmp/worker.js" --config wrangler.json --compatibility-flags fetch_redirect_error --keep-vars --var RESET_ENABLED:yes --var DELETE_ENABLED:yes
unset CLOUDFLARE_API_TOKEN
cp "$tmp/worker.js" worker.js
cp "$tmp/test.mjs" test.mjs
gcloud iam roles update MrMJStaffReset --project=mr-majong --add-permissions=firebaseauth.users.delete --quiet
curl -fsS --retry 3 --retry-delay 3 -H 'Origin: https://mrmj888.github.io' https://mrmj-staff-auth.qwe940315.workers.dev/deleteStaffAccount | grep -q staff-delete-ready
echo 'DEPLOY OK - Revoke temporary Cloudflare token now'
