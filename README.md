# Download Videos

Aplicacion full stack para descargar videos publicos desde Instagram, TikTok, Facebook y YouTube.

## Arquitectura

- `frontend/`: React + TypeScript + Vite.
- `backend/`: NestJS + TypeScript + API REST.
- `docs/`: documentacion tecnica y decisiones.

## Requisitos

- Node.js 20+
- npm 10+

## Inicio rapido

```bash
npm install
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
npm run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:3001`

Swagger: `http://localhost:3001/docs`

## Scripts

- `npm run dev`: levanta frontend y backend.
- `npm run build`: compila ambas apps.
- `npm run test`: ejecuta tests.
- `npm run lint`: valida calidad estatica.
- `npm run format`: aplica Prettier.
