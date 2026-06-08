# Decisiones tecnicas

## NestJS para backend

Se migro desde Express plano a NestJS por modularidad, DI, DTOs, pipes, Swagger y mejor escalabilidad.

## `yt-dlp` como infraestructura externa

La logica de extraccion real se delega a `yt-dlp`. Se encapsula en `YtDlpService` para evitar acoplarla a controllers o modulos de dominio.

## Sin base de datos inicial

No existe persistencia requerida para descargar videos publicos. Se deja `src/database` como punto de extension futuro para historial, usuarios, auditoria o limites.

## URLs firmadas de servicios externos

Los markdown exportados desde sssinstagram contenian principalmente analytics, assets y URLs firmadas temporales. No se usan como dependencia estable porque expiran y acoplarian el proyecto a internals de terceros.

## Migracion progresiva

El frontend estatico fue reemplazado por React/TypeScript porque el alcance actual es pequeno. No se agrego router global ni store externo todavia para evitar sobreingenieria; la estructura deja espacio para incorporarlos cuando existan multiples vistas o estado compartido real.
