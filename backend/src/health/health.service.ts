import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  database: {
    status: 'connected' | 'disconnected';
    engine: string;
    version: string | null;
  };
  timestamp: string;
}

@Injectable()
export class HealthService {
  constructor(private readonly dataSource: DataSource) {}

  async check(): Promise<HealthStatus> {
    let dbConnected = false;
    let version: string | null = null;

    try {
      const rows = (await this.dataSource.query(
        'SELECT VERSION() AS version',
      )) as Array<{ version?: string }>;
      dbConnected = true;
      version = rows[0]?.version ?? null;
    } catch {
      dbConnected = false;
    }

    return {
      status: dbConnected ? 'ok' : 'degraded',
      service: 'mandilens-api',
      database: {
        status: dbConnected ? 'connected' : 'disconnected',
        engine: 'MySQL',
        version,
      },
      timestamp: new Date().toISOString(),
    };
  }
}
