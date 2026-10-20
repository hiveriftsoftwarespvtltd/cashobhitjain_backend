import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';

export interface HealthCheckResult {
  status: 'ok' | 'degraded';
  timestamp: string;
  uptime: number;
  environment: string;
  system: {
    nodeVersion: string;
    memoryUsageMB: {
      rss: number;
      heapTotal: number;
      heapUsed: number;
    };
  };
  database: {
    status: 'connected' | 'connecting' | 'disconnecting' | 'disconnected' | 'unknown';
    readyState: number;
    name: string | null;
    host: string | null;
  };
}

@Injectable()
export class HealthService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
  ) {}

  check(): HealthCheckResult {
    const readyState = this.connection.readyState;
    const dbStatusMap: Record<number, HealthCheckResult['database']['status']> = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };

    const dbStatus = dbStatusMap[readyState] || 'unknown';
    const isDbHealthy = readyState === 1;

    const memory = process.memoryUsage();

    return {
      status: isDbHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || 'development',
      system: {
        nodeVersion: process.version,
        memoryUsageMB: {
          rss: Math.round(memory.rss / 1024 / 1024),
          heapTotal: Math.round(memory.heapTotal / 1024 / 1024),
          heapUsed: Math.round(memory.heapUsed / 1024 / 1024),
        },
      },
      database: {
        status: dbStatus,
        readyState,
        name: this.connection.name || null,
        host: this.connection.host || null,
      },
    };
  }
}
