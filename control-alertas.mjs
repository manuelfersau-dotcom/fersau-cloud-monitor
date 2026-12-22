// Aplicar al worker.mjs de Control Center. Conservar el cron de cinco minutos.
// CREATE TABLE IF NOT EXISTS center_state (id TEXT PRIMARY KEY, payload TEXT NOT NULL)
import {readFileSync} from 'node:fs'
let src=readFileSync(process.argv[2],'utf8')
const changes=[
  [
    "var lH={async scheduled(event,e){await vivoTick(e)}",
    "const ccTargets=[['DecoBurbuja','decoburbuja.pages.dev'],['FerSau Quote','fersau-quote.pages.dev'],['Carga Masiva','carga-masiva.pages.dev'],...['FerSau Scan Pro','Seguimiento Fullerton','Ágatha · pruebas','Ágatha · asistente'].map((name,i)=>[name,['fersau-scan-pro','seguimiento-pedidos-fullerton','agatha-pet-test','agatha-assistant'][i]+'.fullertonchile.workers.dev'])]\nasync function ccGet(e,id){return JSON.parse((await e.AUTH.prepare('SELECT payload FROM center_state WHERE id=?').bind(id).first())?.payload||'null')}\nasync function ccSave(e,id,x){await e.AUTH.prepare('INSERT OR REPLACE INTO center_state VALUES (?,?)').bind(id,JSON.stringify(x)).run()}\nfunction ccPower(rows,now){\n const v=rows[0],a=[]\n if(!v||now-v.t>=900000)return ['Vivo sin reporte reciente']\n if(!v.charge)a.push('Vivo sin alimentación externa')\n if(v.b<=20)a.push('Batería baja')\n if(v.temp>=40)a.push('Temperatura elevada')\n if(!v.n)a.push('n8n sin servicio')\n if(v.disk<5000)a.push('Poco espacio libre')\n if(v.ram<500)a.push('Poca RAM libre')\n if(v.charge&&v.b<80){\n let last=v\n for(const x of rows){\n if(!x.charge||last.t-x.t>660000||x.b<v.b)break\n if(v.t-x.t>=1800000){a.push('Carga sin aumento durante 30 min');break}\n last=x\n }}\n return a\n}\nasync function ccRun(e){\n const now=Date.now(),old=await ccGet(e,'checks'),rows=(await e.AUTH.prepare('SELECT * FROM vivo_samples ORDER BY t DESC LIMIT 14').all()).results\n const flags=ccPower(rows,now)\n const apps=await Promise.all(ccTargets.map(async([name,host],i)=>{\n const t=Date.now();let code=0\n try{const r=await fetch('https://'+host+'/',{redirect:'manual',signal:AbortSignal.timeout(6500)});code=r.status;r.body?.cancel().catch(()=>{})}catch{}\n const bad=!code||code>=500||code===404\n const prev=old?.apps?.find(x=>x.name===name)\n return {name,code,ms:Date.now()-t,fails:bad?1+(prev?.fails||0):0}\n }))\n const alerts=[...flags,...apps.filter(x=>x.fails>=2).map(x=>x.name+' · revisar disponibilidad')]\n const state={t:now,apps,flags,alerts}\n await ccSave(e,'checks',state)\n return state\n}\nasync function ccTelegram(t,e){\n const state=await ccGet(e,'checks')\n if(!state)return it({})\n const current=Date.now()-state.t>1200000?['Monitor sin actualizar']:state.alerts\n const prior=await ccGet(e,'sent')||[]\n const lines=[...current.filter(x=>!prior.includes(x)).map(x=>'Aviso · '+x),...prior.filter(x=>!current.includes(x)).map(x=>'Fin del aviso · '+x)]\n const key=JSON.stringify(current)\n if(t.headers.get('X-Confirm')==='1'){\n if(await t.text()!==key)return it({},409)\n await ccSave(e,'sent',current);return it({ok:true})}\n return it({lines,key})\n}\nvar lH={async scheduled(event,e){await vivoTick(e);await ccRun(e)}"
  ],
  [
    "if(r===\"/status\"&&n)",
    "if(r===\"/center-events\"&&n)return s(e.WRITE_KEY)?ccTelegram(t,e):Kr();if(r===\"/status\"&&n)"
  ],
  [
    "history:await vivoHistory(e)}",
    "history:await vivoHistory(e),checks:await ccGet(e,'checks').catch(()=>null)}"
  ],
  [
    "<a href=\"#oracleA\">",
    "<a href=\"#appsCC\">Aplicativos</a><a href=\"#oracleA\">"
  ],
  [
    "<section id=\"historyV\">",
    "<section id=\"appsCC\"><small>DISPONIBILIDAD WEB</small><h2>Aplicativos</h2><p id=\"ccTime\"></p><div id=\"ccList\" style=\"display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:10px;margin:14px 0\"></div><p>Se comprueba la página de entrada cada 5 minutos. Los avisos de disponibilidad requieren dos fallos seguidos. Telegram revisa los cambios en el ciclo de GitHub.</p></section><section id=\"historyV\">"
  ],
  [
    "function healthVivo(v,history){",
    "function ccDraw(c){\n const list=$('#ccList');list.replaceChildren()\n txt('#ccTime',c?'Revisión · '+new Date(c.t).toLocaleString('es-CL',{timeZone:'America/Santiago'})+(Date.now()-c.t>1200000?' · Atrasada':''):'Esperando comprobación automática')\n if(!c)return\n const extra=c.flags.filter(x=>x.includes('alimentación')||x.includes('Carga sin'))\n if(extra.length){txt('#notice',[$('#notice').textContent.replace('Sin alertas del Vivo',''),...extra].filter(Boolean).join(' • '));$('#notice').className='warn'}\n for(const app of c.apps){\n const a=document.createElement('article'),b=document.createElement('div'),p=document.createElement('p')\n b.textContent=app.name\n const status=app.fails?(app.fails>1?'Revisar':'Reintento pendiente'):app.code>=400?'Acceso limitado':app.code>=300?'Redirección':'Responde'\n p.textContent=status+' · '+(app.code?'HTTP '+app.code:'Sin respuesta')+' · '+app.ms+' ms'\n p.style.color=app.fails?'#ffbd82':app.code>=300?'#e9d297':'#71ead4'\n a.append(b,p);list.append(a)\n }\n}\nfunction healthVivo(v,history){ccDraw(null);"
  ],
  [
    "drawVivo(out.vivo,out.history)",
    "drawVivo(out.vivo,out.history);ccDraw(out.checks)"
  ]
]
for(const [a,b] of changes){
 if(src.split(a).length!==2)throw Error('Revisar versión del panel antes de continuar: '+a)
 src=src.replace(a,()=>b)
}
process.stdout.write(src)
