# Fersau Cloud Monitor 2.0

## Instalación desde Oracle Cloud Shell
Sube el ZIP desde Menú > Cargar. Ejecuta desde tu carpeta personal:
```
cd ~
unzip -o Fersau_Monitor.zip -d fersau-monitor-v2
bash fersau-monitor-v2/instalar.sh
```
Requiere gh (GitHub CLI), git, jq, openssl, OCI CLI y los tres archivos de preparación existentes. Si falta gh se intenta descargar y verificar desde GitHub. Si falla, usa https://github.com/cli/cli/releases (Linux según uname -m), comprueba el SHA256 y coloca el binario gh en tu PATH. Usa una sesión de GitHub con permisos de repositorio y workflow. El instalador nunca sube fersau_key. El repositorio se crea privado. GitHub recibe la clave API dedicada mediante Actions Secrets y la clave SSH pública como parte de OCI_SETTINGS. Confía solo en colaboradores que deban poder modificar el flujo. Usa una cuenta de automatización de OCI sin permisos administrativos. Para interrumpir la instalación antes de configurar Oracle, pulsa Enter en el OCID y vuelve a ejecutar luego.

## OCI
El entorno actual usa el compartimento raíz, por lo que hay que limitar cuidadosamente la identidad. Solicita al administrador solo ListInstances, CreateComputeCapacityReport y para crear GetResourceAvailability, GetImage y LaunchInstance con permisos de crear y adjuntar VNIC y adjuntar la subred. Restringe las políticas por operación y recursos donde Oracle lo permita. Evita manage all-resources. Verifica las políticas efectivas y la modalidad de facturación antes de activar. Guía de permisos https://docs.oracle.com/en-us/iaas/Content/Identity/policyreference/corepolicyreference_topic-Permissions_Required_for_Each_API_Operation.htm
Crea un usuario dedicado y agrega el bloque PUBLIC KEY que muestra el instalador en sus claves de API. Escribe el OCID de ese usuario en la terminal. Los archivos privados quedan en ~/fersau-cloud/monitor con permisos locales restringidos. Para revocar, desactiva el flujo y retira esa clave API en Oracle.

## Panel y alertas
En Cloudflare > Workers & Pages > fersau-cloud-monitor > Settings > Variables and Secrets crea dos secretos READ_KEY y WRITE_KEY con el contenido respectivo de los archivos del mismo nombre (sin saltos de línea). Despliega los cambios. Consulta https://fersau-cloud-monitor.fullertonchile.workers.dev con READ_KEY. La página de acceso es pública. Solo se guardan los últimos 48 códigos de estado y horas, sin identificadores, en KV. Puede haber retardo. El panel consulta al pulsar Consultar. Si falta la clave de escritura las ejecuciones aún se ven en Actions. Para Telegram opcional agrega TG_TOKEN y TG_CHAT en los secretos de Actions. Si lo activas se enviarán estados de éxito o incidencias al chat elegido en cada ejecución correspondiente. Sin ellos no hay mensajes externos.

## Activar y detener
Revisa la primera ejecución en https://github.com/manuelfersau-dotcom/fersau-cloud-monitor/actions
WAIT indica falta de capacidad. READY indica capacidad en modo consulta. En Settings > Secrets and variables > Actions > Variables cambia AUTO a YES para permitir el lanzamiento. Para detener el monitor cambia ENABLED a NO y cancela cualquier ejecución en curso. Repetir instalar.sh vuelve al modo consulta. La tarea corre al minuto 17 de cada hora UTC, con posibles retrasos. Controla minutos de Actions y uso de Cloudflare. Configura límites de gasto en sus paneles. Ninguna comprobación garantiza costo cero.

Solo se solicita VM.Standard.A1.Flex en Santiago, 2 OCPU, 12 GB, disco 80 GB, imagen Ubuntu ARM64 preparada, sin IP pública. Si hay cualquier uso de las tres cuotas regionales revisadas se detiene esa ejecución (LIMIT). No verifica consumo histórico mensual. La etiqueta de Git fersau-solicitud-v1 se crea antes del único intento y bloquea nuevos lanzamientos aunque la respuesta se pierda. No borres la etiqueta tras un éxito. ACCEPTED indica solicitud aceptada, comprueba RUNNING en la consola. EXISTS indica que hay una máquina con ese nombre. STOP o ERROR requieren revisar Actions y OCI. Si el intento fue rechazado definitivamente, desactiva primero el flujo y confirma en Oracle que no exista solicitud pendiente, instancia ni disco antes de retirar manualmente la etiqueta de bloqueo. El monitor sigue comprobando hasta desactivar ENABLED. No ejecutes instalar_servidor.sh en paralelo. El monitor no instala Docker ni modifica la red.
Pruebas locales con Python 3.12 y oci==2.193.0 mediante python -m unittest test_monitor.
