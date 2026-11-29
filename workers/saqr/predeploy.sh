#!/bin/sh
# Run BEFORE every `wrangler deploy`. Fails if a required binding is missing from wrangler.toml.
# A deploy without the KV binding takes admin, /live and the chat down (Error 1101).
cd "$(dirname "$0")" || exit 1
ok=1
for b in SAQR_CHATS; do
  grep -q "binding *= *\"$b\"" wrangler.toml || { echo "MISSING binding $b in wrangler.toml"; ok=0; }
done
grep -q "^id *= *\"[0-9a-f]\{32\}\"" wrangler.toml || { echo "MISSING kv namespace id in wrangler.toml"; ok=0; }
node --check worker.js || ok=0
[ $ok = 1 ] && echo "predeploy OK" || { echo "predeploy FAILED: do not deploy"; exit 1; }
