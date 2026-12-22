# FerSau · vivo Y53s 2.0
Prueba aislada. Importa FerSau_Monitor_2.json como flujo nuevo. Mantén la versión 1 publicada. Configura en HomeDroid Settings una Viewer password distinta de la clave de administración. Desde el propio vivo en localhost o mediante conexión protegida crea la credencial Custom Auth del nodo Acceso lector con `{"body":{"password":"CLAVE_DE_LECTOR"}}`. Nunca guardes la clave en el flujo. Verifica que no se guarden ejecuciones manuales, exitosas ni fallidas ni progreso, porque el acceso devuelve una cookie. Comprueba America/Santiago. Ejecuta una vez y consulta solo Resultado. Si falla no programes reintentos. Una sesión puede permanecer abierta si se interrumpe el flujo antes de cerrar sesión.
 
Los avisos son indicativos. Se calculan en cada muestra con batería ≤30% desconectada, ≥80% cargando, batería ≥40 °C o indicador hot, espacio <5120 MB o errores de servicio. CPU corresponde a procesos visibles de HomeDroid. La comprobación de n8n es local.
 
## Receptor opcional sin desplegar
Usa un Worker de prueba separado con receptor.mjs, un KV nuevo vinculado como VIVO, cron */5 * * * * y secretos independientes VIVO_READ y VIVO_WRITE de al menos 32 caracteres aleatorios, TELEGRAM_TOKEN y TELEGRAM_CHAT_ID. No reutilices las claves de Oracle. Ejecuta node test.mjs para simular sin mensajes reales.
 
Solo tras preparar el receptor, cambia monitor.invalid por el host HTTPS del Worker en Enviar a FerSau. Configura Header Auth con Authorization y valor Bearer seguido de espacio y VIVO_WRITE. Habilita el nodo y prueba antes de publicar. GET /vivo con Bearer VIVO_READ sirve la última muestra para una futura integración desde el backend del panel. Nunca incluyas claves en el navegador. El cron evalúa cambios desde la primera muestra, con aviso por silencio tras más de 15 minutos en la siguiente comprobación. KV puede demorar la lectura y duplicar o perder transiciones breves. Para revertir despublica v2 y detén el cron de prueba.
 
Desarrollado por [@webdesing.fersau](https://www.instagram.com/webdesing.fersau/)
