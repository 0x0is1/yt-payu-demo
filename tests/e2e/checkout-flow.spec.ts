import { test, expect, type Page } from '@playwright/test';

async function loginAdmin(page: Page) {
  await page.goto('http://localhost:3000/login');
  await expect(page.locator('#admin-email')).toBeVisible({ timeout: 15000 });
  await page.fill('#admin-email', 'admin@payflow.internal');
  await page.fill('#admin-password', 'AdminPassword123!');
  await page.click('button:has-text("Sign In as Administrator")');
  await expect(page.locator('h1')).toContainText('Payment Request Generator', { timeout: 15000 });
}

test.describe('Customer Checkout Flow, Taxation & Payment Restrictions', () => {
  test('domestic Indian link charges default 5% flat GST and allows UPI & Bank Transfer', async ({ page }) => {
    await loginAdmin(page);

    await page.fill('#amount', '1000');
    await page.selectOption('#programDuration', '1 Month');
    await page.click('button:has-text("India (Domestic)")');
    await page.click('button:has-text("Generate Pay Link")');

    await expect(page.locator('text=Payment Link Generated')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=INR 50.00').first()).toBeVisible();
    await expect(page.locator('text=INR 1050.00').first()).toBeVisible();
    const generatedLink = await page.locator('.select-all').innerText();

    await page.goto(generatedLink);
    await expect(page.locator('#custName')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=Flat 5% GST').first()).toBeVisible();
    await expect(page.locator('text=INR 1050.00').first()).toBeVisible();

    await page.fill('#custName', 'Rohan Kulkarni');
    await page.fill('#custEmail', 'rohan@example.com');
    await page.click('button:has-text("Proceed to Payment Options")');

    await expect(page.locator('text=Select Payment Option')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('button:has-text("UPI Transfer")')).toBeVisible();
    await expect(page.locator('button:has-text("Direct Bank Transfer")')).toBeVisible();
    await expect(page.locator('button:has-text("Pay Securely via Razorpay")')).toHaveCount(0);
  });

  test('admin foreign link charges 0% extra GST, shows fixed 2% Razorpay fee, and restricts to Razorpay only', async ({ page }) => {
    await loginAdmin(page);

    await page.click('button:has-text("Foreign (International)")');
    await page.fill('#amount', '1000');
    await page.click('button:has-text("Generate Pay Link")');

    await expect(page.locator('text=Payment Link Generated')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=INR 20.00').first()).toBeVisible();
    await expect(page.locator('text=INR 1020.00').first()).toBeVisible();
    const generatedLink = await page.locator('.select-all').innerText();

    await page.goto(generatedLink);
    await expect(page.locator('#custName')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=0% Extra GST').first()).toBeVisible();
    await expect(page.locator('text=INR 20.00').first()).toBeVisible();
    await expect(page.locator('text=INR 1020.00').first()).toBeVisible();

    await page.fill('#custName', 'John International');
    await page.click('button:has-text("Proceed to Payment Options")');

    await expect(page.locator('text=Select Payment Option')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('button:has-text("Pay Securely via Razorpay")')).toBeVisible();
    await expect(page.locator('button:has-text("UPI Transfer")')).toHaveCount(0);
    await expect(page.locator('button:has-text("Direct Bank Transfer")')).toHaveCount(0);
  });

  test('activates free trial link directly with 0 cost', async ({ page }) => {
    await loginAdmin(page);

    await page.selectOption('#programDuration', 'Free Trial');
    await page.click('button:has-text("Generate Pay Link")');
    await expect(page.locator('text=Payment Link Generated')).toBeVisible({ timeout: 15000 });
    const generatedLink = await page.locator('.select-all').innerText();

    await page.goto(generatedLink);
    await page.fill('#custName', 'Trial Explorer');
    await page.click('button:has-text("Proceed to Payment Options")');

    await expect(page.locator('text=Activate Your Free Trial')).toBeVisible({ timeout: 15000 });
    await page.click('button:has-text("Activate Free Trial Now")');
    await expect(page.locator('text=Free Trial Activated')).toBeVisible({ timeout: 15000 });
  });

  test('displays Payment Successful receipt screen when returning verified via Razorpay callback', async ({ page }) => {
    await loginAdmin(page);

    await page.click('button:has-text("Foreign (International)")');
    await page.fill('#amount', '1000');
    await page.click('button:has-text("Generate Pay Link")');
    await expect(page.locator('text=Payment Link Generated')).toBeVisible({ timeout: 15000 });
    const generatedLink = await page.locator('.select-all').innerText();

    await page.route('**/api/orders/*/verify-razorpay', async (route) => {
      const pathParts = new URL(route.request().url()).pathname.split('/');
      const identifierId = pathParts[3];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          order: {
            id: 'ORD-VERIFIED-99',
            identifierId,
            baseAmount: 1000,
            programDuration: '1 Month',
            totalAmount: 1000,
            razorpayFee: 20,
            isForeign: true,
            status: 'paid',
            paymentMethod: 'razorpay',
            razorpayPaymentId: 'pay_RzpSuccess123',
            customerName: 'Verified Customer',
          },
        }),
      });
    });

    await page.goto(`${generatedLink}?status=success&razorpay_payment_id=pay_RzpSuccess123`);
    await expect(page.locator('text=Payment Successful')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=pay_RzpSuccess123')).toBeVisible();
  });
});
