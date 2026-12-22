import worker,{state} from './receptor.mjs'
import assert from 'node:assert/strict'
const db=new Map(), e={VIVO_WRITE:'a'.repeat(40),VIVO_READ:'b'.repeat(40),VIVO:{get:(k,t)=>t?JSON.parse(db.get(k)||'null'):db.get(k),put:(k,v)=>db.set(k,v)}}
const sample={equipo:'V2058',bateria:70,alertas:[],cargando:true,n8n:true}
const send=(d,key=e.VIVO_WRITE)=>worker.fetch(new Request('https://test.invalid/vivo',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Length':'200'},body:JSON.stringify(d)}),e)
assert.equal((await send(sample,e.VIVO_READ)).status,401)
assert.equal((await send({})).status,400)
assert.equal((await send(sample)).status,200)
let calls=0
globalThis.fetch=async()=>{calls++;return Response.json({ok:true})}
const tick=()=>worker.scheduled({},e)
await tick();assert.equal(calls,0)
await send({...sample,alertas:['Conectar cargador']});await tick();await tick();assert.equal(calls,1)
db.set('latest',JSON.stringify({...sample,received:0}));await tick();assert.equal(calls,2)
await send(sample);await tick();assert.equal(calls,3)
console.log('OK')
