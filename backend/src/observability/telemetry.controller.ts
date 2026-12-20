import { Body, Controller, HttpCode, Post, Req, HttpException } from '@nestjs/common';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, Matches, IsInt, Min, Max } from 'class-validator';
import type { Request } from 'express';
import { Diagnostics } from './diagnostics';

class ClientEvent {
  @IsIn(['web', 'mobile']) source!: string;
  @IsIn([
    'uncaught',
    'unhandled_rejection',
    'render',
    'download',
    'history_read',
    'history_write',
    'share',
    'preview',
    'delete',
  ])
  operation!: string;
  @IsOptional()
  @IsString()
  @Matches(
    /^(Error|TypeError|RangeError|SyntaxError|ReferenceError|SystemError|[A-Za-z]+Exception)$/,
  )
  errorName?: string;
  @IsOptional()
  @IsIn(['network', 'storage', 'permission', 'unavailable', 'unknown'])
  reason?: string;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @Matches(/^[A-Za-z0-9_.-]{1,100}\.(ts|tsx|js|jsx):\d{1,8}:\d{1,8}$/, { each: true })
  frames?: string[];
}

class MobileActivity {
  @IsIn(['app.open', 'app.foreground', 'app.background', 'download.start', 'download.success', 'download.failure', 'download.cancelled'])
  action!: string;
  @IsString() @Matches(/^[a-f0-9]{32}$/)
  sessionId!: string;
  @IsIn(['ios', 'android', 'web'])
  os!: string;
  @IsString() @Matches(/^[A-Za-z0-9.+_-]{1,40}$/)
  appVersion!: string;
  @IsOptional() @IsString() @Matches(/^[0-9.]{1,20}$/)
  buildNumber?: string;
  @IsOptional() @IsIn(['youtube', 'tiktok', 'instagram', 'facebook', 'linkedin', 'vimeo'])
  platform?: string;
  @IsOptional() @IsInt() @Min(0) @Max(86400000)
  durationMs?: number;
}

@Controller('telemetry')
export class TelemetryController {
  private readonly clients = new Map<string, { count: number; until: number }>();
  private global = { count: 0, until: 0 };
  constructor(private readonly diagnostics: Diagnostics) {}

  @Post()
  @HttpCode(202)
  receive(@Body() event: ClientEvent, @Req() request: Request) {
    this.checkRate(request);
    this.diagnostics.emit('error', 'client.failure', {
      source: event.source,
      operation: event.operation,
      reason: event.reason ?? 'unknown',
      errorName: event.errorName ?? 'Error',
      frames: event.frames ?? [],
    });
    return { accepted: true };
  }

  @Post('activity')
  @HttpCode(202)
  activity(@Body() event: MobileActivity, @Req() request: Request) {
    this.checkRate(request);
    this.diagnostics.emit(event.action === 'download.failure' ? 'warn' : 'info', 'mobile.activity', {
      source: 'mobile', action: event.action, sessionId: event.sessionId, os: event.os,
      appVersion: event.appVersion,
      buildNumber: event.buildNumber, platform: event.platform, durationMs: event.durationMs,
    });
    return { accepted: true };
  }

  private checkRate(request: Request) {
    const now = Date.now();
    if (now >= this.global.until) this.global = { count: 0, until: now + 60000 };
    if (++this.global.count > 600) throw new HttpException('Too many requests', 429);
    if (this.clients.size >= 1000) {
      for (const [key, value] of this.clients) if (now >= value.until) this.clients.delete(key);
    }
    const key = request.ip ?? 'unknown';
    if (!this.clients.has(key) && this.clients.size >= 1000)
      throw new HttpException('Too many requests', 429);
    let client = this.clients.get(key);
    if (!client || now >= client.until) {
      client = { count: 0, until: now + 60000 };
      this.clients.set(key, client);
    }
    if (++client.count > 60) throw new HttpException('Too many requests', 429);
  }
}
