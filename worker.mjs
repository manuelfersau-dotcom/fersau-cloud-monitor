const page=`<!doctype html><html lang="es"><head>
<meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Fersau • Monitor de capacidad</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 80% 0,#103448,transparent 60%),#07131e;color:#eef8ff;font:16px/1.5 system-ui;min-height:100vh}main{width:min(940px,91%);margin:auto;padding:32px 0 60px}header,form,.line,footer{display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap}b,small{color:#65e8cf;font-size:12px;letter-spacing:1.6px;font-weight:700}header b{font-size:15px}h1{font-size:clamp(27px,5vw,46px);letter-spacing:-1.5px;line-height:1.1;margin:36px 0 10px}h2{font-size:23px;margin:8px 0}p{color:#aec4d5;margin:6px 0}section,article{background:#102637;border:1px solid #28475a;border-radius:19px;padding:clamp(15px,3vw,26px);margin-top:18px}input,button{border-radius:10px;font:inherit;padding:12px;border:0}input{background:#071722;color:white;border:1px solid #416070;flex:1;min-width:140px}button{background:#60e6cd;color:#082032;font-weight:700;cursor:pointer}button.alt{background:#203e51;color:white;font-size:14px}form,footer{margin-top:20px}#cards{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}strong{display:block;font-size:23px}#bars{display:flex;gap:3px;height:30px;margin:16px 0}i{flex:1;max-width:22px;border-radius:4px}#rows div{padding:12px 0;border-bottom:1px solid #28475a}time,footer,#hint,#legend{font-size:13px;color:#adc6d5}a{color:#68e2d1}#badge{border-radius:16px;background:#123043;padding:5px 11px;font-size:13px}#msg{font-size:14px;color:#ffc984}[hidden]{display:none!important}@media(max-width:600px){#cards{grid-template-columns:1fr 1fr}article:last-child{grid-column:span 2;margin-top:0}small{font-size:10px;letter-spacing:1px}strong{font-size:20px}form button{width:100%}main{padding-top:18px}}
</style></head><body><main><header><b>◈ FERSAU / CLOUD</b><span id="badge">Santiago · CL</span></header>
<h1>Monitor de capacidad</h1><p>Ampere A1 · 2 OCPU · 12 GB RAM · Disco de 80 GB</p>
<section id="login"><small>ACCESO PRIVADO</small><h2>Historial de Oracle Cloud</h2><p>Tu clave solo se mantiene en esta pestaña hasta salir o recargar.</p>
<form><input type=password placeholder="Clave del panel" aria-label="Clave del panel" required autocomplete=off><button>Consultar</button></form></section>
<p id="msg" role="status"></p>
<div id="dash" hidden><section><div class="line"><small>ÚLTIMO ESTADO</small><button class="alt" id="refresh">Actualizar</button></div><h2 id="state"></h2><p id="last"></p><p id="mode"></p><p id="hint"></p></section>
<div id="cards"><article><small>PRÓXIMO CICLO</small><strong id="next"></strong><p>Estimado · Chile</p></article><article><small>CONSULTAS</small><strong id="count"></strong><p>Últimas 24 h</p></article><article><small>CON CAPACIDAD</small><strong id="free"></strong><p id="ratio"></p></article></div>
<section><small>ACTIVIDAD · HASTA 48 REGISTROS</small><div id="bars"></div><p id="legend">De más antiguo a más reciente. Ámbar indica espera, verde indica capacidad o servidor activo y rojo indica revisión.</p><h2>Historial</h2><div id="rows"></div><button class="alt" id="more">Ver todo</button></section>
<footer><span>El panel se actualiza cada 60 s. GitHub consulta Oracle cada hora y puede retrasarse.</span><button class="alt" id="exit">Salir</button></footer></div></main>
<script>
const $=s=>document.querySelector(s),txt=(s,v)=>$(s).textContent=v
const names={WAIT:'Sin capacidad disponible',READY:'Capacidad disponible',PENDING:'Solicitud pendiente',ACCEPTED:'Solicitud aceptada',RUNNING:'Servidor activo',EXISTS:'Instancia detectada',STOP:'Revisar solicitud',ERROR:'Error de consulta',LIMIT:'Revisar cuota',LOCKED:'Lanzamiento bloqueado'}
const color=s=>s==='WAIT'?'#ffca78':['READY','RUNNING'].includes(s)?'#60e6cd':['STOP','LIMIT','LOCKED','ERROR'].includes(s)?'#ff918b':'#87bfff'
const fmt=(t,full=true)=>new Date(t).toLocaleString('es-CL',{timeZone:'America/Santiago',day:full?'2-digit':undefined,month:full?'short':undefined,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
let key='',data=[],all=false,busy=false
function clock(){let d=new Date();d.setUTCMinutes(17,0,0);if(+d<=Date.now())d.setUTCHours(d.getUTCHours()+1);txt('#next',fmt(d,false))}
function show(){
let x=data[0],recent=data.filter(v=>Date.now()-v.t<86400000),checks=recent.filter(v=>['WAIT','READY','ACCEPTED','LIMIT','LOCKED'].includes(v.s)),n=checks.filter(v=>v.s!=='WAIT').length
txt('#state',x?names[x.s]:'Esperando la primera consulta');$('#state').style.color=color(x?.s)
txt('#last',x?'Último registro · '+fmt(x.t)+(Date.now()-x.t>5400000?' · Dato atrasado':''):'')
txt('#mode',x?.auto==null?'Modo pendiente de confirmar':(x.auto?'Creación automática habilitada':'Solo consulta')+' · Telegram '+(x.tg?'configurado':'sin configurar'))
txt('#hint','Panel actualizado a las '+fmt(Date.now(),false)+' · Hora de Santiago')
txt('#count',recent.length);txt('#free',checks.length?n+' de '+checks.length:'—');txt('#ratio',checks.length?Math.round(n/checks.length*100)+' % de muestras concluyentes':'Sin muestras concluyentes')
clock();$('#bars').replaceChildren();$('#rows').replaceChildren()
for(let v of [...data].reverse()){let i=document.createElement('i');i.title=fmt(v.t)+' · '+names[v.s];i.style.background=color(v.s);$('#bars').append(i)}
for(let v of data.slice(0,all?48:6)){let r=document.createElement('div'),t=document.createElement('time');r.className='line';r.textContent=names[v.s];r.style.color=color(v.s);t.textContent=fmt(v.t);r.append(t);$('#rows').append(r)}
$('#more').hidden=data.length<=6;txt('#more',all?'Ver menos':'Ver todo')
}
async function read(){if(!key||busy)return;busy=true;const k=key
try{let r=await fetch('/status',{headers:{Authorization:'Bearer '+k},signal:AbortSignal.timeout(15000)})
if(r.status===403){logout();txt('#msg','Clave incorrecta');return}
if(!r.ok)throw Error();let a=await r.json();if(k!==key)return
data=a;$('#login').hidden=true;$('#dash').hidden=false;txt('#msg','');show()
}catch{txt('#msg','No se pudo actualizar. Comprueba la conexión y vuelve a intentar.')}finally{busy=false}}
function logout(){key='';data=[];all=false;show();$('#login').hidden=false;$('#dash').hidden=true;txt('#msg','')}
$('form').onsubmit=e=>{e.preventDefault();if(busy)return;key=$('input').value.trim();$('input').value='';read()}
$('#exit').onclick=logout;$('#refresh').onclick=read;$('#more').onclick=()=>{all=!all;show()};setInterval(()=>{clock();if(!document.hidden)read()},60000)
</script></body></html>`
export default {async fetch(req,env){
const p=new URL(req.url).pathname
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'"}
if(p==='/'&&req.method==='GET')return new Response(page,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}})
if(p!='/status')return new Response(null,{status:404})
if(!['GET','POST'].includes(req.method))return new Response(null,{status:405})
const key=req.method==='GET'?env.READ_KEY:env.WRITE_KEY
if(!key||key.length<32)return new Response(null,{status:503})
if(req.headers.get('Authorization')!=='Bearer '+key)return new Response(null,{status:403})
let a=await env.LOG.get('hist','json')||[]
if(req.method==='GET')return Response.json(a,{headers})
const s=await req.text()
if(!['WAIT','READY','PENDING','ACCEPTED','RUNNING','EXISTS','STOP','ERROR','LIMIT','LOCKED'].includes(s))return new Response(null,{status:400})
let tg=req.headers.get('X-Telegram')==='1',auto=req.headers.get('X-Auto')==='1'
let notify=tg&&(!a[0]?.tg||a[0]?.s!==s||a[0]?.auto!==auto)
await env.LOG.put('hist',JSON.stringify([{s,t:Date.now(),auto,tg},...a].slice(0,48)))
return Response.json({notify},{headers})
}}
