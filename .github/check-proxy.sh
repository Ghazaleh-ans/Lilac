#!/usr/bin/env bash
# Checks a Lilac that runs with COMPOSE_PROFILES=online and BETTER_AUTH_URL=https://localhost.
set -euo pipefail

fail() { echo "FAILED: $1"; docker compose logs --tail 50 app proxy; exit 1; }
expect() { [[ $2 == $3 ]] && echo "ok: $1" || fail "$1, got: $2"; }

auth=https://localhost/api/auth
json=(-sk -H "Content-Type: application/json" -H "Origin: https://localhost")
email="proxy-$RANDOM$RANDOM@example.com"
right="{\"email\":\"$email\",\"password\":\"lilac-petal\"}"

curl -skf --retry 60 --retry-delay 1 --retry-all-errors -o /dev/null https://localhost/login || fail "Lilac doesn't start"

expect "the app's port is open only on this computer" "$(docker compose port app 3000)" "127.0.0.1:*"
expect "http leads to https" "$(curl -s -o /dev/null -w '%{redirect_url}' http://localhost/login)" "https://localhost/login"

curl "${json[@]}" -f -o /dev/null -d "{\"name\":\"Lena\",\"email\":\"$email\",\"password\":\"lilac-petal\"}" $auth/sign-up/email || fail "sign-up"

tries=""
for i in 1 2 3 4; do
  tries+=$(curl "${json[@]}" -o /dev/null -w '%{http_code} ' -H "x-forwarded-for: 203.0.113.$i" -d "${right/petal/wrong}" $auth/sign-in/email)
done
expect "the fourth try is refused, also with made-up addresses" "$tries" "401 401 401 429 "

# The app's container has another address than this computer, so it counts as another visitor.
other=$(docker run --rm --network "container:$(docker compose ps -q app)" curlimages/curl \
  "${json[@]}" -i --connect-to localhost:443:proxy:443 -d "$right" $auth/sign-in/email)
expect "another visitor can still log in" "$other" "HTTP/2 200*"
expect "the login cookie is Secure" "$(grep -i '^set-cookie:.*session_token' <<<"$other")" "*; Secure*"
