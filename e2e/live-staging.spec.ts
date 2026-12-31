import { test, expect } from '@playwright/test';

/**
 * Live staging & production verification suite.
 * STRICT RULE: zero route interception or API mocking. Every probe and page load hits the real backend.
 */
test.describe('Live Cloud Run Verification (Zero Mocks)', () => {
  test.beforeEach(() => {
    if (process.env.USE_REAL_FIREBASE !== 'true') {
      throw new Error(
        'e2e/live-staging.spec.ts requires USE_REAL_FIREBASE=true and a real target PLAYWRIGHT_BASE_URL.'
      );
    }
  });

  test('1. Live probes confirm healthy process, live Firestore ping, frontend and commit SHA', async ({ request }) => {
    const liveRes = await request.get('/api/v1/health/live');
    expect(liveRes.status()).toBe(200);
    const liveData = await liveRes.json();
    expect(liveData.status).toBe('alive');

    const readyRes = await request.get('/api/v1/health/ready');
    expect(readyRes.status()).toBe(200);
    const readyData = await readyRes.json();
    expect(readyData.status).toBe('ready');
    expect(readyData.firebase).toBe('ok');
    expect(readyData.firestoreCheck).toBe('live');
    expect(readyData.frontend).toBe('ok');

    const expectedSha = (process.env.EXPECTED_COMMIT_SHA || '').trim();
    if (expectedSha) {
      expect(readyData.commit).toBe(expectedSha);
    }

    const healthRes = await request.get('/api/v1/health');
    expect(healthRes.status()).toBe(200);
    const healthData = await healthRes.json();
    expect(healthData.status).toBe('healthy');
    expect(healthData.firebase).toBe('ok');
    expect(healthData.firestoreCheck).toBe('live');

    const csrfRes = await request.get('/api/v1/csrf-token');
    expect(csrfRes.status()).toBe(200);
    const csrfData = await csrfRes.json();
    expect(typeof csrfData.csrfToken).toBe('string');
    expect(csrfData.csrfToken.length).toBeGreaterThan(10);
  });

  test('2. Live public API endpoints respond cleanly without server errors', async ({ request }) => {
    const expectAppCheck = process.env.EXPECT_APP_CHECK_ENFORCE === 'true';

    const productsRes = await request.get('/api/v1/products?limit=1');
    if (expectAppCheck) {
      expect([401, 403]).toContain(productsRes.status());
    } else {
      expect(productsRes.status()).toBe(200);
      const productsBody = await productsRes.json();
      expect(Array.isArray(productsBody.products)).toBe(true);
    }

    for (const endpoint of ['/api/v1/real-estate/properties?limit=1', '/api/v1/auto/listings?limit=1']) {
      const res = await request.get(endpoint);
      if (expectAppCheck) {
        expect([401, 403]).toContain(res.status());
      } else {
        expect(res.status(), `${endpoint} must return 200`).toBe(200);
      }
    }
  });

  test('3. Core public routes render live with zero uncaught errors or 5xx API failures', async ({ page }) => {
    const pageErrors: string[] = [];
    const serverFailures: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.url().includes('/api/') && res.status() >= 500) {
        serverFailures.push(`${res.status()} ${res.url()}`);
      }
    });

    for (const routePath of ['/', '/shop', '/immo', '/auto', '/bricolage']) {
      const response = await page.goto(routePath, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `${routePath} document HTTP status`).toBe(200);
      await expect(page.locator('main, header, nav, h1, h2, [role="main"]').first()).toBeVisible({
        timeout: 15000,
      });
    }

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join(' | ')}`).toHaveLength(0);
    expect(serverFailures, `Backend 5xx responses: ${serverFailures.join(' | ')}`).toHaveLength(0);
  });
});
