import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const K6_PROFILE = __ENV.K6_PROFILE || 'load-1000vu';

if (K6_PROFILE !== 'load-1000vu' && K6_PROFILE !== 'smoke-local') {
  throw new Error(
    `Unsupported K6_PROFILE="${K6_PROFILE}". Allowed values: "load-1000vu" (staging load test) or "smoke-local" (local smoke test).`
  );
}

const isSmokeProfile = K6_PROFILE === 'smoke-local';

// Custom metrics: 429 rate-limited responses are counted separately and NEVER enter products_ok_duration
const productsOkDuration = new Trend('products_ok_duration', true);
const productsRateLimitedRate = new Rate('products_rate_limited_rate');
const productsRateLimitedCount = new Counter('products_rate_limited_total');
const nonRateLimitedErrorRate = new Rate('non_rate_limited_error_rate');

// k6 run -e K6_PROFILE=load-1000vu -e BASE_URL=https://... k6/load-test.js
// k6 run -e K6_PROFILE=smoke-local -e BASE_URL=http://127.0.0.1:3000 k6/load-test.js
export const options = {
  tags: {
    profile: K6_PROFILE,
  },
  scenarios: isSmokeProfile
    ? {
        local_smoke_100vu: {
          executor: 'ramping-vus',
          startVUs: 0,
          stages: [
            { duration: '10s', target: 20 },
            { duration: '15s', target: 50 },
            { duration: '15s', target: 100 },
            { duration: '5s', target: 0 },
          ],
          tags: { profile: 'smoke-local' },
        },
      }
    : {
        staging_load_1000vu: {
          executor: 'ramping-vus',
          startVUs: 0,
          stages: [
            { duration: '30s', target: 100 },
            { duration: '1m', target: 100 },
            { duration: '30s', target: 500 },
            { duration: '1m', target: 500 },
            { duration: '30s', target: 1000 },
            { duration: '1m', target: 1000 },
            { duration: '30s', target: 0 },
          ],
          tags: { profile: 'load-1000vu' },
        },
      },
  thresholds: {
    // Existing thresholds preserved unchanged
    http_req_duration: ['p(95)<500'],
    'checks{endpoint:homepage}': ['rate>0.99'],
    'checks{endpoint:health}': ['rate>0.99'],
    // Dedicated /api/v1/products thresholds (429 excluded from ok latency and capped separately)
    'checks{endpoint:products}': ['rate>0.95'],
    products_ok_duration: ['p(95)<500'],
    products_rate_limited_rate: ['rate<0.05'],
    // Overall failure rate thresholds
    http_req_failed: ['rate<0.01'],
    non_rate_limited_error_rate: ['rate<0.01'],
  },
};

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export default function () {
  // 1. Load Homepage
  const resHome = http.get(`${BASE_URL}/`, {
    tags: { endpoint: 'homepage', profile: K6_PROFILE },
  });
  check(
    resHome,
    {
      'homepage status is 200': (r) => r.status === 200,
    },
    { endpoint: 'homepage' }
  );
  nonRateLimitedErrorRate.add(resHome.status !== 200);
  sleep(1);

  // 2. API v1 Liveness Probe
  const resHealth = http.get(`${BASE_URL}/api/v1/health/live`, {
    tags: { endpoint: 'health', profile: K6_PROFILE },
  });
  check(
    resHealth,
    {
      'health/live status is 200': (r) => r.status === 200,
    },
    { endpoint: 'health' }
  );
  nonRateLimitedErrorRate.add(resHealth.status !== 200);

  // 3. Search Products via API v1 (429 counted separately and excluded from ok latency)
  const resSearch = http.get(`${BASE_URL}/api/v1/products?limit=20`, {
    tags: { endpoint: 'products', profile: K6_PROFILE },
    responseCallback: http.expectedStatuses(200, 429),
  });
  const isRateLimited = resSearch.status === 429;
  const isOk = resSearch.status === 200;

  productsRateLimitedRate.add(isRateLimited);
  if (isRateLimited) {
    productsRateLimitedCount.add(1);
  }
  if (isOk) {
    productsOkDuration.add(resSearch.timings.duration);
  }
  nonRateLimitedErrorRate.add(!isOk && !isRateLimited);

  check(
    resSearch,
    {
      'api/v1/products status is 200': (r) => r.status === 200,
    },
    { endpoint: 'products' }
  );
  sleep(1);
}
