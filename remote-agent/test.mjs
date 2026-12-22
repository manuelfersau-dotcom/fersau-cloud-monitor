import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const flow=read('FerSau_Agente.json')
const src=read('worker.mjs').replace(/import page.*\nimport flow.*/,()=> 'const page='+JSON.stringify(read('vincular.html'))+';const flow='+flow+';')
const worker=(await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))).default
const key='a'.repeat(64),rows=[]
const env={FINGERPRINT:Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))).toString('hex'),VIVO:{put:(...args)=>rows.push(args)}}
const call=(path,options={})=>worker.fetch(new Request('https://example.org/'+path,options),env)
const send=(data,t=key)=>{const body=JSON.stringify(data);return call('v1/muestra',{method:'POST',body,headers:{'content-length':String(body.length),'content-type':'application/json',authorization:'Bearer '+t}})}
assert.equal((await call('v1/muestra')).status,404)
assert.equal((await send({},'b'.repeat(64))).status,401)
assert.equal((await send({})).status,422)
const d={equipo:'V2058',n8n:true,cargando:false,bateria:76,secret:'test'}
assert.equal((await send({...d,bateria:101})).status,422)
assert.equal((await send(d)).status,200)
assert.equal(rows.length,1);assert(!rows[0][1].includes('secret'));assert.equal(rows[0][2].expirationTtl,86400)
assert.equal((await (await call('FerSau_Agente.json')).json()).active,false)
const page=await (await call('vincular')).text()
new Function(page.split('<script>')[1].split('</script>')[0])
console.log('OK')
for(const n of JSON.parse(flow).nodes){
 const p=n.parameters
 if(!p.url)continue
 const localPost=p.url.startsWith('http://127.0.0.1:8800/')&&p.method==='POST'
 const h=p.headerParameters?.parameters||[]
 assert.equal(!!p.sendHeaders&&h.some(a=>a.name==='X-Homedroid-Request'&&a.value==='1'),localPost)
 if(n.name==='Cerrar sesión')assert(h.some(a=>a.name==='Cookie'))
}
for(const [auth,code] of [['','F01'],['Bearer Bearer '+key,'F02'],['Bearer '+'b'.repeat(64),'F03']]){
 const r=await call('v1/muestra',{method:'POST',headers:auth?{Authorization:auth}:{}})
 assert.equal(r.status,401)
 assert((await r.json()).error.startsWith(code))
}
assert.equal(rows.length,1)
console.log('F01-F03 OK')
