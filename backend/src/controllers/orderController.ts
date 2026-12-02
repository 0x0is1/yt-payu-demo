import { generateOrderSchema } from '../validators/schemas';
import { orderLifecycleSaga } from '../sagas/orderLifecycleSaga';
import { orderQueryService } from '../services/checkoutService';
import { SagaDomainError } from '../sagas/sagaOrchestrator';

export async function getNextOrderIdHandler() {
  const nextOrderId = await orderQueryService.getNextOrderId();
  return { success: true, nextOrderId };
}

export async function generateLinkHandler({ body, set }: { body: any; set: any; headers?: any }) {
  const parseResult = generateOrderSchema.safeParse(body);
  if (!parseResult.success) {
    set.status = 400;
    return { success: false, errors: parseResult.error.flatten() };
  }

  const result = await orderLifecycleSaga.createOrderLink(parseResult.data);
  return {
    success: true,
    order: result.order,
    pricing: result.pricing,
    paymentLink: result.paymentLink,
  };
}

export async function lookupOrderHandler({ params, set }: { params: { identifierId: string }; set: any }) {
  try {
    const result = await orderQueryService.lookupByIdentifier(params.identifierId);
    return {
      success: true,
      order: result.order,
      isExpired: result.isExpired,
    };
  } catch (err: any) {
    if (err instanceof SagaDomainError) {
      set.status = err.statusCode;
      return { success: false, error: err.message };
    }
    set.status = 500;
    return { success: false, error: err?.message || 'Failed to lookup order' };
  }
}

export async function listOrdersHandler() {
  const ordersList = await orderQueryService.listAllOrders();
  return {
    success: true,
    orders: ordersList,
  };
}

export async function getOrderDetailHandler({ params, set }: { params: { id: string }; set: any }) {
  try {
    const detail = await orderQueryService.getOrderDetail(params.id);
    return {
      success: true,
      order: detail.order,
      sagas: detail.sagas,
    };
  } catch (err: any) {
    if (err instanceof SagaDomainError) {
      set.status = err.statusCode;
      return { success: false, error: err.message };
    }
    set.status = 500;
    return { success: false, error: err?.message || 'Failed to load order detail' };
  }
}

export async function listOrderSagasHandler({ params }: { params: { orderId: string } }) {
  const sagas = await orderQueryService.getOrderSagas(params.orderId);
  return {
    success: true,
    sagas,
  };
}

export async function retryOrderHandler({ params, body, set }: { params: { id: string }; body: any; set: any }) {
  try {
    const additionalMinutes = body?.expiryMinutes ? Number(body.expiryMinutes) : 1440;
    const retried = await orderLifecycleSaga.retryOrder(params.id, additionalMinutes);
    return {
      success: true,
      order: retried,
    };
  } catch (err: any) {
    if (err instanceof SagaDomainError) {
      set.status = err.statusCode;
      return { success: false, error: err.message };
    }
    set.status = 500;
    return { success: false, error: err?.message || 'Failed to retry order' };
  }
}
