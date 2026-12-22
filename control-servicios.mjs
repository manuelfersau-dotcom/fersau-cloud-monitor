// Aplicar al worker.mjs de Control Center. Conservar el cron de cinco minutos.
// CREATE TABLE IF NOT EXISTS center_state (id TEXT PRIMARY KEY, payload TEXT NOT NULL)
import {readFileSync} from 'node:fs'
let src=readFileSync(process.argv[2],'utf8')
const changes=[
  [
    "const r=await fetch('https://'+host+'/'",
    "const r=await (i<3?fetch:e['APP'+i].fetch.bind(e['APP'+i]))('https://'+host+'/'"
  ],
  [
    "checks:await ccGet(e,'checks').catch(()=>null)",
    "checks:await ccFresh(e).catch(()=>null)"
  ],
  [
    "async function ccRun(e){",
    "async function ccFresh(e){const state=await ccGet(e,'checks');if(state&&Date.now()-state.t<720000)return state;await vivoTick(e);return ccRun(e)}\nasync function ccRun(e){"
  ],
  [
    "const prev=old?.apps?.find",
    "const prev=old?.direct?old.apps.find"
  ],
  [
    "x=>x.name===name)\n return {name,code",
    "x=>x.name===name):null\n return {name,code"
  ],
  [
    "const state={t:now,apps,flags,alerts}",
    "const state={direct:true,t:now,apps,flags,alerts}"
  ]
]
for(const [a,b] of changes){
 if(src.split(a).length!==2)throw Error('Revisar versión del panel antes de continuar: '+a)
 src=src.replace(a,()=>b)
}
process.stdout.write(src)
