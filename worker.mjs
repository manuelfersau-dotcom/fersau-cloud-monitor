const page=`<!doctype html><html lang="es"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Fersau · Cloud Monitor</title>
<style>body{background:radial-gradient(ellipse at top right,#123b51,#071521 60%);color:#eef7ff;font:16px system-ui;margin:auto;padding:8vh 6vw;max-width:720px;min-height:90vh}b,small{color:#62e6cd;letter-spacing:2px}h1{font-size:clamp(32px,6vw,52px);letter-spacing:-2px;margin:15px 0}section{background:#102738;border:1px solid #295064;padding:24px;border-radius:19px;margin:24px 0}p,li{color:#b3cddd;line-height:1.65}input,button{font:inherit;padding:13px;border-radius:10px;border:0;margin:5px 0;max-width:90%}button{background:#62e6cd;color:#082032;font-weight:700}li{border-bottom:1px solid #295064;padding:8px 0}ol{padding:0;list-style:none}</style>
<b>FERSAU / CLOUD</b><h1>Monitor de capacidad</h1><p>Santiago de Chile · Ampere A1</p>
<section><small>OBJETIVO</small><h2>2 OCPU · 12 GB RAM</h2><p>Ubuntu 24.04 ARM64 · Disco de 80 GB · IP privada</p>
<form><input type=password required placeholder="Clave del panel" autocomplete=off aria-label="Clave del panel"> <button>Consultar</button></form>
<p id="msg">Ingresa tu clave para ver el historial.</p></section><h2>Últimas consultas</h2><ol></ol>
<script>
const msgs={WAIT:'Sin capacidad',READY:'Capacidad disponible',PENDING:'Solicitud en revisión',ACCEPTED:'Solicitud aceptada',RUNNING:'Servidor activo',EXISTS:'Instancia detectada',STOP:'Revisión requerida',ERROR:'Error de consulta',LIMIT:'Cuota insuficiente'}
async function read(){let m=document.querySelector('#msg'),l=document.querySelector('ol');l.replaceChildren();try{
let r=await fetch('/status',{headers:{Authorization:'Bearer '+document.querySelector('input').value}})
if(!r.ok){m.textContent=r.status===503?'Configuración pendiente':'Verifica la clave';return}
let a=await r.json();m.textContent=a.length?msgs[a[0].s]:'Esperando la primera consulta'
for(let x of a){let i=document.createElement('li');i.textContent=new Date(x.t).toLocaleString('es-CL',{timeZone:'America/Santiago'})+' · '+msgs[x.s];l.append(i)}
}catch{m.textContent='Sin conexión'}}
document.querySelector('form').onsubmit=e=>{e.preventDefault();read()}
</script></html>`
export default {async fetch(req,env){
const p=new URL(req.url).pathname
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'"}
if(p==='/'&&req.method==='GET')return new Response(page,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}})
if(p!='/status')return new Response(null,{status:404})
const key=req.method==='GET'?env.READ_KEY:env.WRITE_KEY
if(!key||key.length<32)return new Response(null,{status:503})
if(req.headers.get('Authorization')!=='Bearer '+key)return new Response(null,{status:403})
let a=await env.LOG.get('hist','json')||[]
if(req.method==='GET')return Response.json(a,{headers})
if(req.method!=='POST')return new Response(null,{status:405})
const s=await req.text()
if(!['WAIT','READY','PENDING','ACCEPTED','RUNNING','EXISTS','STOP','ERROR','LIMIT'].includes(s))return new Response(null,{status:400})
await env.LOG.put('hist',JSON.stringify([{s,t:Date.now()},...a].slice(0,48)))
return new Response(null,{status:204})
}}
