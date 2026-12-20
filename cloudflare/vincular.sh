#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"
repo=manuelfersau-dotcom/fersau-cloud-monitor
[[ $(gh api repos/$repo --jq .private) == true ]] || exit 1
umask 077
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
cat > "$dir/key.pem" <<'KEY'
-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAzJOXmqo4YbbJ2W+CpzYN
Ko8Hj3d6pFLcwBcaexZKOsfbjm7i2pwweBS8hlAI9cNi4pP/LAqyLOQTx2LBJo/H
PVOb+mM17sqCt3iZPI5vRKEM8Dw3dKi0UP+YbI3DggUMi4dhlPIOy6fQVdGLz0Hv
MbrcmE/qJPuLbyEVD2eQq+B66wkRRILq8l7UzUiO5+cakXJlB36djJvzx2rK+wHn
s4aqOddb3RdOo6CnCzeA7EQ+/FBsF6gxJqh8kaFAQAdObLpwC7h6qVl9gnwDrl2I
Lc+EgXSr0T+UqwfcPwGi7j0aH+EpNjcZjmI0CAiKPZzK3X1HMY+tQOhBzu7NuMcs
bQIDAQAB
-----END PUBLIC KEY-----
KEY
openssl pkey -pubin -in "$dir/key.pem" -noout
info=$(oci iam availability-domain list --region sa-santiago-1)
root=$(jq -r '.data[0]."compartment-id"' <<<"$info")
ad=$(jq -r '.data[0].name' <<<"$info")
[[ $root == ocid1.tenancy.* && $ad == *:SA-SANTIAGO-1-AD-1 ]] || exit 1
name=FersauCapacityCF
desc="FERSAU Cloudflare Santiago capacity reports only"
echo "Creando identidad exclusiva de consulta"
gid=$(oci iam group create --name "$name" --description "$desc" --query data.id --raw-output)
uid=$(oci iam user create --name "$name" --description "$desc" --query data.id --raw-output)
oci iam group add-user --group-id "$gid" --user-id "$uid" >/dev/null
rules=$(jq -cn --arg rule "Allow group id $gid to manage all-resources in tenancy where all {request.permission = 'COMPUTE_CAPACITY_REPORT_CREATE', request.operation = 'CreateComputeCapacityReport', request.region = 'SCL'}" '[$rule]')
oci iam policy create --compartment-id "$root" --name "$name" --description "$desc" --statements "$rules" >/dev/null
fp=$(oci iam user api-key upload --user-id "$uid" --key-file "$dir/key.pem" --query data.fingerprint --raw-output)
jq -cn --arg root "$root" --arg user "$uid" --arg ad "$ad" --arg fp "$fp" '{root:$root,user:$user,ad:$ad,fp:$fp}' > "$dir/config"
gh api -X PUT "repos/$repo/contents/cloudflare/identity.json" -f message="Registrar identificadores OCI de consulta sin claves privadas" -f content="$(base64 -w0 "$dir/config")" >/dev/null
echo "VINCULACIÓN PREPARADA"
