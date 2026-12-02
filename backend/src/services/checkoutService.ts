import { db } from '../db/client';
import type { IOrderRepository, IPaymentAttemptRepository, ISagaRepository } from '../interfaces/repositories';
import { orderRepository } from '../repositories/orderRepository';
import { paymentAttemptRepository } from '../repositories/paymentAttemptRepository';
import { sagaRepository } from '../repositories/sagaRepository';
import { calculatePricing } from './taxEngine';
import { SagaDomainError } from '../sagas/sagaOrchestrator';

export class CheckoutService {
  constructor(private readonly orders: IOrderRepository = orderRepository) {}

  public async calculateAndPersistPricing(
    identifierId: string,
    input: { country: string; isForeign: boolean }
  ) {
    return await db.transaction(async (tx) => {
      const order = await this.orders.findByIdentifier(identifierId, tx);
      if (!order) {
        throw new SagaDomainError(404, 'Order not found');
      }

      const pricing = calculatePricing({
        baseAmount: order.baseAmount,
        isFreeTrial: order.isFreeTrial,
        isForeign: input.isForeign,
      });

      await this.orders.updatePricingAndLocation(
        identifierId,
        {
          gstRate: pricing.gstRate,
          cgst: 0,
          sgst: 0,
          igst: 0,
          totalAmount: pricing.totalAmount,
          razorpayFee: pricing.isForeign && !pricing.isFreeTrial ? pricing.razorpayFee : 0,
          country: input.isForeign ? input.country || 'International' : 'India',
          isForeign: pricing.isForeign,
        },
        tx
      );

      return pricing;
    });
  }

  public async submitCustomerDetails(
    identifierId: string,
    input: {
      customerName: string;
      customerEmail?: string;
      customerPhone?: string;
      addressLine?: string;
      city?: string;
      country: string;
      isForeign: boolean;
      nationality: string;
    }
  ) {
    return await db.transaction(async (tx) => {
      const order = await this.orders.findByIdentifier(identifierId, tx);
      if (!order) {
        throw new SagaDomainError(404, 'Order not found');
      }

      const pricing = calculatePricing({
        baseAmount: order.baseAmount,
        isFreeTrial: order.isFreeTrial,
        isForeign: input.isForeign,
      });

      const updated = await this.orders.updateCustomerDetails(
        identifierId,
        {
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          addressLine: input.addressLine,
          city: input.city,
          state: '',
          country: input.isForeign ? input.country || 'International' : 'India',
          isForeign: pricing.isForeign,
          nationality: input.nationality,
          latitude: null,
          longitude: null,
          gstRate: pricing.gstRate,
          cgst: 0,
          sgst: 0,
          igst: 0,
          totalAmount: pricing.totalAmount,
          razorpayFee: pricing.isForeign && !pricing.isFreeTrial ? pricing.razorpayFee : 0,
        },
        tx
      );

      if (!updated) {
        throw new SagaDomainError(500, 'Failed to persist customer details');
      }

      return { order: updated, pricing };
    });
  }
}

export class OrderQueryService {
  constructor(
    private readonly orders: IOrderRepository = orderRepository,
    private readonly attempts: IPaymentAttemptRepository = paymentAttemptRepository,
    private readonly sagas: ISagaRepository = sagaRepository
  ) {}

  public async getNextOrderId() {
    return await this.orders.getNextOrderId();
  }

  public async listAllOrders() {
    return await this.orders.findAll();
  }

  public async lookupByIdentifier(identifierId: string) {
    const order = await this.orders.findByIdentifier(identifierId);
    if (!order) {
      throw new SagaDomainError(404, 'Order not found');
    }

    const isExpired =
      order.expiresAt && order.status !== 'paid' && order.status !== 'trial_active'
        ? new Date(order.expiresAt).getTime() < Date.now()
        : false;

    return { order, isExpired };
  }

  public async getOrderDetail(orderId: string) {
    const order = await this.orders.findById(orderId);
    if (!order) {
      throw new SagaDomainError(404, 'Order not found');
    }
    const [attempts, sagaLogs] = await Promise.all([
      this.attempts.findByOrderId(orderId),
      this.sagas.findByOrderId(orderId),
    ]);
    return { order: { ...order, attempts }, sagas: sagaLogs };
  }
}

export const checkoutService = new CheckoutService();
export const orderQueryService = new OrderQueryService();
