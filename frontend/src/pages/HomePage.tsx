import { useEffect, useState } from 'react';
import { apiClient, type HealthResponse } from '../services/apiClient';

type ConnectionState =
  | { kind: 'loading' }
  | { kind: 'connected'; data: HealthResponse }
  | { kind: 'error'; message: string };

export function HomePage() {
  const [health, setHealth] = useState<ConnectionState>({ kind: 'loading' });

  const checkConnection = async () => {
    setHealth({ kind: 'loading' });
    try {
      const data = await apiClient.getHealth();
      setHealth({ kind: 'connected', data });
    } catch (err) {
      setHealth({
        kind: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to reach NestJS backend API.',
      });
    }
  };

  useEffect(() => {
    void checkConnection();
  }, []);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-agri-100 bg-agri-800 px-6 py-10 text-white shadow-sm sm:px-10">
        <span className="inline-block rounded-full bg-gold-500/20 px-3 py-1 text-xs font-semibold tracking-wide text-gold-100">
          Phase 1 • Application Foundation
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Know the Market. Maximize Your Profit.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-agri-100 sm:text-base">
          MandiLens helps Pakistani farmers compare mandi prices, estimate net
          earnings after transport and selling costs, and connect with buyers
          through a transparent digital marketplace.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              System Connection Status
            </h2>
            <p className="text-sm text-ink-muted">
              Verifies communication across React, NestJS API (
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                /api/v1/health
              </code>
              ), and MySQL 8.0.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void checkConnection()}
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-slate-50"
          >
            Re-check
          </button>
        </div>

        <div className="mt-5">
          {health.kind === 'loading' && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-ink-muted">
              Checking API and MySQL 8.0 connectivity...
            </div>
          )}

          {health.kind === 'error' && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <p className="font-semibold">Backend unreachable</p>
              <p className="mt-1">{health.message}</p>
            </div>
          )}

          {health.kind === 'connected' && (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-surface p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  API Status
                </p>
                <p className="mt-1 text-base font-semibold text-agri-700">
                  {health.data.status === 'ok' ? 'Connected' : 'Degraded'}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Service: {health.data.service}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-surface p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Database
                </p>
                <p
                  className={`mt-1 text-base font-semibold ${
                    health.data.database.status === 'connected'
                      ? 'text-agri-700'
                      : 'text-red-700'
                  }`}
                >
                  {health.data.database.status === 'connected'
                    ? 'Connected'
                    : 'Disconnected'}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {health.data.database.engine}
                  {health.data.database.version
                    ? ` ${health.data.database.version}`
                    : ''}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-surface p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Checked At
                </p>
                <p className="mt-1 text-sm font-medium text-ink">
                  {new Date(health.data.timestamp).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
