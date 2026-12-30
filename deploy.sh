#!/bin/bash
# Deploys main to https://fan.zexy.live. Netlify builds every push; this checks first, then waits for the result.
# Run it again to retry a failed build.
set -euo pipefail
cd "$(dirname "$0")"
SITE=8132679e-5f6f-42b4-8d83-80b8ff245110

[ "$(git branch --show-current)" = main ] || { echo "❌ Switch to main first"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "❌ Commit your changes first"; exit 1; }

echo "🔎 Types and tests"
npx tsc --noEmit
npm test

git push origin main
SHA=$(git rev-parse HEAD)

# Prints "<state> <deploy id>" of this commit's newest production deploy
latest() {
    netlify api listSiteDeploys --data "{\"site_id\":\"$SITE\",\"per_page\":20}" | node -e '
        const d = JSON.parse(require("fs").readFileSync(0)).find(d => d.commit_ref === process.argv[1] && d.context === "production");
        console.log(d ? d.state + " " + d.id : "waiting -")' "$SHA"
}

read -r STATE FAILED < <(latest)
if [ "$STATE" = error ]; then
    echo "🔁 The last build of this commit failed, trying again"
    netlify api createSiteBuild --data "{\"site_id\":\"$SITE\"}" >/dev/null
else
    FAILED=none
fi

echo "⏳ Waiting for Netlify"
for _ in $(seq 90); do
    read -r STATE ID < <(latest)
    if [ "$STATE" = ready ]; then echo "✅ Live: https://fan.zexy.live"; exit; fi
    if [ "$STATE" = error ] && [ "$ID" != "$FAILED" ]; then
        echo "❌ Build failed. The old version is still live. Log:"
        echo "   NETLIFY_SITE_ID=$SITE netlify logs --source deploy --deploy-id $ID --since 1h"
        exit 1
    fi
    sleep 10
done
echo "❌ No result after 15 minutes, check https://app.netlify.com"
exit 1
