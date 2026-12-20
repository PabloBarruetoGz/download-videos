import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DiagnosticsModule } from './observability/diagnostics';
import { TelemetryController } from './observability/telemetry.controller';
import { appConfig } from './config/app.config';
import { DownloadsModule } from './modules/downloads/downloads.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  controllers: [TelemetryController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
    }),
    DiagnosticsModule,
    HealthModule,
    DownloadsModule,
  ],
})
export class AppModule {}
