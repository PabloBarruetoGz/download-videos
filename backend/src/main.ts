import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Diagnostics, errorDetails } from './observability/diagnostics';
import { requestLogging } from './observability/request-logging';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const diagnostics = app.get(Diagnostics);
  app.useLogger(diagnostics);
  app.enableShutdownHooks();
  app.use(requestLogging(diagnostics));
  process.on('uncaughtExceptionMonitor', error => {
    diagnostics.emit('error', 'process.uncaught_exception', errorDetails(error));
  });

  app.setGlobalPrefix('api', { exclude: ['health', 'docs'] });
  app.use(helmet());
  app.enableCors({
    origin: configService.get<string>('app.corsOrigin'),
    exposedHeaders: ['X-Request-Id'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter(diagnostics));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Download Videos API')
    .setDescription('API REST para descargar videos publicos desde plataformas soportadas.')
    .setVersion('1.0.0')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = configService.get<number>('app.port', 3001);
  await app.listen(port);
  diagnostics.emit('info', 'service.started', { port, axiomConfigured: diagnostics.remoteConfigured });
  let previousCpu = process.cpuUsage();
  const metrics = setInterval(() => {
    const currentCpu = process.cpuUsage();
    const memory = process.memoryUsage();
    diagnostics.emit('info', 'process.metrics', {
      rssBytes: memory.rss, heapUsedBytes: memory.heapUsed,
      cpuUserMicros: currentCpu.user - previousCpu.user,
      cpuSystemMicros: currentCpu.system - previousCpu.system,
      uptimeSeconds: Math.round(process.uptime()),
    });
    previousCpu = currentCpu;
  }, 60000).unref();
  app.getHttpServer().once('close', () => clearInterval(metrics));
}

void bootstrap().catch(error => {
  process.stderr.write(JSON.stringify({ event: 'service.bootstrap_failed', ...errorDetails(error) }) + '\n');
  process.exitCode = 1;
});
