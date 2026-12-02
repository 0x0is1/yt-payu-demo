import { razorpayGateway } from '../gateways/razorpayGateway';
import { fulfillPaymentSaga } from '../sagas/fulfillPaymentSaga';
import { SagaDomainError } from '../sagas/sagaOrchestrator';

export async function handleRazorpayWebhook({ request, headers, set }: { request: Request; headers: any; set: any }) {
  const signature = headers['x-razorpay-signature'];
  if (!signature) {
    set.status = 400;
    return { success: false, error: 'Missing signature header' };
  }

  const rawBody = await request.text();

  let isValid = false;
  try {
    isValid = razorpayGateway.verifyWebhookSignature(rawBody, signature);
  } catch (err: any) {
    set.status = 500;
    return { success: false, error: err.message };
  }

  if (!isValid) {
    set.status = 400;
    return { success: false, error: 'Invalid signature' };
  }

  let eventData: any;
  try {
    eventData = JSON.parse(rawBody);
  } catch {
    set.status = 400;
    return { success: false, error: 'Invalid JSON' };
  }

  if (eventData.event !== 'payment.captured') {
    return { success: true, ignored: true, event: eventData.event };
  }

  const paymentEntity = eventData.payload?.payment?.entity;
  const paymentId: string | undefined = paymentEntity?.id;
  const notesOrderId: string | undefined = paymentEntity?.notes?.orderId;
  const rzpOrderId: string | undefined = paymentEntity?.order_id;
  const targetOrderId = notesOrderId || rzpOrderId;

  if (!targetOrderId || !paymentId) {
    return { success: true, ignored: true, reason: 'Missing order_id or payment_id' };
  }

  try {
    const result = await fulfillPaymentSaga.execute({
      kind: 'razorpay_webhook',
      orderId: targetOrderId,
      paymentId,
      razorpayOrderId: rzpOrderId || undefined,
      amountPaise: paymentEntity?.amount,
      method: paymentEntity?.method,
    });

    return {
      success: true,
      fulfilled: true,
      idempotentHit: result.idempotentHit,
      order: result.order,
    };
  } catch (err: any) {
    if (err instanceof SagaDomainError && err.statusCode === 404) {
      return { success: true, ignored: true, reason: 'Order not found in database' };
    }
    set.status = 500;
    return { success: false, error: err?.message || 'Webhook processing error' };
  }
}
