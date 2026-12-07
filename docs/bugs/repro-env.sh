# Shared setup for the reproductions in docs/bugs/. Needs bash, curl and Node.js (already a ShopGuard prerequisite).
#
#   source docs/bugs/repro-env.sh
#
# Registers two throwaway customers (A and B) on the local Juice Shop and exports their ids, tokens and basket ids.
# Never point it at a shop you do not host.

BASE="${SG_BASE_URL:-http://localhost:3000}"
PREFIX="${SG_REPRO_PREFIX:-repro-$(date +%s)}"
PASSWORD='Sg-repro!Aa9x'

# Reads JSON on stdin and prints the value at a dotted path, e.g. `jget authentication.token` or `jget data.0.id`.
jget() {
  node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{let v=JSON.parse(s);for(const k of process.argv[1].split(".").filter(Boolean))v=v?.[k];console.log(typeof v==="object"?JSON.stringify(v):v)})' "$1"
}

# register <email> <password>: creates a customer through the public registration API and prints its id.
register() {
  curl -s -X POST "$BASE/api/Users" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$2\",\"passwordRepeat\":\"$2\"}" | jget data.id
}

# login <email> <password>: prints the login response ({ authentication: { token, bid, umail } }).
login() {
  curl -s -X POST "$BASE/rest/user/login" -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"$2\"}"
}

EMAIL_A="sg+$PREFIX-a@shopguard.test"
EMAIL_B="sg+$PREFIX-b@shopguard.test"
ID_A=$(register "$EMAIL_A" "$PASSWORD")
ID_B=$(register "$EMAIL_B" "$PASSWORD")
LOGIN_A=$(login "$EMAIL_A" "$PASSWORD")
LOGIN_B=$(login "$EMAIL_B" "$PASSWORD")
TOKEN_A=$(echo "$LOGIN_A" | jget authentication.token)
TOKEN_B=$(echo "$LOGIN_B" | jget authentication.token)
BID_A=$(echo "$LOGIN_A" | jget authentication.bid)
BID_B=$(echo "$LOGIN_B" | jget authentication.bid)
export BASE EMAIL_A EMAIL_B PASSWORD ID_A ID_B TOKEN_A TOKEN_B BID_A BID_B

echo "customer A: id=$ID_A basket=$BID_A ($EMAIL_A)"
echo "customer B: id=$ID_B basket=$BID_B ($EMAIL_B)"
