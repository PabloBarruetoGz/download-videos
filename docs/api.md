# API

## `GET /api/download`

Descarga un video publico como archivo MP4.

### Query params

| Param | Tipo | Requerido | Descripcion |
| --- | --- | --- | --- |
| `url` | string | si | URL publica de Instagram, TikTok, Facebook o YouTube |

### Ejemplo

```bash
curl -L "http://localhost:3001/api/download?url=https%3A%2F%2Fyoutu.be%2FdQw4w9WgXcQ" -o video.mp4
```

## `GET /health`

Retorna estado basico del servicio.

## `GET /docs`

Documentacion Swagger/OpenAPI generada por NestJS.
