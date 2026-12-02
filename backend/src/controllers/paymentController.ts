import { confirmUpiSchema, confirmBankSchema, markBankPaidSchema } from '../validators/schemas';
import { initiateRazorpaySaga } from '../sagas/initiateRazorpaySaga';
import { claimManualPaymentSaga } from '../sagas/claimManualPaymentSaga';
import { fulfillPaymentSaga } from '../sagas/fulfillPaymentSaga';
import { SagaDomainError } from '../sagas/sagaOrchestrator';

function handleSagaError(err: any, set: any, fallbackMessage: string) {
  if (err instanceof SagaDomainError) {
    set.status = err.statusCode;
    return { success: false, error: err.message };
  }
  set.status = 500;
  return { success: false, error: err?.message || fallbackMessage };
}

export async function createRazorpayLinkHandler({ params, set }: { params: { identifierId: string }; set: any }) {
  try {
    const result = await initiateRazorpaySaga.execute(params.identifierId);
    return {
      success: true,
      ...result,
    };
  } catch (err: any) {
    return handleSagaError(err, set, 'Failed to initialize Razorpay checkout session');
  }
}

export async function markUpiPaidHandler({ params, set }: { params: { identifierId: string }; set: any }) {
  try {
    const order = await claimManualPaymentSaga.execute({
      identifierId: params.identifierId,
      method: 'upi',
    });
    return {
      success: true,
      order,
    };
  } catch (err: any) {
    return handleSagaError(err, set, 'Failed to record UPI payment claim');
  }
}

export async function confirmUpiHandler({ params, body, set }: { params: { id: string }; body: any; set: any }) {
  const parseResult = confirmUpiSchema.safeParse(body);
  if (!parseResult.success) {
    set.status = 400;
    return { success: false, errors: parseResult.error.flatten() };
  }

  try {
    const result = await fulfillPaymentSaga.execute({
      kind: 'upi_confirm',
      orderId: params.id,
      upiTransactionId: parseResult.data.upiTransactionId,
    });
    return {
      success: true,
      order: result.order,
    };
  } catch (err: any) {
    return handleSagaError(err, set, 'Failed to confirm UPI payment');
  }
}

export async function markBankPaidHandler({ params, body, set }: { params: { identifierId: string }; body: any; set: any }) {
  const parseResult = markBankPaidSchema.safeParse(body || {});
  const bankReferenceId = parseResult.success ? parseResult.data.bankReferenceId : undefined;

  try {
    const order = await claimManualPaymentSaga.execute({
      identifierId: params.identifierId,
      method: 'bank_transfer',
      bankReferenceId,
    });
    return {
      success: true,
      order,
    };
  } catch (err: any) {
    return handleSagaError(err, set, 'Failed to record bank transfer claim');
  }
}

export async function confirmBankHandler({ params, body, set }: { params: { id: string }; body: any; set: any }) {
  const parseResult = confirmBankSchema.safeParse(body);
  if (!parseResult.success) {
    set.status = 400;
    return { success: false, errors: parseResult.error.flatten() };
  }

  try {
    const result = await fulfillPaymentSaga.execute({
      kind: 'bank_confirm',
      orderId: params.id,
      bankReferenceId: parseResult.data.bankReferenceId,
    });
    return {
      success: true,
      order: result.order,
    };
  } catch (err: any) {
    return handleSagaError(err, set, 'Failed to confirm bank transfer');
  }
}

export async function activateFreeTrialHandler({ params, set }: { params: { identifierId: string }; set: any }) {
  try {
    const result = await fulfillPaymentSaga.execute({
      kind: 'free_trial',
      identifierId: params.identifierId,
    });
    return {
      success: true,
      order: result.order,
    };
  } catch (err: any) {
    return handleSagaError(err, set, 'Failed to activate free trial');
  }
}

export async function verifyRazorpayPaymentHandler({ params, body, set }: { params: { identifierId: string }; body: any; set: any }) {
  try {
    const result = await fulfillPaymentSaga.execute({
      kind: 'razorpay_verify',
      identifierId: params.identifierId,
      paymentId: body?.paymentId || body?.razorpay_payment_id,
      razorpayOrderId: body?.orderId || body?.razorpay_order_id,
      signature: body?.signature || body?.razorpay_signature,
    });
    return {
      success: true,
      order: result.order,
    };
  } catch (err: any) {
    return handleSagaError(err, set, 'Failed to verify Razorpay payment');
  }
}
