// FerSau Remote Agent · Desarrollado por https://www.instagram.com/webdesing.fersau/
import page from './vincular.html'
import flow from './FerSau_Agente.json'
const headers={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}
const json=(x,status=200)=>Response.json(x,{status,headers})
const ranges={bateria:100,temperaturaC:120,cpuHomeDroid:100,ramLibreMB:65536,ramTotalMB:65536,espacioLibreMB:1048576,espacioTotalMB:1048576}
export default {async fetch(r,e){
 const path=new URL(r.url).pathname
 if(r.method==='GET'&&path==='/vincular')return new Response(page,{headers:{...headers,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}})
 if(r.method==='GET'&&path==='/FerSau_Agente.json')return new Response(JSON.stringify(flow),{headers:{...headers,'content-type':'application/json','content-disposition':'attachment; filename="FerSau_Agente.json"'}})
 if(path!=='/v1/muestra'||r.method!=='POST')return json({error:'ruta'},404)
 const auth=r.headers.get('authorization')
 if(!auth)return json({error:'F01 · Falta Authorization'},401)
 const key=/^Bearer ([a-f0-9]{64})$/.exec(auth)?.[1]
 if(!key)return json({error:'F02 · Formato de Authorization incorrecto'},401)
 if(!e.FINGERPRINT)return json({error:'F04 · Vinculación pendiente'},401)
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)))
 if(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==e.FINGERPRINT)return json({error:'F03 · La clave no coincide con la huella vinculada'},401)
 if(!/^application\/json\b/i.test(r.headers.get('content-type')||'')||!(Number(r.headers.get('content-length'))>0&&Number(r.headers.get('content-length'))<=4096))return json({error:'formato'},400)
 const d=await r.json().catch(()=>null)
 if(d?.equipo!=='V2058'||typeof d.n8n!=='boolean'||typeof d.cargando!=='boolean'||!Number.isFinite(d.bateria))return json({error:'muestra'},422)
 const v={recibido:new Date().toISOString(),equipo:'V2058',n8n:d.n8n,cargando:d.cargando}
 for(const [k,max] of Object.entries(ranges)){
 const n=d[k];if(n!=null&&(!Number.isFinite(n)||n>max||n<(k==='temperaturaC'?-40:0)))return json({error:k},422)
 v[k]=n??null}
 await e.VIVO.put('vivo:latest',JSON.stringify(v),{expirationTtl:86400})
 return json({ok:true,recibido:v.recibido})
}}
