# FerSau Remote Agent · vivo
https://fersau-remote-agent.fullertonchile.workers.dev/vincular

Solo lectura desde Cloudflare. La página pública genera localmente un token aleatorio. El usuario entrega solo la huella pública SHA-256 en hexadecimal. Para autorizar, actualizar únicamente el binding FINGERPRINT del Worker fersau-remote-agent conservando VIVO, usando la huella confirmada por el propietario. Para revocar, vaciar FINGERPRINT. Una sola huella activa. No aceptar valores del usuario como código ni claves de terceros. La clave de escritura se almacena en n8n Header Auth, nunca en GitHub. No hay rutas de lectura ni ejecución remota. Consultar vivo:latest en KV fersau-remote-agent-vivo usando los permisos de Cloudflare y comprobar recibido antes de informar. La consistencia de KV puede retrasar las lecturas. La muestra expira en 24 horas.

Importar FerSau_Agente.json en un workflow nuevo e inactivo. Acceso lector usa Custom Auth restringida a 127.0.0.1 con {"body":{"password":"CLAVE_DE_SOLO_LECTURA"}} dentro de la credencial. Enviar a FerSau usa Header Auth con nombre Authorization y valor copiado en la página, restringido al host del Worker. No guardar ejecuciones, fallos ni progreso en ajustes de n8n. Ejecutar una vez tras la autorización y revisar solo la respuesta final. Si se verifica, publicar para intervalos de 5 minutos. No publicar duplicados. Para detener los envíos despublicar el flujo. Sin Telegram, alertas externas ni órdenes remotas.

Ejecutar node test.mjs con Node 22 o superior. Worker ES module con HTML y JSON embebidos según test.mjs. Sin secretos en el código.
Desarrollado por [@webdesing.fersau](https://www.instagram.com/webdesing.fersau/)
