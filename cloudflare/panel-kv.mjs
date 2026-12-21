// Aplicar una sola vez al módulo worker.mjs anterior al cambio de KV.
// node panel-kv.mjs worker.mjs > actualizado.mjs
import {readFileSync} from 'node:fs'
function panelKV(src){
const changes=[
['<p id="fastInfo"></p>','<p id="fastInfo"></p><p id="kvUsage"></p>'],
["pass=!key;$('#login')", "txt('#kvUsage',cf&&Number.isFinite(cf.writes)?'KV · '+cf.writes+' de 1.000 escrituras estimadas del monitor ('+(cf.writes/10).toFixed(1)+' %) · Reinicio 00:00 UTC':'KV · Esperando muestra');pass=!key;$('#login')"],
[' consultas válidas y ',' muestras válidas y '],
['a[0].fast={t:b.t','a[0].fast={writes:b.samples.filter(x=>x[0]>=Math.floor(Date.now()/86400000)*86400000).length+a.filter(x=>x.t>=Math.floor(Date.now()/86400000)*86400000).length,t:b.t']
]
for(const [from,to] of changes){if(src.split(from).length!==2)throw Error(from);src=src.replace(from,()=>to)}
return src
}
process.stdout.write(panelKV(readFileSync(process.argv[2],'utf8')))
