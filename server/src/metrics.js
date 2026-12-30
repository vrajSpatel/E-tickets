import client from 'prom-client';

// Prometheus reads these from GET /metrics every few seconds.
export const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequests = new client.Counter({
  name: 'http_requests_total',
  help: 'HTTP requests by method, route and status',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

const httpDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route'],
  buckets: [0.01, 0.025, 0.05, 0.1, 0.2, 0.3, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

export const ticketsSold = new client.Counter({
  name: 'tickets_sold_total',
  help: 'Tickets sold',
  registers: [register],
});

export const purchases = new client.Counter({
  name: 'purchases_total',
  help: 'Completed purchases',
  registers: [register],
});

export const purchaseConflicts = new client.Counter({
  name: 'purchase_conflicts_total',
  help: 'Purchases refused because there were not enough tickets left, or sales had closed',
  registers: [register],
});

export const dbErrors = new client.Counter({
  name: 'db_errors_total',
  help: 'Requests that failed because of a database error',
  registers: [register],
});

// The route pattern (/api/events/:id), not the URL: one series per event id would grow
// without limit. req.baseUrl can't be used, Express clears it when a request fails.
function routeOf(req) {
  if (!req.route) return 'unmatched';
  const path = req.originalUrl.split('?')[0];
  if (!path.startsWith('/api/')) return req.route.path;

  const pattern = req.route.path.split('/').filter(Boolean);
  const parts = path.split('/').filter(Boolean);
  return `/${[...parts.slice(0, parts.length - pattern.length), ...pattern].join('/')}`;
}

export function measureRequests(req, res, next) {
  const stopTimer = httpDuration.startTimer();
  res.on('finish', () => {
    const route = routeOf(req);
    httpRequests.inc({ method: req.method, route, status: res.statusCode });
    stopTimer({ method: req.method, route });
  });
  next();
}
