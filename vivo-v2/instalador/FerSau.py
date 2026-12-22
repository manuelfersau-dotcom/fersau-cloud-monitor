"""FerSau 2.1 · Desarrollado por @webdesing.fersau https://www.instagram.com/webdesing.fersau/"""
import sys,json,http.client,getpass,secrets,warnings
from http.cookies import SimpleCookie
from urllib.parse import quote
FLOW={'name': 'FerSau · Vivo 2.1 local', 'nodes': [{'name': 'Probar ahora', 'id': '2357c737-82ea-4105-a72d-bf804741fe42', 'type': 'n8n-nodes-base.manualTrigger', 'typeVersion': 1, 'position': [0, 0], 'parameters': {}}, {'name': 'Cada 5 minutos', 'id': 'dff488e1-4af1-433e-9d59-2bbe086c4adb', 'type': 'n8n-nodes-base.scheduleTrigger', 'typeVersion': 1.2, 'position': [0, 190], 'parameters': {'rule': {'interval': [{'field': 'minutes', 'minutesInterval': 5}]}}}, {'name': 'Estado n8n', 'id': '8902ab79-54ee-4cef-81b2-e228b60b2e75', 'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': [210, 80], 'parameters': {'url': 'http://127.0.0.1:5678/healthz/readiness', 'options': {'timeout': 9000, 'redirect': {'redirect': {'followRedirects': False}}, 'response': {'response': {'fullResponse': True, 'neverError': True, 'responseFormat': 'json'}}}}, 'onError': 'continueRegularOutput'}, {'name': 'Acceso lector', 'id': '985e9ad4-f40f-4d8f-b6a8-e036732e68df', 'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': [420, 80], 'parameters': {'url': 'http://127.0.0.1:8800/api/login', 'options': {'timeout': 9000, 'redirect': {'redirect': {'followRedirects': False}}, 'response': {'response': {'fullResponse': True, 'neverError': False, 'responseFormat': 'json'}}}, 'method': 'POST', 'authentication': 'genericCredentialType', 'genericAuthType': 'httpCustomAuth', 'sendBody': True, 'specifyBody': 'json', 'jsonBody': '{}'}}, {'name': 'Estado vivo', 'id': 'fa778894-8ae3-4129-aab8-183a8c0aef36', 'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': [630, 80], 'parameters': {'url': 'http://127.0.0.1:8800/api/status', 'options': {'timeout': 9000, 'redirect': {'redirect': {'followRedirects': False}}, 'response': {'response': {'fullResponse': True, 'neverError': True, 'responseFormat': 'json'}}}, 'sendHeaders': True, 'headerParameters': {'parameters': [{'name': 'Cookie', 'value': "={{ (()=>{const a=$('Acceso lector').first().json;const c=[a.headers['set-cookie']].flat().find(v=>v?.startsWith('homedroid_session='));if(a.body.role!=='viewer'||!c)throw new Error('Usa solo Viewer password');return c.split(';')[0]})() }}"}]}}, 'onError': 'continueRegularOutput'}, {'name': 'Cerrar sesión', 'id': '4da938ca-06c1-4ad9-971d-7986a5f44353', 'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': [840, 80], 'parameters': {'url': 'http://127.0.0.1:8800/api/logout', 'options': {'timeout': 9000, 'redirect': {'redirect': {'followRedirects': False}}, 'response': {'response': {'fullResponse': True, 'neverError': True, 'responseFormat': 'json'}}}, 'sendHeaders': True, 'headerParameters': {'parameters': [{'name': 'Cookie', 'value': "={{ (()=>{const a=$('Acceso lector').first().json;const c=[a.headers['set-cookie']].flat().find(v=>v?.startsWith('homedroid_session='));if(a.body.role!=='viewer'||!c)throw new Error('Usa solo Viewer password');return c.split(';')[0]})() }}"}]}, 'method': 'POST'}}, {'name': 'Resultado', 'id': '822cb4ac-19e0-416e-b4b3-e7a78f0ceb2b', 'type': 'n8n-nodes-base.set', 'typeVersion': 3.4, 'position': [1050, 80], 'parameters': {'mode': 'raw', 'jsonOutput': '={{ JSON.stringify((function summary(d,ready,logout,now){\nif(!d||d.role!==\'viewer\'||!Number.isFinite(d.battery)||d.battery<0||d.battery>100)throw Error(\'Revisar Estado vivo y permiso de lectura\')\nconst alerts=[],num=v=>Number.isFinite(v)?v:null\nif(ready!==200)alerts.push(\'Revisar n8n\')\nif(logout!==200)alerts.push(\'Revisar cierre de sesión\')\nif(d.battery<=30&&!d.charging)alerts.push(\'Conectar cargador\')\nif(d.battery>=80&&d.charging)alerts.push(\'Desconectar cargador\')\nif(d.hot||d.batteryTemp>=40)alerts.push(\'Revisar temperatura\')\nif(d.storageFreeMb!=null&&d.storageFreeMb<5120)alerts.push(\'Espacio bajo\')\nreturn {equipo:\'V2058\',fecha:now,n8n:ready===200,bateria:d.battery,cargando:d.charging,temperaturaC:num(d.batteryTemp),cpuHomeDroid:num(d.metrics?.cpu),ramLibreMB:num(d.ramFreeMb),ramTotalMB:num(d.ramTotalMb),espacioLibreMB:num(d.storageFreeMb),espacioTotalMB:num(d.storageTotalMb),alertas:alerts}\n})($(\'Estado vivo\').first().json.body,$(\'Estado n8n\').first().json.statusCode,$json.statusCode,$now.setZone("America/Santiago").toISO())) }}', 'options': {}}}, {'name': 'Guía', 'id': '61ed9647-a999-4743-a6ba-28d380f11ae2', 'type': 'n8n-nodes-base.stickyNote', 'typeVersion': 1, 'position': [200, -220], 'parameters': {'width': 1000, 'height': 200, 'content': '## FerSau · Vivo 2.1 local\nPrueba manual → Resultado. No compartas Acceso lector. Sin envío externo.\nDesarrollado por [@webdesing.fersau](https://www.instagram.com/webdesing.fersau/)'}}], 'connections': {'Probar ahora': {'main': [[{'node': 'Estado n8n', 'type': 'main', 'index': 0}]]}, 'Cada 5 minutos': {'main': [[{'node': 'Estado n8n', 'type': 'main', 'index': 0}]]}, 'Estado n8n': {'main': [[{'node': 'Acceso lector', 'type': 'main', 'index': 0}]]}, 'Acceso lector': {'main': [[{'node': 'Estado vivo', 'type': 'main', 'index': 0}]]}, 'Estado vivo': {'main': [[{'node': 'Cerrar sesión', 'type': 'main', 'index': 0}]]}, 'Cerrar sesión': {'main': [[{'node': 'Resultado', 'type': 'main', 'index': 0}]]}}, 'settings': {'executionOrder': 'v1', 'timezone': 'America/Santiago', 'saveDataSuccessExecution': 'none', 'saveDataErrorExecution': 'none', 'saveManualExecutions': False, 'saveExecutionProgress': False}}
class Error(Exception): pass
def call(port,path,body=None,headers=None):
    c=http.client.HTTPConnection("127.0.0.1",port,timeout=15)
    try:
        c.request('GET' if body is None else 'POST',path,None if body is None else json.dumps(body).encode(),{'Content-Type':'application/json',**(headers or {})})
        r=c.getresponse()
        if not 200<=r.status<300:
            desc={401:'credencial rechazada',403:'permiso insuficiente',404:'ruta o API no disponible',429:'demasiados intentos, espera antes de repetir',400:'formato no aceptado por esta versión'}
            raise Error(f'{path} HTTP {r.status} · '+desc.get(r.status,'revisa el servicio'))
        data=r.read(2000001)
        return json.loads(data or b'{}'),r.getheader('Set-Cookie','')
    except (ValueError,OSError,http.client.HTTPException):
        raise Error(f'No se confirmó la respuesta de {port}{path}. Si estabas guardando, revisa n8n antes de repetir.')
    finally:c.close()
def viewer(password):
    res,header=call(8800,'/api/login',{'password':password})
    jar=SimpleCookie(header)
    if 'homedroid_session' not in jar:raise Error('HomeDroid no devolvió sesión')
    h={'Cookie':'homedroid_session='+jar['homedroid_session'].value}
    try:
        if res.get('role')!='viewer':raise Error('Usa solo la contraseña de lector')
        d=call(8800,'/api/status',headers=h)[0]
        if d.get('role')!='viewer' or not isinstance(d.get('battery'),(int,float)) or not 0<=d['battery']<=100:raise Error('No se pudieron validar los datos de lectura')
        print('Batería',d['battery'],'% · Temperatura',d.get('batteryTemp'),'°C · RAM libre',d.get('ramFreeMb'),'MB')
    finally:call(8800,'/api/logout',{},h)
def install(password,key):
    def api(path,body=None):
        return call(5678,'/api/v1/'+path,body,{'X-N8N-API-KEY':key})[0]
    name=FLOW['name']
    old=api('workflows?name='+quote(name)+'&limit=100')
    if any(x.get('name')==name for x in old['data']):raise Error('Ya existe el borrador. No se duplicó ni modificó.')
    schema=api('credentials/schema/httpCustomAuth')
    fields=schema.get('properties',{})
    if 'json' not in fields:raise Error('Esquema de credencial incompatible')
    data={'json':json.dumps({'body':{'password':password}}),'allowedHttpRequestDomains':'domains','allowedDomains':'127.0.0.1'}
    if schema.get('additionalProperties') is False and not set(data)<=set(fields):
        raise Error('Esta API no admite limitar la credencial a 127.0.0.1. No se creó nada.')
    label='FerSau Viewer '+secrets.token_hex(3)
    print('Creando',label)
    cred=api('credentials',{'name':label,'type':'httpCustomAuth','data':data})
    node=next(n for n in FLOW['nodes'] if n['name']=='Acceso lector')
    node['credentials']={'httpCustomAuth':{'id':str(cred['id']),'name':label}}
    print('Credencial creada. Si se interrumpe, consérvala para vincularla desde Acceso lector.')
    w=api('workflows',FLOW)
    check=api('workflows/'+quote(str(w['id']),safe=''))
    if check.get('active') or not any(n.get('credentials',{}).get('httpCustomAuth',{}).get('id')==str(cred['id']) for n in check['nodes']):raise Error('Revisa el estado del borrador en n8n.')
    print('Borrador verificado:',name)
def main():
    warnings.simplefilter('error',getpass.GetPassWarning)
    if not sys.stdin.isatty():raise Error('Ejecuta desde una terminal interactiva del vivo')
    print('FerSau 2.1 · Solo en el vivo · No se publica ni se envían métricas externas')
    call(5678,'/healthz/readiness')
    password=getpass.getpass('Contraseña de SOLO LECTURA de HomeDroid: ')
    if not password:raise Error('Falta la contraseña')
    viewer(password)
    if input('Crear una credencial y un borrador nuevo en n8n? [s/N] ').lower()!='s':return
    key=getpass.getpass('Clave API temporal de n8n: ').strip()
    if not key:raise Error('Falta la clave API')
    try:install(password,key)
    finally:print('Revoca la clave temporal en n8n → Settings → n8n API.')
if __name__=='__main__':
    try:main()
    except Error as e:print('Detenido:',e);sys.exit(1)
    except (Exception,KeyboardInterrupt):print('Interrumpido. Comprueba las credenciales y los borradores en n8n antes de repetir.');sys.exit(1)
