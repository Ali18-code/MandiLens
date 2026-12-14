import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';

const API_BASE = process.env.TEST_API_BASE ?? 'http://127.0.0.1:3000/api/v1';

async function api<T = unknown>(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {},
): Promise<{ status: number; body: T }> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const body = (await res.json().catch(() => null)) as T;
  return { status: res.status, body };
}

describe('MandiLens API — Integration Suite (requires running backend on port 3000)', () => {
  it('verifies health check and MySQL 8.0 connection', async () => {
    const res = await api<{ status: string; database: { status: string } }>(
      '/health',
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database.status, 'connected');
  });

  it('enforces authentication and role-based access control', async () => {
    const unauth = await api('/users/me');
    assert.equal(unauth.status, 401);

    const farmerLogin = await api<{
      accessToken: string;
      user: Record<string, unknown>;
    }>('/auth/login', {
      method: 'POST',
      body: { identifier: 'farmer@mandilens.demo', password: 'Farmer1234!' },
    });
    assert.equal(farmerLogin.status, 200);
    assert.equal('passwordHash' in farmerLogin.body.user, false);

    const adminDenied = await api('/admin/users', {
      token: farmerLogin.body.accessToken,
    });
    assert.equal(adminDenied.status, 403);

    const reportDenied = await api('/admin/reports/overview', {
      token: farmerLogin.body.accessToken,
    });
    assert.equal(reportDenied.status, 403);
  });

  it('returns deterministic ranked market options and handles strict freshness policy', async () => {
    const cropsRes = await api<Array<{ id: number; nameEn: string }>>('/crops');
    assert.equal(cropsRes.status, 200);
    const wheat = cropsRes.body.find((c) => c.nameEn === 'Wheat');
    assert.ok(wheat, 'Wheat crop must exist in catalog');

    const payload = {
      cropId: wheat.id,
      quantity: 100,
      unitCode: 'maund',
      origin: { district: 'Faisalabad' },
      commissionPercent: 2,
      loadingUnloadingCost: 2000,
      packagingCost: 1000,
    };

    const run1 = await api<{ results: Array<{ netProceeds: number }> }>(
      '/profit-engine/compare',
      { method: 'POST', body: payload },
    );
    const run2 = await api<{ results: Array<{ netProceeds: number }> }>(
      '/profit-engine/compare',
      { method: 'POST', body: payload },
    );

    assert.equal(run1.status, 200);
    assert.ok(run1.body.results.length > 0);
    assert.deepEqual(run1.body.results, run2.body.results);

    const strictFresh = await api<{ results: unknown[]; statusMessage: string }>(
      '/profit-engine/compare',
      { method: 'POST', body: { ...payload, maxAgeDays: 1 } },
    );
    assert.equal(strictFresh.status, 200);
    if (strictFresh.body.results.length === 0) {
      assert.match(strictFresh.body.statusMessage, /Insufficient recent data/i);
    }
  });

  it('prevents overselling when two competing offers are accepted concurrently', async () => {
    const cropsRes = await api<
      Array<{ id: number; nameEn: string; units: Array<{ id: number; unitCode: string }> }>
    >('/crops');
    const wheat = cropsRes.body.find((c) => c.nameEn === 'Wheat')!;
    const maund = wheat.units.find((u) => u.unitCode === 'maund')!;

    const farmer = await api<{ accessToken: string }>('/auth/login', {
      method: 'POST',
      body: { identifier: 'farmer@mandilens.demo', password: 'Farmer1234!' },
    });
    const buyer = await api<{ accessToken: string }>('/auth/login', {
      method: 'POST',
      body: { identifier: 'buyer@mandilens.demo', password: 'Buyer1234!' },
    });

    const listing = await api<{ id: number }>('/listings', {
      method: 'POST',
      token: farmer.body.accessToken,
      body: {
        cropId: wheat.id,
        unitId: maund.id,
        quantity: 50,
        grade: 'A',
        expectedPrice: 5200,
        location: 'Faisalabad',
        description: 'Integration test atomic lock lot',
      },
    });
    assert.equal(listing.status, 201);

    const validUntil = new Date(Date.now() + 2 * 86400000).toISOString();
    const overQty = await api(`/listings/${listing.body.id}/offers`, {
      method: 'POST',
      token: buyer.body.accessToken,
      body: { quantity: 80, offeredPrice: 5100, validUntil },
    });
    assert.equal(overQty.status, 400);

    const offer1 = await api<{ id: number }>(
      `/listings/${listing.body.id}/offers`,
      {
        method: 'POST',
        token: buyer.body.accessToken,
        body: { quantity: 50, offeredPrice: 5150, validUntil },
      },
    );
    const offer2 = await api<{ id: number }>(
      `/listings/${listing.body.id}/offers`,
      {
        method: 'POST',
        token: buyer.body.accessToken,
        body: { quantity: 50, offeredPrice: 5175, validUntil },
      },
    );
    assert.equal(offer1.status, 201);
    assert.equal(offer2.status, 201);

    const [r1, r2] = await Promise.all([
      api(`/offers/${offer1.body.id}/respond`, {
        method: 'PATCH',
        token: farmer.body.accessToken,
        body: { action: 'accept' },
      }),
      api(`/offers/${offer2.body.id}/respond`, {
        method: 'PATCH',
        token: farmer.body.accessToken,
        body: { action: 'accept' },
      }),
    ]);

    const sortedStatuses = [r1.status, r2.status].sort();
    assert.deepEqual(sortedStatuses, [200, 409]);

    const after = await api<{ availableQuantity: number; status: string }>(
      `/listings/${listing.body.id}`,
    );
    assert.equal(after.body.availableQuantity, 0);
    assert.equal(after.body.status, 'closed');
  });
});
