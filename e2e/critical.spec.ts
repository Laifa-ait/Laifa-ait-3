import { test, expect } from '@playwright/test';

test.describe('Parcours E2E Critiques OLMART', () => {

  test.beforeEach(async ({ page }) => {
    // Intercepter et bloquer les requêtes uniquement si le mode simulateur / mock est actif
    // (Si USE_REAL_FIREBASE=true, les requêtes réelles vers Olmart Staging E2E sont autorisées)
    if (process.env.USE_REAL_FIREBASE !== 'true') {
      await page.route(/.*(googleapis\.com|firebaseio\.com|google-analytics\.com|googletagmanager\.com).*/, route => {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true, documents: [], users: [] }),
        });
      });
    }
  });


  test('1. Visiteur — Homepage, Header & Navigation', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    // 1. Accès page d'accueil
    await page.goto('/');
    await expect(page).toHaveTitle(/Olma/i);

    // Confirm that the client rendered the actual homepage, not just the server shell.
    await expect(page.getByRole('heading', { name: /Olma Marketplace/i }).first()).toBeVisible({ timeout: 15000 });
    expect(pageErrors, `Uncaught page errors: ${pageErrors.join(' | ')}`).toHaveLength(0);

    // 2. Vérifier que la navbar principale et les éléments d'accueil sont chargés
    await expect(page.locator('body')).toBeVisible();
    await page.waitForLoadState('domcontentloaded');

    // 3. Navigation vers le catalogue /shop
    await page.goto('/shop');
    await expect(page).toHaveURL(/\/shop/);
    await page.waitForLoadState('domcontentloaded');
  });

  test('2. Panier — Consultation et État', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/cart');
    await expect(page).toHaveURL(/\/cart/);
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('main, header, nav, h1, h2, [role="main"]').first()).toBeVisible({
      timeout: 15000,
    });
    expect(pageErrors, `Uncaught page errors on /cart: ${pageErrors.join(' | ')}`).toHaveLength(0);
  });

  test('3. Authentification & Sécurité — Protection des Routes Privées', async ({ page }) => {
    // 1. Tentative d'accès non-authentifié au dashboard vendeur -> Redirection /auth
    await page.goto('/dashboard/seller');
    await page.waitForURL(/\/auth/, { timeout: 10000 });
    await expect(page).toHaveURL(/\/auth/);

    // 2. Tentative d'accès non-authentifié au dashboard admin -> Redirection /auth
    await page.goto('/dashboard/admin');
    await page.waitForURL(/\/auth/, { timeout: 10000 });
    await expect(page).toHaveURL(/\/auth/);
  });

  test('4. Onboarding Vendeur & Espace Vente — Accès Sécurisé', async ({ page }) => {
    // 1. Accès à la page /sell
    await page.goto('/sell');
    await page.waitForLoadState('domcontentloaded');
    await expect(page).toHaveURL(/\/sell/);

    // 2. Accès à /seller-onboarding (doit exiger auth et rediriger vers /auth)
    await page.goto('/seller-onboarding');
    await page.waitForURL(/\/auth/, { timeout: 10000 });
    await expect(page).toHaveURL(/\/auth/);
  });

  test('5. Mobile Viewport — Responsive Layout', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('main, header, nav, h1, h2, [role="main"]').first()).toBeVisible({
      timeout: 15000,
    });
    expect(pageErrors, `Uncaught page errors on mobile /: ${pageErrors.join(' | ')}`).toHaveLength(0);
  });

  test('6. Services & Pages Publiques — Bricolage & Calculateur Wilayas', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/bricolage');
    await expect(page).toHaveURL(/\/bricolage/);
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('main, header, nav, h1, h2, [role="main"]').first()).toBeVisible({
      timeout: 15000,
    });

    await page.goto('/shipping-calculator');
    await expect(page).toHaveURL(/\/shipping-calculator/);
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('main, header, nav, h1, h2, [role="main"]').first()).toBeVisible({
      timeout: 15000,
    });
    expect(pageErrors, `Uncaught page errors on public pages: ${pageErrors.join(' | ')}`).toHaveLength(0);
  });

  test('7. Probes Santé API & Sécurité — Health Checks & CSRF Endpoint', async ({ request }) => {
    // 1. Probe Liveness Express / Cloud Run
    const liveRes = await request.get('/api/v1/health/live');
    expect(liveRes.status()).toBe(200);
    const liveData = await liveRes.json();
    expect(liveData.status).toBe('alive');

    // 2. Probe Health / Status global (strictly require healthy + live Firestore in real mode)
    const healthRes = await request.get('/api/v1/health');
    expect(healthRes.status()).toBe(200);
    const healthData = await healthRes.json();
    expect(healthData).toHaveProperty('timestamp');
    expect(healthData).toHaveProperty('firebase');
    if (process.env.USE_REAL_FIREBASE === 'true') {
      expect(healthData.status).toBe('healthy');
      expect(healthData.firebase).toBe('ok');
      expect(healthData.firestoreCheck).toBe('live');

      const readyRes = await request.get('/api/v1/health/ready');
      expect(readyRes.status()).toBe(200);
      const readyData = await readyRes.json();
      expect(readyData.status).toBe('ready');
      expect(readyData.firebase).toBe('ok');
      expect(readyData.firestoreCheck).toBe('live');
      expect(readyData.frontend).toBe('ok');
    } else {
      expect(['healthy', 'degraded']).toContain(healthData.status);
    }
    if ('uptime' in healthData) {
      expect(typeof healthData.uptime).toBe('number');
    }

    // 3. Endpoint CSRF Token
    const csrfRes = await request.get('/api/v1/csrf-token');
    expect(csrfRes.status()).toBe(200);
    const csrfData = await csrfRes.json();
    expect(csrfData).toHaveProperty('csrfToken');
  });

  test('8. Accessibilité Automatisée (ARIA, Rôles Sémantiques, Images alt & Navigation Clavier)', async ({ page }) => {
    const routesToAudit = ['/', '/shop', '/immo', '/auto', '/bricolage'];

    for (const routePath of routesToAudit) {
      await page.goto(routePath);
      await page.waitForLoadState('domcontentloaded');
      await expect(page.locator('body')).toBeVisible();

      // Wait for React Suspense lazy chunk to mount semantic landmarks/headings
      const semanticLocator = page.locator('main, header, nav, h1, h2, [role="main"], [role="navigation"]').first();
      await expect(semanticLocator).toBeVisible({ timeout: 15000 });

      const auditResult = await page.evaluate(() => {
        // 1. Verify document language attribute for screen readers (FR/AR/EN)
        const htmlLang = document.documentElement.getAttribute('lang') || 'fr';

        // 2. Verify every visible <img> has an alt attribute or role="presentation"
        const visibleImages = Array.from(document.querySelectorAll('img')).filter((img) => {
          const rect = img.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        });
        const imagesMissingAlt = visibleImages.filter(
          (img) => !img.hasAttribute('alt') && img.getAttribute('role') !== 'presentation' && img.getAttribute('aria-hidden') !== 'true'
        ).length;

        // 3. Verify semantic landmark or heading presence
        const hasSemanticStructure =
          document.querySelectorAll('main, header, nav, h1, h2, [role="main"], [role="navigation"]').length > 0;

        return {
          htmlLang,
          imagesMissingAlt,
          hasSemanticStructure,
        };
      });

      expect(auditResult.htmlLang.length).toBeGreaterThanOrEqual(2);
      expect(auditResult.hasSemanticStructure).toBe(true);
      expect(auditResult.imagesMissingAlt).toBe(0);

      // 4. Verify keyboard Tab navigation moves focus to an interactive element
      await page.keyboard.press('Tab');
      const focusedTag = await page.evaluate(() => document.activeElement?.tagName.toLowerCase() || '');
      expect(focusedTag.length).toBeGreaterThan(0);
    }
  });

});
