#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"
repo=manuelfersau-dotcom/fersau-cloud-monitor
echo "Últimas ejecuciones de GitHub"
gh run list -R "$repo" -w monitor.yml -L 8 --json createdAt,status,conclusion --jq '.[]|[.createdAt,.status,.conclusion]|@tsv' || true
region=sa-santiago-1
ad=$(oci iam availability-domain list --region "$region" --query 'data[0].name' --raw-output)
root=$(oci iam availability-domain list --region "$region" --query 'data[0]."compartment-id"' --raw-output)
[[ "$ad" == *:SA-SANTIAGO-1-AD-1 && "$root" == ocid1.tenancy.* ]] || { echo "Verifica la región y la tenencia"; exit 1; }
for key in total-free-storage-gb-regional standard-a1-core-regional-count standard-a1-memory-regional-count; do
  service=compute
  if [[ "$key" == total* ]]; then service=block-storage; fi
  echo "$key"
  oci limits resource-availability get --region "$region" --compartment-id "$root" --service-name "$service" --limit-name "$key" --query 'data.{uso:used,disponible:available}' 2>/dev/null || echo "Sin datos de cuota"
done
echo "Capacidad AMD Micro en Santiago"
oci compute compute-capacity-report create --region "$region" --compartment-id "$root" --availability-domain "$ad" --shape-availabilities '[{"instanceShape":"VM.Standard.E2.1.Micro"}]' --query 'data."shape-availabilities"[0]."availability-status"' --raw-output 2>/dev/null || echo "Informe AMD no disponible"
