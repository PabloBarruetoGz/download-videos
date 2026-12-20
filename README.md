# Download Videos

Aplicación independiente de Gato-Proyectos para guardar y descargar videos públicos autorizados desde YouTube, TikTok, Instagram y Facebook.

## LOCAL

- Web y API mediante proxy local: http://localhost:4040
- Salud: http://localhost:4040/health
- Swagger: http://localhost:4040/docs
- Jenkins: http://localhost:8085/job/Apps/job/DownloadVideos/
- Almacenamiento del host: `~/Workspace/Gato-Proyectos-data/download-videos/local`
- Versiones desplegadas: `~/Workspace/Gato-Proyectos-data/download-videos/state`

## Arquitectura

React, TypeScript y Vite generan la interfaz estática servida por Nginx. Nginx redirige la API a NestJS. El backend ejecuta yt-dlp con FFmpeg/FFprobe y Node como runtime JavaScript. No se requiere base de datos. Las imágenes se construyen para la arquitectura del host, incluida ARM64.

Cada descarga usa un directorio temporal exclusivo. Al terminar, el MP4 validado se mueve a `videos/` dentro del almacenamiento montado. Los nombres son únicos. Los archivos finales se conservan al reiniciar o desplegar. La API limita concurrencia, tamaño y duración, y comprueba el espacio libre antes de iniciar. Los temporales propios se eliminan al finalizar o fallar. La limpieza manual solo considera directorios temporales reconocidos con más de 24 horas.

## Configuración

Copiar `.env.example` a `.env.local` y ajustar las rutas absolutas fuera de Git, UID/GID del host y puerto. El archivo local ya está configurado en esta instalación. Las variables de límites y rutas se documentan en el ejemplo. Docker Desktop debe tener acceso a la ruta de datos.

## Administración

Desde la raíz del proyecto

```sh
DV_VERSION=local ./scripts/compose.sh build
DV_VERSION=local ./scripts/compose.sh up -d --no-build --wait
./scripts/compose.sh ps
./scripts/compose.sh logs -f
./scripts/compose.sh restart
./scripts/compose.sh stop
./scripts/health.sh
./scripts/compose.sh exec -T api bash -s < scripts/clean-temp.sh
```

Para despliegues administrados usar el job Jenkins. El pipeline construye imágenes con la etiqueta del commit y una huella del contenido. Conserva la versión anterior en el directorio de estado. Para volver a ella, ejecutar `DV_STATE_DIR="$HOME/Workspace/Gato-Proyectos-data/download-videos/state" ./scripts/rollback-local.sh` desde el host. No eliminar imágenes anteriores mientras sean necesarias para rollback.

## Desarrollo y pruebas

Node.js 22, npm y las herramientas multimedia son necesarios para ejecutar descargas fuera del contenedor. El backend usa `YT_DLP_BINARY_PATH` y `DV_STORAGE_PATH` cuando se ejecuta directamente. El servidor Vite puede apuntar a una API independiente mediante `VITE_API_BASE_URL`.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
DV_URL=http://localhost:4040 node tests/integration/api.mjs
npx playwright install chromium
DV_URL=http://localhost:4040 npm run test:e2e
```

Las pruebas E2E verifican la interfaz con una respuesta de descarga simulada. Las pruebas de integración comprueban el servicio desplegado y el rechazo de entradas inválidas. Las pruebas unitarias cubren persistencia, errores y concurrencia con un descargador simulado.

## Jenkins y ambientes

El job usa el agente dedicado `download-videos` del controlador existente. Consulta GitHub cada cinco minutos y valida `main`. Para validar cambios sin publicar, seleccionar `USE_LOCAL_WORKTREE`. Esta opción superpone los archivos locales versionados y no ignorados al checkout. La versión desplegada identifica también el contenido local. La ejecución normal usa únicamente GitHub.

El pipeline instala dependencias, ejecuta análisis, pruebas y compilación, construye imágenes, despliega LOCAL y valida salud, API e interfaz. Publica informes y revierte a la versión anterior ante fallos posteriores al despliegue. El agente tiene acceso al socket Docker y debe ejecutar solo código de confianza.

PREPROD y PROD permanecen deshabilitados. Sus ejemplos y condiciones de aprobación están en `config/environments/`. Las etapas de promoción requieren habilitación explícita y parámetros de Jenkins. Para una futura promoción se deben registrar las credenciales de archivo `download-videos-preprod-env` y `download-videos-prod-env`. PREPROD exige aprobación y pruebas de regresión antes de certificar la versión. PROD exige una versión de Git certificada en PREPROD, aprobación manual y respaldo previo del almacenamiento. El script conserva la versión anterior para rollback.

## Operación y límites

La descarga se limita a MP4 disponibles en las plataformas admitidas. Las restricciones de cada plataforma, cambios de extractores y bloqueos de red pueden impedir una descarga. Usar únicamente contenido propio o autorizado. Los videos no se incluyen en Git.

Para diagnóstico consultar `./scripts/compose.sh logs api`, `./scripts/compose.sh logs web` y la consola del build de Jenkins. La API responde con error si no puede guardar el archivo. El almacenamiento debe respaldarse por separado antes de migraciones o mantenimiento.

## Observabilidad con Axiom

La API emite eventos JSON a la salida del contenedor y los envía a Axiom cuando está configurado. Los eventos incluyen solicitudes HTTP, errores, duración y resultado de descargas, causas clasificadas del extractor, fallos del cliente y métricas de memoria y CPU cada minuto. `requestId` permite seguir una solicitud y `fingerprint` agrupa errores similares. La API devuelve `X-Request-Id` en cada respuesta.

### Configuración

Crear un dataset de eventos en Axiom y un token de API con permiso de ingestión limitado a ese dataset. Añadir estas variables al archivo de entorno utilizado por Docker Compose, fuera de Git.

```dotenv
AXIOM_TOKEN=
AXIOM_DATASET=download-videos
AXIOM_DOMAIN=us-east-1.aws.edge.axiom.co
DV_ENVIRONMENT=local
```

Usar `eu-central-1.aws.edge.axiom.co` si el dataset está en Europa. El token permanece en el backend. Para Jenkins, añadir las variables al archivo de entorno correspondiente a cada ambiente. En desarrollo directo se pueden definir en `backend/.env` o en el entorno del proceso.

Reconstruir y desplegar mediante el procedimiento habitual. Comprobar `service.started` con `axiomConfigured: true` en los logs y confirmar que los eventos aparecen en el dataset. Los fallos de envío se notifican en stderr. La cola es limitada y los eventos pueden perderse durante interrupciones prolongadas o cierres abruptos.

La web envía errores de renderizado y errores globales a `/api/telemetry`. El móvil usa `EXPO_PUBLIC_API_URL` como origen de la API y requiere HTTPS en producción. Si no está definido o la API no es accesible, los errores móviles no llegan a Axiom. Los fallos nativos que terminan el proceso requieren un servicio de informes de crashes nativos.

Los eventos excluyen URLs de videos, credenciales, mensajes de error libres y salida cruda del extractor. El endpoint de telemetría valida el formato y limita la frecuencia de recepción. Los eventos del cliente son datos no autenticados y pueden ser falsificados.

### Consultas y alertas

En Axiom, sustituir `download-videos` por el nombre del dataset.

```apl
['download-videos']
| where level == "error"
| summarize count() by event, fingerprint
| sort by count_ desc
```

```apl
['download-videos']
| where event == "extractor.failed"
| summarize count() by reason
```

Configurar alertas para incrementos de `http.exception`, `extractor.failed`, `download.disk_low` y `client.failure`. Revisar también `process.metrics` para detectar crecimiento de memoria. Las alertas y sus destinos se configuran en Axiom.

### Actividad de iPhone

GatoVideos envía eventos `mobile.activity` al backend al abrirse, volver al primer plano, pasar a segundo plano e iniciar, completar, cancelar o fallar una descarga. Cada ejecución del runtime recibe un `sessionId` aleatorio temporal. Se incluyen sistema operativo, versión, plataforma del video y duración cuando corresponde. No se envían enlaces, archivos ni identificadores del dispositivo. Los eventos son de mejor esfuerzo y pueden perderse sin conexión o al cerrar la app.

Configurar `EXPO_PUBLIC_API_URL` en el entorno de compilación de iOS con el origen HTTPS accesible de la API. Para desarrollo se admite HTTP. La instalación actual de Docker LOCAL escucha solo en loopback, por lo que un iPhone físico necesita un origen HTTPS accesible o una conexión de desarrollo autorizada. El archivo `mobile/.env.example` muestra el formato. Las variables `EXPO_PUBLIC_` son visibles en la app y nunca deben contener el token de Axiom.

En Axiom, abrir `gato-development-logs` y consultar

```apl
['gato-development-logs']
| where event == "mobile.activity" and os == "ios"
| project _time, action, sessionId, appVersion, buildNumber, platform, durationMs
| sort by _time desc
```

Los errores JavaScript se registran como `client.failure`. Los cierres nativos de iOS requieren informes de fallos nativos adicionales.

### Conexión de iPhone en la red local

Para desarrollo en una red de confianza, el perfil Compose `mobile` habilita un relay que solo acepta POST de telemetría. Definir `DV_MOBILE_BIND_IP` con la IP privada del Mac y `COMPOSE_PROFILES=mobile` en el archivo local de Compose. La API y la web siguen escuchando en loopback. El relay acepta eventos sin autenticación desde la red local y se debe desactivar al terminar.

En `mobile/.env.local`, configurar `EXPO_PUBLIC_API_URL` con el origen HTTP de esa IP en el puerto 4041 y `EXPO_PUBLIC_TELEMETRY_ALLOW_LAN_HTTP=true`. Reconstruir la app y permitir el acceso a la red local en iOS. Para producción usar HTTPS y omitir la opción HTTP. El Mac y el iPhone deben tener conectividad entre sí.
