import { Controller, Get, Header } from '@nestjs/common';

const OPENAPI_SPEC = {
  openapi: '3.0.3',
  info: {
    title: 'MandiLens API',
    version: '1.0.0',
    description:
      "Pakistan's Smart Agricultural Market Intelligence Platform — Verified All-Pakistan Mandi Prices (UN WFP / HDX + Reporter/CSV), Profit & Transport Engine, Direct Farmer-to-Buyer Marketplace, Smart Price Alerts, and Open-Meteo Weather Advisory.",
  },
  servers: [{ url: '/api/v1', description: 'MandiLens v1 REST API' }],
  tags: [
    { name: 'Health', description: 'API & MySQL 8.0 connectivity checks' },
    { name: 'Auth & Users', description: 'JWT auth, RBAC profiles & admin user management' },
    { name: 'Catalog', description: 'Crops, unit conversion factors & Pakistani mandis' },
    { name: 'Market Prices', description: 'Verified prices, WFP/HDX sync, CSV import & audit review' },
    { name: 'Profit Engine', description: 'Multi-mandi net-proceeds ranking & cost calculator' },
    { name: 'Marketplace', description: 'Crop listings, buyer offers & atomic quantity reservation' },
    { name: 'Alerts & Weather', description: 'Target PKR price alerts & live Open-Meteo weather advisory' },
    { name: 'Reports & Notifications', description: 'Role summaries & in-app notifications' },
  ],
  paths: {
    '/health': { get: { tags: ['Health'], summary: 'Check NestJS API and MySQL 8.0 health' } },
    '/auth/register': { post: { tags: ['Auth & Users'], summary: 'Register Farmer or Buyer account' } },
    '/auth/login': { post: { tags: ['Auth & Users'], summary: 'Sign in with email or phone + password' } },
    '/auth/refresh': { post: { tags: ['Auth & Users'], summary: 'Rotate refresh token for new access token' } },
    '/auth/change-password': { patch: { tags: ['Auth & Users'], summary: 'Change authenticated user password' } },
    '/auth/forgot-password': { post: { tags: ['Auth & Users'], summary: 'Request 6-digit password reset code (15m expiry)' } },
    '/auth/reset-password': { post: { tags: ['Auth & Users'], summary: 'Reset password using verified 6-digit code' } },
    '/users/me': {
      get: { tags: ['Auth & Users'], summary: 'Get current authenticated user profile' },
      patch: { tags: ['Auth & Users'], summary: 'Update profile & preferred language (en/ur)' },
    },
    '/users/saved-items': {
      get: { tags: ['Auth & Users'], summary: 'List user saved profit comparisons & buyer searches (MySQL)' },
      post: { tags: ['Auth & Users'], summary: 'Persist a saved comparison or buyer search to MySQL' },
    },
    '/users/saved-items/{id}': {
      delete: { tags: ['Auth & Users'], summary: 'Delete a saved comparison or buyer search' },
    },
    '/crops': { get: { tags: ['Catalog'], summary: 'List active crops and standardized sale units' } },
    '/mandis': { get: { tags: ['Catalog'], summary: 'List active Pakistani agricultural mandis' } },
    '/market-prices': { get: { tags: ['Market Prices'], summary: 'Search dated mandi price observations with provenance' } },
    '/market-prices/history': { get: { tags: ['Market Prices'], summary: 'Get chronological verified price history for trends' } },
    '/reporter/market-prices': {
      get: { tags: ['Market Prices'], summary: 'List reporter own submitted observations' },
      post: { tags: ['Market Prices'], summary: 'Submit new dated mandi price observation (auto-flags >40% swings)' },
    },
    '/admin/market-prices/{id}/review': { patch: { tags: ['Market Prices'], summary: 'Verify, flag, or reject observation with audit log' } },
    '/admin/market-prices/sync-wfp': { post: { tags: ['Market Prices'], summary: 'Sync official UN WFP / HDX Pakistan prices' } },
    '/admin/market-prices/import-csv': { post: { tags: ['Market Prices'], summary: 'Bulk import AMIS / Market Committee daily CSV bulletin' } },
    '/profit-engine/compare': { post: { tags: ['Profit Engine'], summary: 'Compare mandis and rank by estimated net proceeds' } },
    '/profit-engine/estimate-costs': { post: { tags: ['Profit Engine'], summary: 'Calculate single-market itemized selling costs & net return' } },
    '/listings': {
      get: { tags: ['Marketplace'], summary: 'Browse published farmer produce listings' },
      post: { tags: ['Marketplace'], summary: 'Create new farmer crop listing (supports up to 3 photos)' },
    },
    '/listings/upload-photo': {
      post: { tags: ['Marketplace'], summary: 'Upload produce quality image (JPEG/PNG/WebP, max 3 MB)' },
    },
    '/listings/{id}/offers': { post: { tags: ['Marketplace'], summary: 'Submit structured buyer offer on listing' } },
    '/offers/{id}/respond': { patch: { tags: ['Marketplace'], summary: 'Accept (atomic qty reservation), counter, reject, or withdraw offer' } },
    '/price-alerts': {
      get: { tags: ['Alerts & Weather'], summary: 'List user target price alerts' },
      post: { tags: ['Alerts & Weather'], summary: 'Create target PKR alert (auto-notifies when verified rates cross)' },
    },
    '/weather': { get: { tags: ['Alerts & Weather'], summary: 'Live Open-Meteo 5-day forecast & harvest/transport advisory for any Pakistan city' } },
    '/notifications': { get: { tags: ['Reports & Notifications'], summary: 'List user notifications & unread count' } },
    '/admin/reports/overview': { get: { tags: ['Reports & Notifications'], summary: 'Platform-wide KPIs, top crops/mandis, response time & audit logs' } },
    '/admin/reports/data-quality': { get: { tags: ['Reports & Notifications'], summary: 'Market data quality monitor (duplicates, anomalies, stale & missing updates)' } },
    '/reports/farmer-summary': { get: { tags: ['Reports & Notifications'], summary: 'Farmer selling BI, crop performance & inventory count' } },
    '/reports/buyer-summary': { get: { tags: ['Reports & Notifications'], summary: 'Buyer purchase history, avg price & top suppliers' } },
    '/reports/supply-demand': { get: { tags: ['Reports & Notifications'], summary: 'Marketplace supply vs buyer demand intelligence per crop' } },
    '/inventory': {
      get: { tags: ['Farm Inventory'], summary: 'List farmer crop stock, sold qty & harvest dates' },
      post: { tags: ['Farm Inventory'], summary: 'Add farm stock lot' },
    },
    '/inventory/{id}': {
      patch: { tags: ['Farm Inventory'], summary: 'Update farm stock or sold quantity' },
      delete: { tags: ['Farm Inventory'], summary: 'Remove farm stock lot' },
    },
    '/trust/score/{userId}': { get: { tags: ['Trust & Verification'], summary: 'Explainable 0-100 Trust Score with full factor breakdown' } },
    '/trust/reviews/{userId}': { get: { tags: ['Trust & Verification'], summary: 'List verified post-transaction reviews for a user' } },
    '/trust/reviews': { post: { tags: ['Trust & Verification'], summary: 'Submit 1-5 star review after a completed offer transaction' } },
    '/trust/disputes': { post: { tags: ['Trust & Verification'], summary: 'Report suspicious listing, user, or transaction dispute' } },
    '/admin/trust/disputes': { get: { tags: ['Trust & Verification'], summary: 'Admin queue of reported listings & disputes' } },
    '/admin/trust/disputes/{id}': { patch: { tags: ['Trust & Verification'], summary: 'Admin moderate/resolve a dispute report (audit logged)' } },
    '/listings/admin/all': { get: { tags: ['Marketplace'], summary: 'Admin view of all crop listings for moderation' } },
    '/listings/admin/{id}/status': { patch: { tags: ['Marketplace'], summary: 'Admin pause/close suspicious listing (audit logged)' } },
  },
};

@Controller('docs')
export class DocsController {
  @Get('openapi.json')
  getSpec() {
    return OPENAPI_SPEC;
  }

  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  getDocsHtml(): string {
    const rows = Object.entries(OPENAPI_SPEC.paths)
      .flatMap(([path, methods]) =>
        Object.entries(methods).map(
          ([method, meta]) => `
            <tr>
              <td><span class="badge ${method}">${method.toUpperCase()}</span></td>
              <td><code>/api/v1${path}</code></td>
              <td>${meta.tags[0]}</td>
              <td>${meta.summary}</td>
            </tr>`,
        ),
      )
      .join('');

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>MandiLens OpenAPI 3.0 Documentation</title>
  <style>
    body{font-family:Inter,system-ui,sans-serif;background:#0e1613;color:#e6ece8;margin:0;padding:32px 20px;line-height:1.6}
    .wrap{max-width:980px;margin:0 auto}
    h1{margin:0 0 8px;color:#fff;font-size:28px}
    p{color:#a9b9b1;margin:0 0 24px}
    .top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:24px;padding:24px;border-radius:16px;background:linear-gradient(135deg,#143627,#1b4332);border:1px solid rgba(110,231,183,.25)}
    a.btn{display:inline-block;background:#c59b27;color:#143627;text-decoration:none;font-weight:700;padding:10px 16px;border-radius:10px;font-size:13px}
    table{width:100%;border-collapse:collapse;background:#15211c;border-radius:14px;overflow:hidden;border:1px solid #263a31}
    th,td{padding:12px 14px;text-align:left;border-bottom:1px solid #22342c;font-size:13px}
    th{background:#1c2d26;color:#a9b9b1;text-transform:uppercase;font-size:11px;letter-spacing:.05em}
    code{color:#6ee7b7;font-family:ui-monospace,monospace;font-size:12.5px}
    .badge{display:inline-block;padding:3px 8px;border-radius:6px;font-weight:700;font-size:11px}
    .get{background:#1b4332;color:#6ee7b7}.post{background:#422006;color:#facc15}.patch{background:#1e3a5f;color:#93c5fd}.delete{background:#450a0a;color:#fca5a5}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <div>
        <h1>MandiLens REST API v1.0</h1>
        <p style="margin:0;color:#d1fae5">OpenAPI 3.0.3 Reference &mdash; Pakistan's Smart Agricultural Market Intelligence Platform</p>
      </div>
      <a class="btn" href="/api/v1/docs/openapi.json">Download openapi.json</a>
    </div>
    <table>
      <thead><tr><th>Method</th><th>Endpoint</th><th>Domain</th><th>Description</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
</body>
</html>`;
  }
}
