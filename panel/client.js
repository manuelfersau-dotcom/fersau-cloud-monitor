let pass=false,installEvent
const remember=()=>$('#remember').checked
const say=s=>txt('#msg',s)
async function api(path,payload={},secret=''){
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',...(secret?{Authorization:'Bearer '+secret}:{})},body:JSON.stringify(payload)})
 if(!r.ok)throw Error(r.status===401?'Esta llave necesita aprobación o debes volver a identificarte.':r.status===403?'Verifica la clave o inicia una nueva solicitud.':'No se completó la operación. Intenta de nuevo.')
 return r.json()
}
async function read(){
 if(busy)return;busy=true
 const k=key
 try{
  const r=await fetch('/status',{headers:k?{Authorization:'Bearer '+k}:{},signal:AbortSignal.timeout(15000)})
  if(k!==key)return
  if(r.status===403){if(!pass&&!k)return;reset();if(k)say('Clave incorrecta');return}
  if(!r.ok)throw Error()
  const a=await r.json();if(k!==key)return
  data=a;pass=!key;$('#login').hidden=true;$('#dash').hidden=false;$('#registerBox').hidden=pass;$('#manage').hidden=!pass;show()
 }catch{say('No se pudo actualizar. Revisa tu conexión.')}finally{busy=false}
}
function reset(){pass=false;key='';data=[];all=false;show();$('#login').hidden=false;$('#dash').hidden=true;$('#keys').replaceChildren();$('#pending').hidden=true;$('#register').hidden=false;$('#secret').value='';say('')}
async function auth(kind){
 const reg=kind==='register',button=reg?$('#register'):$('#open')
 if(!window.PublicKeyCredential||!window.SimpleWebAuthnBrowser){say('Abre el enlace en Chrome o Safari para usar llaves de acceso.');return}
 button.disabled=true;say('')
 try{
  const optionsJSON=await api('/options',{kind},reg?key:'')
  const response=await SimpleWebAuthnBrowser[reg?'startRegistration':'startAuthentication']({optionsJSON})
  const out=await api('/verify',{kind,response,challenge:optionsJSON.challenge,remember:remember()},reg?key:'')
  if(reg){$('#pending').hidden=false;$('#register').hidden=true;txt('#ref',out.ref)}
  else{key='';await read()}
 }catch(e){say(e.name==='Error'?e.message:'Operación cancelada o incompatible. Prueba desde el navegador del dispositivo.')}
 finally{button.disabled=false}
}
$('#open').onclick=()=>auth('login')
$('#register').onclick=()=>auth('register')
$('form').onsubmit=async e=>{e.preventDefault();if(busy)return;key=$('#secret').value.trim();$('#secret').value='';say('');await read()}
$('#manage').onclick=async()=>{
 try{
 const a=await api('/keys');$('#keys').replaceChildren()
 for(let k of a.keys){
  const d=document.createElement('div'),b=document.createElement('button');d.className='line item';d.textContent=fmt(k.created)+' · '+k.ref+(a.me===k.ref?' · Actual':'')
  b.className='alt';b.textContent='Revocar';b.onclick=async()=>{if(!confirm('¿Revocar esta llave y cerrar todas sus sesiones?'))return
   try{const r=await api('/revoke',{ref:k.ref});if(r.self)$('#exit').click();else $('#manage').click()}catch{alert('Vuelve a entrar con tu llave para revocar. Se requiere un acceso reciente de menos de 5 minutos.')}}
  d.append(b);$('#keys').append(d)
 }
 }catch(e){say(e.message)}
}
$('#refresh').onclick=read;$('#exit').onclick=async()=>{try{await api('/logout');reset()}catch{say('No se pudo cerrar la sesión. Reintenta con conexión.')}}
$('#more').onclick=()=>{all=!all;show()}
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText($('#ref').textContent);txt('#copy','Copiado')}catch{txt('#copy','Copia el identificador manualmente')}}
setInterval(()=>{clock();if(!document.hidden&&(pass||key))read()},60000)
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('#install').hidden=false})
$('#install').onclick=async()=>{await installEvent.prompt();$('#install').hidden=true}
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
read()
