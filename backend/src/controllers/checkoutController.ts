import { calculatePricingSchema, submitCustomerDetailsSchema } from '../validators/schemas';
import { checkoutService } from '../services/checkoutService';
import { SagaDomainError } from '../sagas/sagaOrchestrator';

export async function calculatePricingHandler({ params, body, set }: { params: { identifierId: string }; body: any; set: any }) {
  const parseResult = calculatePricingSchema.safeParse(body || {});
  if (!parseResult.success) {
    set.status = 400;
    return { success: false, errors: parseResult.error.flatten() };
  }

  try {
    const pricing = await checkoutService.calculateAndPersistPricing(params.identifierId, parseResult.data);
    return {
      success: true,
      pricing,
    };
  } catch (err: any) {
    if (err instanceof SagaDomainError) {
      set.status = err.statusCode;
      return { success: false, error: err.message };
    }
    set.status = 500;
    return { success: false, error: err?.message || 'Failed to calculate pricing' };
  }
}

export async function submitCustomerDetailsHandler({ params, body, set }: { params: { identifierId: string }; body: any; set: any }) {
  const parseResult = submitCustomerDetailsSchema.safeParse(body);
  if (!parseResult.success) {
    set.status = 400;
    return { success: false, errors: parseResult.error.flatten() };
  }

  try {
    const result = await checkoutService.submitCustomerDetails(params.identifierId, parseResult.data);
    return {
      success: true,
      order: result.order,
      pricing: result.pricing,
    };
  } catch (err: any) {
    if (err instanceof SagaDomainError) {
      set.status = err.statusCode;
      return { success: false, error: err.message };
    }
    set.status = 500;
    return { success: false, error: err?.message || 'Failed to update customer details' };
  }
}
