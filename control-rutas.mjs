// Aplicar al worker.mjs de Control Center. Conservar el cron de cinco minutos.
// CREATE TABLE IF NOT EXISTS center_state (id TEXT PRIMARY KEY, payload TEXT NOT NULL)
import {readFileSync} from 'node:fs'
let src=readFileSync(process.argv[2],'utf8')
const changes=[
  [
    "('https://'+host+'/',{redirect:'manual'",
    "('https://'+host+(i===4?'/health':i===5?'/tienda':'/'),{redirect:'manual'"
  ],
  [
    "Se comprueba la página de entrada cada 5 minutos.",
    "Se revisan cada 5 minutos tres páginas y cuatro servicios internos de Cloudflare. Fullerton usa su ruta de salud."
  ]
]
for(const [a,b] of changes){
 if(src.split(a).length!==2)throw Error('Revisar versión del panel antes de continuar: '+a)
 src=src.replace(a,()=>b)
}
process.stdout.write(src)
