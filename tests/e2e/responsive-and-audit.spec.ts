import { test, expect } from '@playwright/test';
import * as fs from 'node:fs';
import * as path from 'node:path';

function collectCodeFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'dist') continue;
      results.push(...collectCodeFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test.describe('FitOS Design System, Responsiveness & Static Code Audit', () => {
  test('enforces zero comments, zero one-sided borders, and <=100 line page.tsx limits', async () => {
    const root = path.resolve(__dirname, '../..');
    const scanDirs = [
      path.join(root, 'apps/admin-mfe/app'),
      path.join(root, 'apps/admin-mfe/components'),
      path.join(root, 'apps/admin-mfe/styles'),
      path.join(root, 'apps/checkout-mfe/app'),
      path.join(root, 'apps/checkout-mfe/components'),
      path.join(root, 'apps/checkout-mfe/styles'),
      path.join(root, 'backend/src'),
    ];

    const files = scanDirs.flatMap(collectCodeFiles);
    expect(files.length).toBeGreaterThan(20);

    const oneSidedBorderPattern = /\b(border-[tblr]|borderTop|borderBottom|borderLeft|borderRight|border-top|border-bottom|border-left|border-right)\b/;

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split(/\r?\n/);

      if (path.basename(file) === 'page.tsx') {
        expect(lines.length, `${file} exceeds 100 lines (${lines.length})`).toBeLessThanOrEqual(100);
      }

      if (/apps[\\/](admin-mfe|checkout-mfe)/.test(file)) {
        expect(oneSidedBorderPattern.test(content), `One-sided border found in ${file}`).toBeFalsy();
      }

      for (const line of lines) {
        const trimmed = line.trim();
        expect(trimmed.startsWith('//'), `Line comment found in ${file}: ${trimmed}`).toBeFalsy();
        expect(trimmed.includes('/*'), `Block comment found in ${file}: ${trimmed}`).toBeFalsy();
        expect(trimmed.includes('{/*'), `JSX comment found in ${file}: ${trimmed}`).toBeFalsy();
        expect(trimmed.includes('<!--'), `HTML comment found in ${file}: ${trimmed}`).toBeFalsy();
      }
    }
  });

  test('blocks unauthenticated admin pages & APIs, removes misc status text, enforces zero scroll whitespace & PayLink branding', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const unauthOrdersRes = await fetch('http://localhost:4000/api/admin/orders');
    expect(unauthOrdersRes.status).toBe(401);
    const unauthSettingsRes = await fetch('http://localhost:4000/api/admin/settings');
    expect(unauthSettingsRes.status).toBe(401);
    const unauthGenRes = await fetch('http://localhost:4000/api/orders/generate-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baseAmount: 100 }),
    });
    expect(unauthGenRes.status).toBe(401);

    const shotDir = 'C:\\Users\\surya\\.gemini\\antigravity-cli\\brain\\40ed4bb0-4078-42d5-9fc0-da64e5a2d069\\scratch\\shots';
    fs.mkdirSync(shotDir, { recursive: true });

    await page.setViewportSize({ width: 1280, height: 800 });
    for (const protectedPath of ['/', '/orders', '/settings', '/account']) {
      await page.goto(`http://localhost:3000${protectedPath}`);
      await expect(page).toHaveURL(/\/login/, { timeout: 15000 });
      await expect(page.locator('nav')).toHaveCount(0);
    }

    await expect(page.locator('h3:has-text("Merchant Administrator Login")')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.fitos-login-left').getByText('PayLink').first()).toBeVisible();
    await expect(page.locator('.fitos-login-left').getByText('by YourTrainer').first()).toBeVisible();
    await expect(page.locator('.fitos-login-left img[src="/logo.png"]')).toBeVisible();
    await page.screenshot({ path: path.join(shotDir, '01-admin-login-desktop.png'), fullPage: true });

    const loginOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(loginOverflow).toBeFalsy();

    await page.fill('#admin-email', 'admin@payflow.internal');
    await page.fill('#admin-password', 'AdminPassword123!');
    await page.click('button:has-text("Sign In as Administrator")');

    await expect(page.locator('h1')).toContainText('Payment Request Generator', { timeout: 15000 });
    await expect(page.locator('text=Live Connected')).toHaveCount(0);
    await expect(page.locator('text=Backend Offline')).toHaveCount(0);
    await expect(page.locator('.fitos-desktop-sidebar').getByText('PayLink')).toBeVisible();
    await expect(page.locator('.fitos-desktop-sidebar').getByText('by YourTrainer')).toBeVisible();
    await expect(page.locator('.fitos-desktop-sidebar img[src="/logo.png"]')).toBeVisible();

    const adminDocOverflowY = await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 2);
    expect(adminDocOverflowY).toBeFalsy();

    await page.screenshot({ path: path.join(shotDir, '02-admin-generator-desktop.png'), fullPage: true });

    await page.fill('#amount', '1500');
    await page.click('button:has-text("Generate Pay Link")');
    await expect(page.locator('h3:has-text("Payment Link Generated")')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(shotDir, '03-admin-generated-link-desktop.png'), fullPage: true });

    const createdOrderId = (await page.locator('span:has-text("ORD-")').first().innerText()).trim();
    const generatedUrl = (await page.locator('span.select-all').first().innerText()).trim();

    await page.click('nav a:has-text("Account")');
    await expect(page.locator('h1')).toContainText('Administrator Account Viewer', { timeout: 15000 });
    await expect(page.locator('text=Reconciliation Efficiency')).toBeVisible();
    await page.screenshot({ path: path.join(shotDir, '04-admin-account-desktop.png'), fullPage: true });

    await page.click('nav a:has-text("Settings")');
    await expect(page.locator('h1')).toContainText('Merchant Settings & System Configuration', { timeout: 15000 });
    await page.screenshot({ path: path.join(shotDir, '05-admin-settings-desktop.png'), fullPage: true });

    await page.goto(`http://localhost:3000/orders/${createdOrderId}`);
    await expect(page.locator('h1')).toContainText(createdOrderId, { timeout: 15000 });
    await page.screenshot({ path: path.join(shotDir, '06-admin-order-detail-desktop.png'), fullPage: true });
    await expect(page.locator('button[role="tab"]:has-text("Saga Ledger")')).toBeVisible();
    await page.click('button[role="tab"]:has-text("Saga Ledger")');
    await expect(page.locator('text=create_order_link')).toBeVisible({ timeout: 10000 });

    await page.goto('http://localhost:3000/orders');
    await expect(page.locator('h1')).toContainText('Payment Requests & Reconciliation', { timeout: 15000 });
    await page.screenshot({ path: path.join(shotDir, '07-admin-orders-desktop.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:3000/orders');
    await expect(page.locator('h1')).toContainText('Payment Requests & Reconciliation', { timeout: 15000 });
    await page.screenshot({ path: path.join(shotDir, '09-admin-orders-mobile.png'), fullPage: true });
    const mobileAdminOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(mobileAdminOverflow).toBeFalsy();

    await expect(page.locator('button[aria-label="Open navigation menu"]')).toBeVisible();

    await page.goto(generatedUrl);
    await expect(page.locator('h2:has-text("Member Registration")')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('header').getByText('PayLink')).toBeVisible();
    await expect(page.locator('header').getByText('by YourTrainer')).toBeVisible();
    await expect(page.locator('header img[src="/logo.png"]')).toBeVisible();
    await page.screenshot({ path: path.join(shotDir, '10-checkout-step1-mobile.png'), fullPage: true });
    const mobileCheckoutOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(mobileCheckoutOverflow).toBeFalsy();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator('h2:has-text("Member Registration")')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(shotDir, '11-checkout-step1-desktop.png'), fullPage: true });

    expect(consoleErrors).toEqual([]);
  });

  test('mobile viewport opens Razorpay mobile payment link while desktop invokes Checkout.js order', async ({ browser }) => {
    const authRes = await fetch(
      'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@payflow.internal',
          password: 'AdminPassword123!',
          returnSecureToken: true,
        }),
      }
    );
    const authData = await authRes.json();

    const genRes = await fetch('http://localhost:4000/api/orders/generate-link', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authData.idToken}`,
      },
      body: JSON.stringify({ baseAmount: 1000, programDuration: '1 Month', expiryMinutes: 1440 }),
    });
    const genData = await genRes.json();
    const checkoutUrl = genData.paymentLink;

    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const mobilePage = await mobileContext.newPage();

    await mobilePage.route('**/api/orders/*/razorpay-link', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          orderId: 'order_mobile_test_001',
          keyId: 'rzp_test_2xGYyaqTbp0HNw',
          amount: 102000,
          paymentLinkUrl: `${checkoutUrl}?status=success&razorpay_payment_id=pay_mobile_001`,
        }),
      });
    });

    await mobilePage.goto(checkoutUrl);
    await expect(mobilePage.locator('#custName')).toBeVisible({ timeout: 15000 });

    const regimeBounds = await mobilePage.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button[aria-pressed]')).map((el) => {
        const rect = el.getBoundingClientRect();
        return { text: (el.textContent || '').trim(), width: rect.width, height: rect.height, right: rect.right };
      });
      return {
        buttons,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        viewportWidth: window.innerWidth,
      };
    });
    expect(regimeBounds.overflow).toBeFalsy();
    expect(regimeBounds.buttons.length).toBeGreaterThanOrEqual(2);
    for (const btn of regimeBounds.buttons) {
      expect(btn.height).toBeGreaterThanOrEqual(44);
      expect(btn.right).toBeLessThanOrEqual(regimeBounds.viewportWidth);
    }

    const shotDir = 'C:\\Users\\surya\\.gemini\\antigravity-cli\\brain\\40ed4bb0-4078-42d5-9fc0-da64e5a2d069\\scratch\\shots';
    fs.mkdirSync(shotDir, { recursive: true });
    await mobilePage.screenshot({ path: path.join(shotDir, '12-checkout-mobile-regime.png'), fullPage: true });
    const stickyMetrics = await mobilePage.evaluate(() => {
      const scroller = document.querySelector('.fitos-checkout-scroll') as HTMLElement | null;
      const header = document.querySelector('.fitos-checkout-header') as HTMLElement | null;
      if (!scroller || !header) return { ok: false, topAfterScroll: -1 };
      scroller.scrollTop = 240;
      const rect = header.getBoundingClientRect();
      return {
        ok: rect.top === 0 && document.documentElement.scrollTop === 0,
        topAfterScroll: rect.top,
      };
    });
    expect(stickyMetrics.ok).toBeTruthy();
    await mobilePage.fill('#custName', 'Mobile User');
    await mobilePage.click('button:has-text("Foreign / International Customer")');
    await expect(mobilePage.locator('text=INR 1020.00').first()).toBeVisible({ timeout: 10000 });
    await mobilePage.click('button:has-text("Proceed to Payment Options")');
    await expect(mobilePage.locator('text=Select Payment Option')).toBeVisible({ timeout: 15000 });
    await mobilePage.screenshot({ path: path.join(shotDir, '13-checkout-mobile-razorpay.png'), fullPage: true });

    const navPromise = mobilePage.waitForURL((u) => u.searchParams.get('razorpay_payment_id') === 'pay_mobile_001', { timeout: 10000 });
    await mobilePage.click('button:has-text("Pay Securely via Razorpay")');
    await navPromise;
    await mobileContext.close();
  });
});
