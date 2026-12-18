#!/usr/bin/env bash
set -euo pipefail
umask 077
export PATH="$HOME/.local/bin:$PATH"
repo=manuelfersau-dotcom/fersau-cloud-monitor
cd "$HOME/fersau-cloud"
test "$(gh api repos/$repo --jq .private)" = true
test "$(gh api user --jq .login)" = manuelfersau-dotcom
if [[ ${1:-} == pausa ]]; then
  gh variable set AUTO -R "$repo" -b NO
  echo "Creación desactivada para próximas ejecuciones. Revisa ejecuciones en curso y retira FersauLaunchA1 en OCI para revocar los permisos."
  exit
fi
if [[ ${1:-} == telegram ]]; then
python3 /dev/fd/3 3<<'PY'
import getpass,urllib.request as net,json,secrets,subprocess,re
token=getpass.getpass('Token de tu bot personal de BotFather (oculto): ').strip()
if not re.fullmatch(r'[0-9]+:[a-zA-Z0-9_-]+',token):raise SystemExit('Formato inválido')
def call(method):
 try:
  with net.urlopen('https://api.telegram.org/bot'+token+'/'+method,timeout=15) as r:return json.load(r)['result']
 except Exception:raise SystemExit('Telegram no respondió. Verifica el token y usa un bot exclusivo sin webhook.')
bot=call('getMe')['username']
if bot.lower()!='fersaucloudmonitorbot':raise SystemExit('El token pertenece a otro bot. Usa FersauCloudMonitorBot.')
nonce='fersau-'+secrets.token_hex(10)
print('Envía desde tu cuenta en el chat privado https://t.me/'+bot+' el siguiente mensaje:')
print(nonce)
input('Tras enviarlo pulsa Enter aquí ')
ids={m['chat']['id'] for u in call('getUpdates') for m in [u.get('message',{})] if m.get('text')==nonce and m['chat']['type']=='private'}
if len(ids)!=1:raise SystemExit('No se identificó un único chat. Repite con un bot dedicado.')
for name,value in [('TG_TOKEN',token),('TG_CHAT',str(ids.pop()))]:
 subprocess.run(['gh','secret','set',name,'-R','manuelfersau-dotcom/fersau-cloud-monitor'],input=value,text=True,check=True)
PY
gh workflow run monitor.yml -R "$repo" --ref main
exit
fi
if [[ ${1:-} != activar ]];then echo 'Usa activar, pausa o telegram';exit 1;fi
test -s subnet_id.txt && test -s imagen_id.txt || exit 1
C="${OCI_TENANCY:?}"
oci network subnet get --region sa-santiago-1 --subnet-id "$(cat subnet_id.txt)" --output json |
jq -e --arg c "$C" '.data|."compartment-id"==$c and ."display-name"=="FERSAU-SUBNET" and ."lifecycle-state"=="AVAILABLE"' >/dev/null
group='Default/FersauCloudMonitor'
rules=$(jq -cn --arg g "$group" '[
"Allow group \($g) to read all-resources in tenancy where request.operation = \u0027GetResourceAvailability\u0027",
"Allow group \($g) to read instance-images in tenancy where all {request.operation = \u0027GetImage\u0027, request.region = \u0027SCL\u0027}",
"Allow group \($g) to manage instances in tenancy where all {request.operation = \u0027LaunchInstance\u0027, request.region = \u0027SCL\u0027}",
"Allow group \($g) to read instance-images in tenancy where all {request.operation = \u0027LaunchInstance\u0027, request.region = \u0027SCL\u0027}",
"Allow group \($g) to use vnics in tenancy where all {request.operation = \u0027LaunchInstance\u0027, request.region = \u0027SCL\u0027}",
"Allow group \($g) to use subnets in tenancy where all {request.operation = \u0027LaunchInstance\u0027, request.region = \u0027SCL\u0027}"
]')
echo "$rules" | jq -r '.[]'
echo 'Estos permisos permiten lanzar instancias en Santiago en toda la tenencia. Solo el código limita el tamaño y la cantidad. Podrían existir cargos.'
read -rp 'Escribe ACTIVAR para habilitar una solicitud A1 2/12/80 sin IP pública: ' ok
[[ "$ok" == ACTIVAR ]] || exit 1
pol=$(oci iam policy list -c "$C" --name FersauLaunchA1 --all --output json)
if [[ -z "$pol" ]] || jq -e '.data|length==0' <<<"$pol" >/dev/null;then
 oci iam policy create -c "$C" --name FersauLaunchA1 --description 'Fersau Monitor A1 Santiago' --statements "$rules" --wait-for-state ACTIVE >/dev/null
else
 jq -e --argjson rules "$rules" '(.data|length)==1 and .data[0].statements==$rules and .data[0]."lifecycle-state"=="ACTIVE"' <<<"$pol" >/dev/null || { echo 'Revisa la política existente';exit 1; }
fi
gh variable set AUTO -R "$repo" -b YES
gh workflow run monitor.yml -R "$repo" --ref main
echo 'AUTO habilitado. Revisa GitHub Actions y el panel.'
