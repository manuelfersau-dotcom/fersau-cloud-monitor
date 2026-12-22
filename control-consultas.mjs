// Aplicar después de control-rutas.mjs. Requiere ARCHIVE (KV aparte).
import {readFileSync} from 'node:fs'
let src=readFileSync(process.argv[2],'utf8')
const changes=[
  [
    "</style>",
    ".askRow{display:flex;flex-wrap:wrap;gap:9px;margin:14px 0}.askRow input{flex:1 1 180px;min-width:0;width:auto}.askRow a{color:#78efd2;padding:10px 14px;background:#203e50;border-radius:12px}#askAnswer{border-left:3px solid #52dac1;padding:12px;color:#e4faff;background:#0a1f30}#archiveBtn:disabled{opacity:.55}</style>"
  ],
  [
    "<a href=\"#appsCC\">",
    "<a href=\"#askFS\">Consultas</a><a href=\"#remoteFS\">n8n y cámaras</a><a href=\"#archiveFS\">Respaldos</a><a href=\"#appsCC\">"
  ],
  [
    "<section id=\"appsCC\">",
    "<section id=\"askFS\"><small>CONSULTAS · DATOS DEL PANEL</small><h2>¿Qué quieres revisar?</h2>\n<div class=\"askRow\"><input id=\"askText\" aria-label=\"Pregunta sobre el panel\" maxlength=\"140\" autocomplete=\"off\" placeholder=\"¿Cómo está el Vivo?\"><button id=\"askGo\" type=\"button\">Consultar</button></div>\n<div class=\"askRow\" id=\"askButtons\"><button class=\"alt\">Resumen</button><button class=\"alt\">Batería</button><button class=\"alt\">n8n</button><button class=\"alt\">Aplicativos</button><button class=\"alt\">Oracle</button></div>\n<p role=\"status\" id=\"askAnswer\" style=\"white-space:pre-line\"></p><p>Consulta local por temas. Las preguntas no salen de tu navegador.</p></section>\n<section id=\"remoteFS\"><small>VIVO · ÚLTIMAS 24 HORAS</small><h2>Automatizaciones y cámaras</h2><p id=\"workflowFS\"></p><p>El agente comprueba si n8n responde. Las ejecuciones individuales se consultan en el editor.</p><div class=\"askRow\"><a href=\"http://100.127.237.79:5678/\" target=\"_blank\" rel=\"noopener noreferrer\">Abrir n8n ↗</a><a href=\"http://100.127.237.79:8800/#cam\" target=\"_blank\" rel=\"noopener noreferrer\">Cámaras IPCam ↗</a></div><p>Activa Tailscale en tu teléfono. Ambos accesos se abren en otra pestaña y requieren los permisos del Vivo.</p></section>\n<section id=\"archiveFS\"><small>RESPALDO DIARIO · 7 DÍAS</small><h2>Historial del panel</h2><p id=\"archiveInfo\"></p><p>Incluye muestras del Vivo y la última revisión de los aplicativos. Excluye claves, imágenes, flujos y código.</p><button class=\"alt\" id=\"archiveBtn\" disabled>Descargar última copia JSON</button><p id=\"archiveMsg\" role=\"status\"></p></section><section id=\"appsCC\">"
  ],
  [
    "function ccDraw(c){",
    "let fsCurrent=null,fsQuestion='resumen'\nconst fsTime=t=>new Date(t).toLocaleString('es-CL',{timeZone:'America/Santiago'})\nfunction fsAnswer(q,d){\n if(!d)return 'Esperando datos del panel.'\n const v=d.vivo,c=d.checks,h=d.summary?.stats,a=d.summary?.archive\n const norm=x=>String(x).normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase()\n const s=norm(q),stamp=v?.recibido?'Lectura del Vivo · '+fsTime(v.recibido):'Sin lectura del Vivo'\n const stale=!v||!(Math.abs(Date.now()-Date.parse(v.recibido))<900000)\n const status=stale?'Dato atrasado o ausente':v.n8n?'n8n responde':'Revisar n8n'\n const num=x=>Number.isFinite(x)?x.toLocaleString('es-CL',{maximumFractionDigits:1}):'—'\n const battery=v?num(v.bateria)+' % · '+(v.cargando?'Cargando':'Sin carga externa')+' · '+num(v.temperaturaC)+' °C':'Sin muestra'\n const stats=h?.total?h.ok+' de '+h.total+' muestras con n8n operativo en 24 h.'+(h.failed?' Último fallo observado · '+fsTime(h.failed):''):'Sin muestras en 24 h.'\n if(/respaldo|copia|backup/.test(s))return a?fsTime(a.at)+' · '+a.count+' muestras guardadas.':'Primera copia pendiente.'\n if(/camara|ipcam/.test(s))return 'En Automatizaciones y cámaras, abre Cámaras IPCam con Tailscale conectado. La cámara frontal apunta a la habitación.'\n if(/oracle|capacidad/.test(s)){const f=d.oracle?.[0]?.fast;return f?'Oracle A1 · '+(names[f.state]||f.state)+' · '+fsTime(f.t):'Sin lectura de capacidad de Oracle.'}\n const selected=c?.apps?.filter(x=>norm(x.name).split(/[^a-z]+/).some(w=>w.length>3&&w!=='fersau'&&s.includes(w)))||[]\n if(selected.length||/aplic|sitio|web|proyecto|app/.test(s))return c?'Revisión · '+fsTime(c.t)+'\\\\n'+(selected.length?selected:c.apps).map(x=>x.name+' · '+(x.code?'HTTP '+x.code:'Sin respuesta')+' · '+x.ms+' ms').join('\\\\n'):'Sin revisión web.'\n if(/n8n|automat|flujo/.test(s))return status+'. '+stats+'\\\\n'+stamp\n if(/bater|carg|temper|calor|energia/.test(s))return battery+(h?.total?' · Mínimo '+h.low+' % · Máxima '+num(h.high)+' °C en 24 h':'')+'\\\\n'+stamp\n if(/ram|memoria|cpu|disco|espacio|almacen/.test(s))return v?'RAM libre '+num(v.ramLibreMB/1000)+' GB · Espacio libre '+num(v.espacioLibreMB/1000)+' GB · CPU HomeDroid '+num(v.cpuHomeDroid)+' %\\\\n'+stamp:stamp\n if(/resumen|estado|alert|vivo|servidor|todo|telefono/.test(s))return status+' · '+battery+'\\\\n'+stamp+'\\\\n'+(c?.alerts?.length?c.alerts.join(' · '):c?'Sin avisos registrados en la revisión de '+fsTime(c.t):'Sin revisión web.')\n return 'Prueba con batería, memoria, n8n, aplicaciones, Oracle o respaldos.'\n}\nfunction fsPanel(d){\n fsCurrent=d\n if(!d){fsQuestion='resumen';$('#askText').value='';txt('#archiveMsg','')}\n txt('#askAnswer',d?fsAnswer(fsQuestion,d):'')\n txt('#workflowFS',d?fsAnswer('n8n',d):'')\n txt('#archiveInfo',d?fsAnswer('copia',d):'')\n $('#archiveBtn').disabled=!d?.summary?.archive\n}\nfunction fsAsk(q){fsQuestion=q.trim()||'resumen';txt('#askAnswer',fsAnswer(fsQuestion,fsCurrent))}\n$('#askGo').onclick=()=>fsAsk($('#askText').value)\n$('#askText').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();fsAsk(e.target.value)}}\n$('#askButtons').onclick=e=>{if(e.target.tagName==='BUTTON'){fsAsk(e.target.textContent);$('#askText').value=''}}\n$('#archiveBtn').onclick=async()=>{\n const current=fsCurrent,k=key\n try{\n const r=await fetch('/panel-backup',{headers:k?{Authorization:'Bearer '+k}:{},cache:'no-store'})\n if(!r.ok)throw Error()\n const file=await r.json()\n if(!fsCurrent||k!==key||!current)return\n if(!Array.isArray(file.rows))throw Error()\n const link=document.createElement('a')\n link.href=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}));link.download=file.id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)\n txt('#archiveMsg','Copia preparada.')\n }catch{txt('#archiveMsg','No se pudo descargar. Actualiza el panel e inténtalo de nuevo.')}\n}\nfunction ccDraw(c){"
  ],
  [
    "ccDraw(out.checks)",
    "ccDraw(out.checks);fsPanel(out)"
  ],
  [
    "function drawVivo(v,history){",
    "function drawVivo(v,history){if(!v)fsPanel(null);"
  ],
  [
    "var lH={async scheduled(event,e){await vivoTick(e);await ccRun(e)}",
    "function fsDay(ms){return new Date(ms).toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})}\nasync function fsArchive(e){\n const now=Date.now(),last=await ccGet(e,'archive')\n if(last&&fsDay(last.at)===fsDay(now))return\n const rows=(await e.AUTH.prepare('SELECT t,b,temp,cpu,ram,disk,charge,n FROM vivo_samples WHERE t>=? ORDER BY t').bind(now-604800000).all()).results\n if(!rows.length)return\n const meta={at:now,count:rows.length,id:'panel-'+fsDay(now)}\n await e.ARCHIVE.put(meta.id,JSON.stringify({version:1,...meta,rows,checks:await ccGet(e,'checks')}),{expirationTtl:604800})\n await ccSave(e,'archive',meta)\n}\nasync function fsSummary(e){\n const now=Date.now()\n return {stats:await e.AUTH.prepare('SELECT COUNT(*) AS total,SUM(n) AS ok,MAX(CASE WHEN n=0 THEN t END) AS failed,MIN(b) AS low,MAX(temp) AS high FROM vivo_samples WHERE t>=?').bind(now-86400000).first(),archive:await ccGet(e,'archive')}\n}\nvar lH={async scheduled(event,e){await vivoTick(e);await ccRun(e);await fsArchive(e)}"
  ],
  [
    "if(r===\"/status\"&&o)",
    "if(r==='/panel-backup'&&o){if(!s(e.READ_KEY)&&!await v())return Kr();const meta=await ccGet(e,'archive');const copy=meta&&await e.ARCHIVE.get(meta.id,'json');return copy?it(copy):it({},404)}if(r===\"/status\"&&o)"
  ],
  [
    "history:await vivoHistory(e),checks:",
    "history:await vivoHistory(e),summary:await fsSummary(e).catch(()=>null),checks:"
  ]
]
for(const [a,b] of changes){
 if(src.split(a).length!==2)throw Error('Revisar versión del panel antes de continuar: '+a)
 src=src.replace(a,()=>b)
}
process.stdout.write(src)
