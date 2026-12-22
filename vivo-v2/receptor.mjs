// Desarrollado por @webdesing.fersau https://www.instagram.com/webdesing.fersau/
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
export function state(v,now){
 if(now-v.received>15*60000)return 'Sin señal durante más de 15 minutos'
 return v.alertas.join(' · ')||'Normal'
}
export default {
 async fetch(r,e){
  if(new URL(r.url).pathname!='/vivo'||!['POST','GET'].includes(r.method))return reply({},404)
  const key=r.method==='POST'?e.VIVO_WRITE:e.VIVO_READ
  if(!key||key.length<32||e.VIVO_WRITE===e.VIVO_READ||r.headers.get('Authorization')!=='Bearer '+key)return reply({},401)
  if(r.method==='GET')return reply(await e.VIVO.get('latest','json'))
  if(Number(r.headers.get('Content-Length')||Infinity)>4096)return reply({},413)
  const d=await r.json().catch(()=>null)
  if(d?.equipo!=='V2058'||!Number.isFinite(d.bateria)||d.bateria<0||d.bateria>100||typeof d.cargando!=='boolean'||typeof d.n8n!=='boolean'||!Array.isArray(d.alertas)||!d.alertas.every(a=>typeof a==='string'&&a.length<60))return reply({},400)
  const v={equipo:d.equipo,received:Date.now(),bateria:d.bateria,cargando:d.cargando,n8n:d.n8n,alertas:d.alertas.slice(0,6)}
  for(const k of ['temperaturaC','cpuHomeDroid','ramLibreMB','ramTotalMB','espacioLibreMB','espacioTotalMB'])v[k]=Number.isFinite(d[k])?d[k]:null
  await e.VIVO.put('latest',JSON.stringify(v))
  return reply({ok:true})
 },
 async scheduled(event,e){
  const v=await e.VIVO.get('latest','json')
  if(!v)return
  const next=state(v,Date.now()),last=await e.VIVO.get('sent')
  if(next===last)return
  if(last||next!=='Normal'){
   const res=await fetch('https://api.telegram.org/bot'+e.TELEGRAM_TOKEN+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:e.TELEGRAM_CHAT_ID,text:'FerSau · vivo Y53s · '+next+'\nÚltima muestra '+v.bateria+'% · '+(v.temperaturaC??'—')+' °C'})})
   if(!res.ok||!(await res.json()).ok)throw Error('Telegram no confirmó el aviso')
  }
  await e.VIVO.put('sent',next)
 }
}
