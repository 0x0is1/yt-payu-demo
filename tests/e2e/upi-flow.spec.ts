import { test, expect, type Page } from '@playwright/test';

async function loginAdmin(page: Page) {
  await page.goto('http://localhost:3000/login');
  await expect(page.locator('#admin-email')).toBeVisible({ timeout: 15000 });
  await page.fill('#admin-email', 'admin@payflow.internal');
  await page.fill('#admin-password', 'AdminPassword123!');
  await page.click('button:has-text("Sign In as Administrator")');
  await expect(page.locator('h1')).toContainText('Payment Request Generator', { timeout: 15000 });
}

test.describe('Manual UPI Workflow & Admin Reconciliation', () => {
  test('customer completes UPI payment claim and admin confirms it in orders ledger with GST and fee totals', async ({ page }) => {
    await loginAdmin(page);

    await page.click('button:has-text("India (Domestic)")');
    await page.fill('#amount', '1500');
    await page.click('button:has-text("Generate Pay Link")');
    await expect(page.locator('text=Payment Link Generated')).toBeVisible({ timeout: 15000 });

    const generatedLink = await page.locator('.select-all').innerText();
    const rawOrderText = await page.locator('span:has-text("ORD-")').first().innerText();
    const orderIdText = rawOrderText.match(/ORD-\d+/)?.[0] || rawOrderText.trim();

    await page.goto(generatedLink);
    await expect(page.locator('#custName')).toBeVisible({ timeout: 15000 });
    await page.fill('#custName', 'Vikram UPI Tester');
    await page.click('button:has-text("Proceed to Payment Options")');

    await expect(page.locator('text=Scan Dynamic UPI QR')).toBeVisible({ timeout: 15000 });
    await page.click('button:has-text("Done - I Have Paid via UPI")');

    await expect(page.locator('text=UPI Payment Submitted')).toBeVisible({ timeout: 15000 });

    await page.goto('http://localhost:3000/orders');
    await expect(page.locator('text=GST Charged').first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=Razorpay Fees').first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator(`text=${orderIdText}`).first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator('text=GST: INR 75.00').first()).toBeVisible();

    const row = page.locator('tr', { hasText: orderIdText });
    await expect(row).toContainText('UPI Claimed');
    await expect(row).toContainText('RZP Fee: INR 0.00');
    await row.locator('button:has-text("Confirm UPI")').click();

    await page.fill('input[placeholder*="UPI"]', 'UTR889900112233');
    await page.click('button:has-text("Confirm Receipt")');

    await expect(row).toContainText('Paid', { timeout: 15000 });
    await row.locator(`a:has-text("${orderIdText}")`).click();
    await expect(page.locator('text=UTR889900112233').first()).toBeVisible({ timeout: 15000 });
  });
});
