# Fersau Cloud Monitor 2.1

Panel https://fersau-cloud-monitor.fullertonchile.workers.dev · Santiago · Ubuntu 24.04 ARM64 · A1 Flex 2 OCPU, 12 GB, 80 GB, sin IP pública.

## Instalación existente
El flujo privado monitor.yml usa OCI_SETTINGS y OCI_API_KEY como secretos de Actions. WRITE_KEY se comparte con Cloudflare como secreto de escritura. READ_KEY se configura solo en Cloudflare y se introduce en el navegador. Nunca subas al repositorio claves ni archivos de ~/fersau-cloud. El nuevo panel conserva las 48 últimas muestras y consulta el historial cada minuto mientras esté visible. GitHub programa la comprobación de Oracle al minuto 17 de cada hora y puede retrasarla. El porcentaje corresponde a las muestras concluyentes de las últimas 24 horas, no a un porcentaje del tiempo. Los primeros registros antiguos no indican el modo.

## Cloud Shell
Usa la sesión gh de la instalación original y la cuenta OCI con acceso a las políticas. Desde tu carpeta personal ejecuta:
```bash
export PATH="$HOME/.local/bin:$PATH"
gh api repos/manuelfersau-dotcom/fersau-cloud-monitor/contents/activar.sh --jq .content | base64 -d > ~/activar.sh
bash ~/activar.sh activar
```
Antes de confirmar, lee las reglas. El script crea FersauLaunchA1 en la raíz sin tocar FersauMonitorPolicy. Permite GetResourceAvailability, GetImage y LaunchInstance (las dos últimas solo en Santiago). La autorización de lanzamiento alcanza toda la tenencia en esa región. El código limita nombre, tamaño y número de intentos. No impone un límite económico en Oracle. El grupo debe contener solo al usuario dedicado. Comprueba plan, cuotas, uso mensual y límites de gasto en Oracle, GitHub y Cloudflare. Los permisos pueden tardar en propagarse. La ejecución con AUTO=YES solo intenta crear cuando encuentra capacidad y las tres cuotas regionales revisadas indican uso cero. Revisa cualquier error en Actions.

## Alertas privadas
Crea un bot exclusivo con /newbot en https://t.me/BotFather. Ejecuta bash ~/activar.sh telegram. Pega el token solo en la terminal protegida. Envía el código generado al bot en el chat privado desde tu cuenta y pulsa Enter en la terminal. El script configura TG_TOKEN y TG_CHAT en Actions. Nunca envía esos secretos a Cloudflare. El monitor avisa al vincular y al cambiar de estado o modo. Si el panel no responde pueden repetirse alertas críticas. Si Telegram falla, revisa Actions. Puede que el mismo estado no vuelva a notificarse.

## Operación
WAIT sin capacidad. READY capacidad en modo consulta. ACCEPTED solicitud aceptada. RUNNING servidor en marcha. EXISTS hay una instancia con ese nombre. LIMIT revisa cuotas. STOP, LOCKED o ERROR requieren revisión en Actions y Oracle. La etiqueta fersau-solicitud-v1 se crea ANTES de solicitar la máquina, para cortar duplicados frente a fallos o respuestas ambiguas. No la elimines tras un éxito. Si Oracle rechaza definitivamente el intento, pausa primero, confirma que no hay operación pendiente, instancia ni disco y solo entonces considera retirar la etiqueta. Nunca ejecutes instalar_servidor.sh en paralelo. Docker no se instala con este flujo.

Para suspender nuevos lanzamientos ejecuta bash ~/activar.sh pausa. Para detener el monitoreo cambia ENABLED a NO y cancela ejecuciones en curso. Retira la política FersauLaunchA1 después del aprovisionamiento para quitar permisos de creación. Elimina la clave API dedicada para revocar completamente la identidad de Actions. Cierra la sesión local de gh con gh auth logout -h github.com al terminar, si no la necesitas.
Pruebas sin red con Python 3.12, oci==2.193.0 y python -m unittest test_monitor.
