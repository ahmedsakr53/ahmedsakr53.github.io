#!/bin/sh
# Run AFTER every deploy. Usage: ./smoke.sh   (exit 1 = a required check failed -> run: npx wrangler rollback)
W=${WORKER_URL:-https://saqr-ahmed.ahmedsakr5326.workers.dev}
bad=0
for p in admin live chat/status; do
  c=$(curl -s -o /dev/null -w '%{http_code}' "$W/$p"); echo "$p $c"; [ "$c" = 200 ] || bad=1
done
curl -s "$W/live" | grep -q '"ok":true' || { echo "/live body not ok"; bad=1; }
r=$(curl -s -X POST "$W/chat" -H 'content-type: application/json' -H 'Origin: https://ahmedsakr53.github.io' -d '{"messages":[{"role":"user","content":"hi"}]}')
echo "$r" | grep -q '"reply"' || { echo "chat failed"; bad=1; }
[ $bad = 0 ] && echo "smoke OK" || { echo "smoke FAILED: restore last good release with: npx wrangler rollback"; exit 1; }
