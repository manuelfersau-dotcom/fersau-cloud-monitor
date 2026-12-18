# Panel 2.2

Desde panel/ usa Node 22 o posterior, npm ci y node build.mjs. El archivo out.mjs es el módulo completo del Worker. Vincula LOG al KV anterior y AUTH a D1 con schema.sql aplicado. Conserva READ_KEY y WRITE_KEY como secretos. La dirección y el identificador de WebAuthn están fijados al dominio original. El servicio requiere HTTPS y conexión. No almacena los datos de monitorización en caché local.

Para aprobar una llave, el propietario entra con READ_KEY y pulsa Registrar. Comprueba el identificador de 16 dígitos hexadecimales directamente en su pantalla. Desde la consola de D1 fersau-monitor-auth-v22, sustituye únicamente el identificador y ejecuta:

    UPDATE credentials SET active=1 WHERE ref='IDENTIFICADOR' AND active=0 AND created>=(unixepoch()-86400)*1000 RETURNING ref;

Exige una única fila devuelta. Nunca habilites una solicitud que no reconozcas. La aprobación no concede permisos sobre Oracle. Las solicitudes pendientes caducan en 24 horas. Las llaves sincronizadas por el gestor pueden aparecer en varios equipos. Revocar una llave deshabilita todas sus copias y sesiones. Para recuperar acceso sin la llave, usa la clave habitual. Para revocación administrativa elimina por ref en D1. Las sesiones validan que la credencial siga activa. Duración máxima 12 horas o 30 días con Recordarme.
