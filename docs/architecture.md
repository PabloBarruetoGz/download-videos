# Arquitectura

## Vision general

El proyecto queda organizado como monorepo con dos aplicaciones independientes:

- `frontend`: cliente web React que valida la entrada del usuario y redirige a la API de descarga.
- `backend`: API REST NestJS que valida URLs soportadas, prepara `yt-dlp` y transmite el video.

## Frontend

- `app`: bootstrap y composicion principal.
- `components/ui`: componentes visuales reutilizables sin logica de negocio.
- `features/downloader`: dominio de descarga, componentes y paginas propias.
- `hooks`: estado reutilizable y coordinacion de UI.
- `services`: integracion HTTP centralizada.
- `config`: acceso a variables de entorno.
- `types`: tipos compartidos del cliente.
- `utils`: utilidades puras testeables.
- `styles`: estilos globales.

## Backend

- `modules/downloads`: caso de uso principal de descarga.
- `modules/health`: endpoint de salud.
- `common`: filtros, guards, interceptores, middlewares y pipes transversales.
- `config`: configuracion por variables de entorno.
- `database`: punto de entrada futuro para ORM y migraciones.
- `shared`: tipos o utilidades compartidas entre modulos.

## Flujo de descarga

1. El usuario pega una URL en el frontend.
2. El hook `useDownloader` valida formato basico y plataforma.
3. El frontend construye la URL con `downloadsApi`.
4. El backend valida la URL con DTOs y `UrlValidationService`.
5. `DownloadsService` delega la transmision a `YtDlpService`.
6. `YtDlpService` asegura el binario `yt-dlp` y expone un stream.
7. El controller responde con headers de archivo y pipea el stream al cliente.

## Separacion de responsabilidades

- Componentes React no conocen detalles internos de API.
- Hooks coordinan estado, no descargan videos directamente.
- Controllers Nest no contienen logica de negocio.
- Services encapsulan reglas de dominio e infraestructura.
- Configuracion sensible vive en `.env`, no hardcodeada en codigo de aplicacion.
