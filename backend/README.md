# Backend

API REST NestJS para resolver y transmitir descargas MP4 desde plataformas soportadas.

## Endpoints

- `GET /api/download?url=<videoUrl>`: transmite el video como archivo MP4.
- `GET /health`: health check.
- `GET /docs`: Swagger/OpenAPI.

## Estructura

- `src/modules/downloads`: modulo de negocio de descargas.
- `src/common`: filtros, pipes, middlewares e interceptores transversales.
- `src/config`: lectura y validacion de variables.
- `src/database`: preparado para integracion futura con ORM.
- `src/shared`: tipos y utilidades compartidas.

## Scripts

```bash
npm run dev
npm run build
npm run test
npm run lint
```
