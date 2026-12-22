// Genera el módulo de prueba a partir del worker.mjs actual. Requiere el binding KV VIVO del agente.
// node panel-vivo.mjs worker.mjs > panel-prueba.mjs
import {readFileSync} from 'node:fs'
let src=readFileSync(process.argv[2],'utf8')
const changes=[
  [
    "<div id=\"dash\" hidden>",
    "<div id=\"dash\" hidden><section><div class=\"line\"><small>CASA · VIVO V2058</small><button class=\"alt\" id=\"vUpdate\">Actualizar panel</button></div><h2 id=\"vTitle\">Consultando…</h2><p id=\"vTime\"></p><div id=\"vGrid\" style=\"display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,175px),1fr));gap:8px;margin-top:14px\"></div></section>"
  ],
  [
    "async function read(){",
    "function drawVivo(v){\n const grid=$('#vGrid');grid.replaceChildren()\n const time=Date.parse(v?.recibido),age=Math.floor((Date.now()-time)/60000)\n const valid=Number.isFinite(time)\n txt('#vTitle',!valid?'Sin reporte del Vivo':age>14?'Reporte atrasado':age< -1?'Revisar hora del reporte':'Reporte reciente')\n txt('#vTime',valid?'Última lectura · '+new Date(time).toLocaleString('es-CL',{timeZone:'America/Santiago'})+' · Santiago':'El resto del panel sigue disponible.')\n if(!valid)return\n const num=(x,u='',d=1)=>Number.isFinite(x)?x.toLocaleString('es-CL',{maximumFractionDigits:d})+u:'—'\n const size=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?num(a/1000,'',2)+' de '+num(b/1000,' GB',2):'—'\n for(const [label,value] of [['Batería',num(v.bateria,' %')+(v.cargando===true?' · Cargando':v.cargando===false?' · Sin carga externa':'')],['Temperatura',num(v.temperaturaC,' °C')],['CPU HomeDroid',num(v.cpuHomeDroid,' %')],['n8n',v.n8n===true?'Operativo':v.n8n===false?'Con fallo':'—'],['RAM libre',size(v.ramLibreMB,v.ramTotalMB)],['Espacio libre',size(v.espacioLibreMB,v.espacioTotalMB)]]){\n const el=document.createElement('article'),title=document.createElement('small'),val=document.createElement('div')\n title.textContent=label;val.textContent=value;el.append(title,val);grid.append(el)\n }\n}\n$('#vUpdate').onclick=()=>read()\nasync function read(){"
  ],
  [
    "fetch('/status',",
    "fetch('/status?panel=1',"
  ],
  [
    "const a=await r.json();if(k!==key)return",
    "const out=await r.json();if(k!==key)return;const a=Array.isArray(out)?out:out.oracle;drawVivo(out.vivo)"
  ],
  [
    "function reset(){pass=false",
    "function reset(){drawVivo(null);pass=false"
  ],
  [
    "}catch{say('No se pudo actualizar.",
    "}catch{drawVivo(null);say('No se pudo actualizar."
  ],
  [
    "it(await fersauStatus(e))",
    "it(new URL(t.url).searchParams.get(\"panel\")===\"1\"?{oracle:await fersauStatus(e),vivo:await readVivoPanel(e)}:await fersauStatus(e))"
  ],
  [
    "export{lH as default}",
    "async function readVivoPanel(env){try{const v=await env.VIVO.get(\"vivo:latest\",\"json\");if(v?.equipo!==\"V2058\")return null;const {recibido,bateria,cargando,temperaturaC,cpuHomeDroid,n8n,ramLibreMB,ramTotalMB,espacioLibreMB,espacioTotalMB}=v;return {recibido,bateria,cargando,temperaturaC,cpuHomeDroid,n8n,ramLibreMB,ramTotalMB,espacioLibreMB,espacioTotalMB}}catch{return null}}\nexport{lH as default}"
  ],
  [
    "<footer><span>",
    "<footer><span>Desarrollado por <a style=\"color:#65e8cf\" href=\"https://www.instagram.com/webdesing.fersau/\" target=\"_blank\" rel=\"noopener noreferrer\">@webdesing.fersau</a> · "
  ]
]
for(const [a,b] of changes){
 if(src.split(a).length!==2)throw Error('Revisar versión del panel antes de continuar: '+a)
 src=src.replace(a,()=>b)
}
process.stdout.write(src)
