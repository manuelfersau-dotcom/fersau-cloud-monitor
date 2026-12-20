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
echo "Reanudando configuración de FersauCapacityCF"
lookup() {
  oci iam "$1" list --compartment-id "$root" --all |
  jq -ser --arg n "$name" --arg d "$desc" '
    [.[0].data[]? | select(.name==$n or .name==("Default/"+$n))] |
    if length==0 then "NEW"
    elif length==1 and .[0].description==$d then .[0].id
    else error("Identidad existente distinta. Revisa IAM.") end'
}
gid=$(lookup group)
if [[ $gid == NEW ]]; then
  gid=$(oci iam group create --name "$name" --description "$desc" --query data.id --raw-output)
fi
uid=$(lookup user)
if [[ $uid == NEW ]]; then
  read -r -p "Correo que controlas para el usuario de Oracle: " email
  [[ $email =~ ^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$ ]] || { echo "Correo inválido"; exit 1; }
  uid=$(oci iam user create --name "$name" --description "$desc" --email "$email" --query data.id --raw-output)
  unset email
fi
[[ $uid == ocid1.user.* && $gid == ocid1.group.* ]] || exit 1
members=$(oci iam group list-users --group-id "$gid" --all)
if [[ $(jq -s '.[0].data|length' <<<"$members") == 0 ]]; then
  oci iam group add-user --group-id "$gid" --user-id "$uid" >/dev/null
else
  jq -e --arg u "$uid" '(.data|length)==1 and .data[0].id==$u' <<<"$members" >/dev/null || { echo "Grupo con otros miembros"; exit 1; }
fi
rules=$(jq -cn --arg rule "Allow group id $gid to manage all-resources in tenancy where all {request.permission = 'COMPUTE_CAPACITY_REPORT_CREATE', request.operation = 'CreateComputeCapacityReport', request.region = 'SCL'}" '[$rule]')
pid=$(lookup policy)
if [[ $pid == NEW ]]; then
  oci iam policy create --compartment-id "$root" --name "$name" --description "$desc" --statements "$rules" >/dev/null
else
  oci iam policy get --policy-id "$pid" | jq -e --argjson r "$rules" '.data.statements==$r' >/dev/null || { echo "Política diferente"; exit 1; }
fi
keys=$(oci iam user api-key list --user-id "$uid" --all)
fp=$(jq -sr --rawfile pub "$dir/key.pem" '
  def clean: gsub("[[:space:]]";"");
  [.[0].data[]? | select(((."key-value" // "")|clean)==($pub|clean)) | .fingerprint][0] // empty
' <<<"$keys")
if [[ -z $fp ]]; then
  fp=$(oci iam user api-key upload --user-id "$uid" --key-file "$dir/key.pem" --query data.fingerprint --raw-output)
fi
[[ $fp =~ ^([[:xdigit:]]{2}:){15}[[:xdigit:]]{2}$ ]] || { echo "Oracle no devolvió una huella válida"; exit 1; }
jq -cn --arg root "$root" --arg user "$uid" --arg ad "$ad" --arg fp "$fp" '{root:$root,user:$user,ad:$ad,fp:$fp}' > "$dir/config"
if gh api "repos/$repo/contents/cloudflare/identity.json" -H "Accept: application/vnd.github.raw+json" > "$dir/existing" 2>/dev/null && cmp -s "$dir/existing" "$dir/config"; then
  echo "VINCULACIÓN PREPARADA"
  exit 0
fi
gh api -X PUT "repos/$repo/contents/cloudflare/identity.json" -f message="Registrar identificadores OCI de consulta sin claves privadas" -f content="$(base64 -w0 "$dir/config")" >/dev/null
echo "VINCULACIÓN PREPARADA"
