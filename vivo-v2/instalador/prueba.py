import FerSau as m,json
calls=[]
def fake(port,path,body=None,headers=None):
    calls.append(path)
    if path=='/api/login':return {'role':role},'homedroid_session=test; Path=/; HttpOnly; SameSite=Strict'
    if path=='/api/status':return {'role':role,'battery':55},''
    if path=='/api/logout':return {},''
    if '?' in path:return {'data':[]},''
    if 'schema' in path:return {'properties':{'json':{}}},''
    if path.endswith('credentials'):
        assert json.loads(body['data']['json'])['body']['password']==pw
        assert body['data']['allowedDomains']=='127.0.0.1'
        return {'id':'cred'},''
    if path.endswith('workflows'):
        assert pw not in str(body) and 'api_fake' not in str(body) and 'active' not in body
        assert all('127.0.0.1:' in n['parameters']['url'] for n in body['nodes'] if 'url' in n['parameters'])
        return {'id':'abc'},''
    return m.FLOW,''
m.call=fake
pw='simulado"\\ñ'
role='admin'
try:m.viewer(pw);raise AssertionError
except m.Error:assert calls[-1]=='/api/logout'
role='viewer'
m.viewer(pw)
m.install(pw,'api_fake')
print('OK simulación')
