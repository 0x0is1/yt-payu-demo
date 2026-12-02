import { describe, it, expect, beforeAll } from 'bun:test';
import { app } from '../src/index';
import { initializeDatabase } from '../src/db/migrate';

describe('Order & Checkout REST APIs', () => {
  let adminToken = '';

  beforeAll(async () => {
    await initializeDatabase();
    const loginRes = await app.handle(
      new Request('http://localhost:4000/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@payflow.internal',
          password: 'AdminPassword123!',
        }),
      })
    );
    const loginData = await loginRes.json();
    adminToken = loginData.token;
  });

  let generatedIdentifierId: string;
  let generatedOrderId: string;

  it('blocks unauthenticated access to admin APIs with 401', async () => {
    const ordersRes = await app.handle(new Request('http://localhost:4000/api/admin/orders'));
    expect(ordersRes.status).toBe(401);

    const genRes = await app.handle(
      new Request('http://localhost:4000/api/orders/generate-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseAmount: 1000 }),
      })
    );
    expect(genRes.status).toBe(401);

    const settingsRes = await app.handle(new Request('http://localhost:4000/api/admin/settings'));
    expect(settingsRes.status).toBe(401);
  });

  it('generates an order and payment link via POST /api/orders/generate-link', async () => {
    const res = await app.handle(
      new Request('http://localhost:4000/api/orders/generate-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          baseAmount: 1000,
          programDuration: '3 Months',
          expiryMinutes: 1440,
          isForeign: false,
          country: 'India',
        }),
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.order).toBeDefined();
    expect(data.order.gstRate).toBe(5);
    expect(data.order.totalAmount).toBe(1050);
    expect(data.paymentLink).toContain('/pay/');

    generatedOrderId = data.order.id;
    generatedIdentifierId = data.order.identifierId;
  });

  it('looks up an order by identifierId via GET /api/orders/:identifierId', async () => {
    const res = await app.handle(
      new Request(`http://localhost:4000/api/orders/${generatedIdentifierId}`)
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.order.id).toBe(generatedOrderId);
  });

  it('dynamically calculates flat GST for domestic orders via POST /api/orders/:identifierId/calculate-pricing', async () => {
    const res = await app.handle(
      new Request(`http://localhost:4000/api/orders/${generatedIdentifierId}/calculate-pricing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country: 'India',
          isForeign: false,
        }),
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.pricing.taxType).toBe('flat_gst');
    expect(data.pricing.gstRate).toBe(5);
    expect(data.pricing.gstAmount).toBe(50);
    expect(data.pricing.cgst).toBe(0);
    expect(data.pricing.sgst).toBe(0);
    expect(data.pricing.igst).toBe(0);
    expect(data.pricing.totalAmount).toBe(1050);
    expect(data.pricing.availableMethods).toEqual(['upi', 'bank_transfer']);
  });

  it('generates a foreign order link with 0% GST and fixed 2% Razorpay cut via POST /api/orders/generate-link', async () => {
    const res = await app.handle(
      new Request('http://localhost:4000/api/orders/generate-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          baseAmount: 1000,
          programDuration: '3 Months',
          isForeign: true,
        }),
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.order.isForeign).toBe(true);
    expect(data.order.gstRate).toBe(0);
    expect(data.order.totalAmount).toBe(1000);
    expect(data.order.razorpayFee).toBe(20);
    expect(data.pricing.availableMethods).toEqual(['razorpay']);
  });

  it('calculates 0% extra GST with fixed 2% Razorpay fee for foreign customer', async () => {
    const res = await app.handle(
      new Request(`http://localhost:4000/api/orders/${generatedIdentifierId}/calculate-pricing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country: 'United States',
          isForeign: true,
        }),
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.pricing.isForeign).toBe(true);
    expect(data.pricing.gstRate).toBe(0);
    expect(data.pricing.gstAmount).toBe(0);
    expect(data.pricing.totalAmount).toBe(1000);
    expect(data.pricing.razorpayFee).toBe(20);
    expect(data.pricing.razorpayTotal).toBe(1020);
    expect(data.pricing.availableMethods).toEqual(['razorpay']);
  });

  it('generates a Razorpay link via POST /api/orders/:identifierId/razorpay-link', async () => {
    const res = await app.handle(
      new Request(`http://localhost:4000/api/orders/${generatedIdentifierId}/razorpay-link`, {
        method: 'POST',
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.paymentLinkUrl).toBeDefined();
    expect(data.razorpayFee).toBeGreaterThan(0);
  });

  it('marks order as UPI claimed via POST /api/orders/:identifierId/mark-upi-paid', async () => {
    await app.handle(
      new Request(`http://localhost:4000/api/orders/${generatedIdentifierId}/calculate-pricing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: 'Karnataka',
          country: 'India',
          isForeign: false,
        }),
      })
    );

    const res = await app.handle(
      new Request(`http://localhost:4000/api/orders/${generatedIdentifierId}/mark-upi-paid`, {
        method: 'POST',
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.order.status).toBe('upi_claimed');
  });

  it('admin confirms UPI payment via PATCH /api/admin/orders/:id/confirm-upi', async () => {
    const res = await app.handle(
      new Request(`http://localhost:4000/api/admin/orders/${generatedOrderId}/confirm-upi`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          upiTransactionId: 'UPI_REF_1234567890',
        }),
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.order.status).toBe('paid');
    expect(data.order.upiTransactionId).toBe('UPI_REF_1234567890');
  });

  it('records and confirms bank transfer payment', async () => {
    const createRes = await app.handle(
      new Request('http://localhost:4000/api/orders/generate-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          baseAmount: 3000,
          programDuration: '6 Months',
          expiryMinutes: 0,
        }),
      })
    );
    const createData = await createRes.json();
    const orderId = createData.order.id;
    const identifierId = createData.order.identifierId;

    const claimRes = await app.handle(
      new Request(`http://localhost:4000/api/orders/${identifierId}/mark-bank-paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bankReferenceId: 'HDFC_NEFT_987654' }),
      })
    );
    expect(claimRes.status).toBe(200);
    const claimData = await claimRes.json();
    expect(claimData.order.status).toBe('bank_claimed');

    const confirmRes = await app.handle(
      new Request(`http://localhost:4000/api/admin/orders/${orderId}/confirm-bank`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ bankReferenceId: 'HDFC_NEFT_987654' }),
      })
    );
    expect(confirmRes.status).toBe(200);
    const confirmData = await confirmRes.json();
    expect(confirmData.order.status).toBe('paid');
    expect(confirmData.order.bankReferenceId).toBe('HDFC_NEFT_987654');
  });

  it('lists all orders with attempts via GET /api/admin/orders', async () => {
    const res = await app.handle(
      new Request('http://localhost:4000/api/admin/orders', {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(Array.isArray(data.orders)).toBe(true);
    expect(data.orders.length).toBeGreaterThan(0);
  });

  it('retries an order via POST /api/admin/orders/:id/retry', async () => {
    const res = await app.handle(
      new Request(`http://localhost:4000/api/admin/orders/${generatedOrderId}/retry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ expiryMinutes: 2880 }),
      })
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.order.status).toBe('pending');
  });
});
