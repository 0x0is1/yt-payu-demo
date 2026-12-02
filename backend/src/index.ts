import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { initializeDatabase } from './db/migrate';
import { ensureLocalFirebaseAdminSeeded } from './lib/firebaseAdmin';
import { requireAdminBeforeHandle } from './middleware/requireAdminAuth';
import {
  generateLinkHandler,
  getNextOrderIdHandler,
  lookupOrderHandler,
  listOrdersHandler,
  getOrderDetailHandler,
  listOrderSagasHandler,
  retryOrderHandler,
} from './controllers/orderController';
import {
  calculatePricingHandler,
  submitCustomerDetailsHandler,
} from './controllers/checkoutController';
import {
  createRazorpayLinkHandler,
  markUpiPaidHandler,
  confirmUpiHandler,
  markBankPaidHandler,
  confirmBankHandler,
  activateFreeTrialHandler,
  verifyRazorpayPaymentHandler,
} from './controllers/paymentController';
import { handleRazorpayWebhook } from './controllers/webhookController';
import { adminWebSocketHandler } from './ws/adminGateway';
import { loginAdminHandler, getAdminMeHandler } from './controllers/adminAuthController';
import {
  getSettingsHandler,
  updateSettingsHandler,
  testRazorpayHandler,
} from './controllers/settingsController';
import { getMerchantSettings, loadMerchantSettings } from './services/settingsService';

await initializeDatabase();
await loadMerchantSettings();
await ensureLocalFirebaseAdminSeeded();

const port = Number(process.env.PORT) || 4000;

export const app = new Elysia()
  .use(
    cors({
      origin: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-razorpay-signature', 'Accept'],
      credentials: true,
    })
  )
  .get('/api/health', () => ({ status: 'ok', timestamp: new Date().toISOString() }))
  .get('/api/config', () => {
    const settings = getMerchantSettings();
    return {
      merchantUpiId: settings.merchantUpiId,
      merchantState: settings.merchantState,
      merchantName: settings.merchantName,
      bankAccountNumber: settings.bankAccountNumber,
      bankIfsc: settings.bankIfsc,
      bankAccountName: settings.bankAccountName,
      bankName: settings.bankName,
    };
  })
  .post('/api/admin/login', loginAdminHandler)
  .group('/api/admin', (adminApp) =>
    adminApp
      .onBeforeHandle(requireAdminBeforeHandle)
      .get('/me', getAdminMeHandler)
      .get('/settings', getSettingsHandler)
      .put('/settings', updateSettingsHandler)
      .post('/settings/test-razorpay', testRazorpayHandler)
      .get('/orders', listOrdersHandler)
      .get('/orders/:id', getOrderDetailHandler)
      .get('/sagas/:orderId', listOrderSagasHandler)
      .post('/orders/:id/retry', retryOrderHandler)
      .patch('/orders/:id/confirm-upi', confirmUpiHandler)
      .patch('/orders/:id/confirm-bank', confirmBankHandler)
  )
  .post('/api/orders/generate-link', generateLinkHandler, {
    beforeHandle: requireAdminBeforeHandle,
  })
  .get('/api/orders/next-id', getNextOrderIdHandler, {
    beforeHandle: requireAdminBeforeHandle,
  })
  .get('/api/orders/:identifierId', lookupOrderHandler)
  .post('/api/orders/:identifierId/calculate-pricing', calculatePricingHandler)
  .post('/api/orders/:identifierId/customer-details', submitCustomerDetailsHandler)
  .post('/api/orders/:identifierId/razorpay-link', createRazorpayLinkHandler)
  .post('/api/orders/:identifierId/verify-razorpay', verifyRazorpayPaymentHandler)
  .post('/api/orders/:identifierId/mark-upi-paid', markUpiPaidHandler)
  .post('/api/orders/:identifierId/mark-bank-paid', markBankPaidHandler)
  .post('/api/orders/:identifierId/activate-trial', activateFreeTrialHandler)
  .post('/api/webhooks/razorpay', handleRazorpayWebhook);

if (!process.env.VERCEL) {
  app.ws('/ws/admin', adminWebSocketHandler);
}

if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Backend service running on http://localhost:${port}`);
  });
}

export default app;
