// Aplicar al módulo con la tarjeta Vivo. Tabla D1 en AUTH.
// CREATE TABLE IF NOT EXISTS vivo_samples (t INTEGER PRIMARY KEY,b REAL,temp REAL,cpu REAL,ram REAL,disk REAL,charge INTEGER,n INTEGER)
// Cron 3-59/5 * * * *
import {readFileSync} from 'node:fs'
let src=readFileSync(process.argv[2],'utf8')
const changes=[
  [
    "</style>",
    "#dash section{border-radius:20px;padding:clamp(14px,3vw,26px)}#vGrid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px!important}#vGrid article{margin:0;grid-column:auto;background:#091e2e;padding:14px}#vGrid article div{font-size:clamp(16px,2vw,21px);font-weight:650;margin-top:6px}#vGrid small{letter-spacing:.6px}#notice{padding:12px 15px;border-radius:12px;border-left:4px solid;font-weight:600}.good{background:#103937;color:#91f5d9}.warn{background:#422f1d;color:#ffd28d}dialog{inset:0 auto 0 0;margin:0;height:100dvh;max-height:100dvh;border:0;background:#0d2332;color:white;padding:26px;width:min(80vw,315px)}dialog::backdrop{background:#020913ad}dialog a{display:block;padding:18px 0;color:#dffbf7;text-decoration:none;border-bottom:1px solid #254053}select{background:#102637;color:white;padding:10px;border:1px solid #486073;border-radius:9px;font:inherit}#trend{position:relative;height:130px;margin:16px 0;border-bottom:1px solid #527081;background:repeating-linear-gradient(#284354 0 1px,transparent 1px 25%)}#trend button{position:absolute;bottom:0;padding:0;min-width:0;min-height:0;background:linear-gradient(#67eaca,#268ea4);border-radius:4px 4px 0 0;border:none}#trend button:focus,#trend button:hover{background:#ffd28d}#point{color:#89efdc}#topline{margin:16px 0}#dash section{scroll-margin-top:12px}@media(max-width:680px){#vGrid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}#vGrid article{padding:11px}#vGrid article div{font-size:16px}#dash select{font-size:14px}#dash .line{gap:8px}}</style>"
  ],
  [
    "<title>Fersau \\u2022 Monitor de capacidad</title>",
    "<title>FerSau Control Center</title>"
  ],
  [
    "<h1>Monitor de capacidad</h1><p>Ampere A1 \\xB7 2 OCPU \\xB7 12 GB RAM \\xB7 Disco de 80 GB</p>",
    "<h1>FerSau Control Center</h1><p>Servidor en casa · Capacidad de Oracle Cloud</p>"
  ],
  [
    "<div id=\"dash\" hidden><section>",
    "<div id=\"dash\" hidden><div class=\"line\" id=\"topline\"><button id=\"navOpen\" class=\"alt\">☰ Menú</button><small>VIVO + ORACLE</small></div><dialog id=\"drawer\"><button class=\"alt\">Cerrar ×</button><a href=\"#topline\">Resumen</a><a href=\"#vHome\">Servidor Vivo</a><a href=\"#historyV\">Historial del Vivo</a><a href=\"#oracleA\">Oracle Cloud</a><a href=\"#cards\">Actividad de GitHub</a><a href=\"#exit\">Cuenta y salida</a></dialog><div id=\"notice\" role=\"status\"></div><section id=\"vHome\">"
  ],
  [
    "<section><div class=\"line\"><small>CLOUDFLARE",
    "<section id=\"historyV\"><small>VIVO · ÚLTIMOS 7 DÍAS</small><h2>Historial del servidor</h2><div class=\"line\"><select aria-label=\"Métrica\" id=\"metric\"><option value=\"b\">Batería</option><option value=\"temp\">Temperatura</option><option value=\"cpu\">CPU HomeDroid</option><option value=\"ram\">RAM libre</option><option value=\"disk\">Espacio libre</option></select><select id=\"period\" aria-label=\"Período\"><option value=\"24\">24 horas</option><option value=\"168\">7 días</option></select></div><p id=\"point\"></p><div id=\"trend\"></div><p id=\"range\"></p><p id=\"stats\"></p><details><summary>Cómo leer el gráfico y los avisos</summary><p>Cada barra muestra un promedio por hora. Tócala para ver el valor. Los espacios vacíos indican horas sin muestras. Hora de Santiago.</p><p>Avisos del Vivo al llegar al 20 % de batería o a 40 °C, con menos de 500 MB de RAM o 5 GB de espacio libre, si falla n8n o tras 15 minutos sin datos.</p></details></section><section id=\"oracleA\"><p>Oracle · Ampere A1 · 2 OCPU · 12 GB RAM · 80 GB</p><div class=\"line\"><small>CLOUDFLARE"
  ],
  [
    "function drawVivo(v){",
    "let vivoRows=[]\nfunction paintSeries(){\n const key=$('#metric').value,hours=Number($('#period').value),rows=vivoRows.filter(x=>x.t>Date.now()-hours*3600000),g=$('#trend')\n g.replaceChildren()\n const unit={b:'%',temp:'°C',cpu:'%',ram:'GB',disk:'GB'}[key]\n const values=rows.map(x=>x[key]),max=Math.max(1,...values)\n const stamp=t=>new Date(t).toLocaleString('es-CL',{timeZone:'America/Santiago',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})\n txt('#stats',rows.length?rows.reduce((s,x)=>s+x.total,0)+' muestras · Batería mínima '+Math.min(...rows.map(x=>x.low))+' % · Máxima '+Math.max(...rows.map(x=>x.peak)).toFixed(1)+' °C':'Sin muestras en este período')\n txt('#range',rows.length?stamp(rows[0].t)+' — '+stamp(rows.at(-1).t):'')\n txt('#point',rows.length?'Último promedio horario · '+values.at(-1)+' '+unit:'')\n const start=Math.floor((Date.now()-hours*3600000)/3600000)\n for(const x of rows){\n const bar=document.createElement('button'),desc=stamp(x.t)+' · '+x[key]+' '+unit\n bar.type='button';bar.title=desc;bar.setAttribute('aria-label',desc)\n bar.style.left=100*(Math.floor(x.t/3600000)-start)/(hours+1)+'%'\n bar.style.width=82/(hours+1)+'%';bar.style.height=Math.max(4,x[key]*96/max)+'%'\n bar.onclick=bar.onfocus=()=>txt('#point',desc);g.append(bar)\n }\n}\n$('#period').onchange=$('#metric').onchange=paintSeries\n$('#navOpen').onclick=()=>$('#drawer').showModal()\n$('#drawer').onclick=()=>$('#drawer').close()\nfunction healthVivo(v,history){\n vivoRows=history||[];paintSeries()\n const flags=[],age=Date.now()-Date.parse(v?.recibido)\n if(!Number.isFinite(age)||age>=900000)flags.push('Sin reporte reciente · revisa HomeDroid y n8n')\n else{\n if(v.bateria<=20)flags.push('Batería baja · '+v.bateria+' %')\n if(v.temperaturaC>=40)flags.push('Temperatura de batería elevada')\n if(v.ramLibreMB<500)flags.push('Menos de 500 MB de RAM libre')\n if(v.espacioLibreMB<5000)flags.push('Menos de 5 GB disponibles')\n if(v.n8n===false)flags.push('n8n reportó un fallo')\n }\n if(!history)flags.push('Historial no disponible')\n txt('#notice',flags.join(' • ')||'Sin alertas del Vivo')\n $('#notice').className=flags.length?'warn':'good'\n}\nfunction drawVivo(v,history){healthVivo(v,history);"
  ],
  [
    "drawVivo(out.vivo)",
    "drawVivo(out.vivo,out.history)"
  ],
  [
    "vivo:await readVivoPanel(e)}",
    "vivo:await readVivoPanel(e),history:await vivoHistory(e)}"
  ],
  [
    "var lH={async fetch(t,e)",
    "async function vivoTick(e){\n const v=await readVivoPanel(e),t=Date.parse(v?.recibido),now=Date.now(),limit=now-604800000\n const q=[e.AUTH.prepare('DELETE FROM vivo_samples WHERE t<?').bind(limit)]\n if(t>=limit&&t<=now+60000&&[v.bateria,v.temperaturaC,v.cpuHomeDroid,v.ramLibreMB,v.espacioLibreMB].every(Number.isFinite))\n q.push(e.AUTH.prepare('INSERT OR IGNORE INTO vivo_samples VALUES (?,?,?,?,?,?,?,?)').bind(t,v.bateria,v.temperaturaC,v.cpuHomeDroid,v.ramLibreMB,v.espacioLibreMB,Number(v.cargando===true),Number(v.n8n===true)))\n await e.AUTH.batch(q)\n}\nasync function vivoHistory(e){\n try{return (await e.AUTH.prepare(\"SELECT max(t) t,round(avg(b),1) b,round(avg(temp),1) temp,round(avg(cpu),1) cpu,round(avg(ram)/1000,2) ram,round(avg(disk)/1000,2) disk,count(*) total,min(b) low,max(temp) peak FROM vivo_samples WHERE t>=? GROUP BY CAST(t/3600000 AS INTEGER) ORDER BY t\").bind(Date.now()-604800000).all()).results}catch{return null}\n}\nvar lH={async scheduled(event,e){await vivoTick(e)},async fetch(t,e)"
  ]
]
for(const [a,b] of changes){
 if(src.split(a).length!==2)throw Error('Revisar versión del panel antes de continuar: '+a)
 src=src.replace(a,()=>b)
}
process.stdout.write(src)
