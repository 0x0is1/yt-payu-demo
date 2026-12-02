import { db } from '../db/client';
import type { INotificationBroadcaster } from '../interfaces/gateways';
import type { IOrderRepository, OrderRecord } from '../interfaces/repositories';
import { orderRepository } from '../repositories/orderRepository';
import { notificationService } from '../services/notificationService';
import { calculatePricing, type PricingResult } from '../services/taxEngine';
import { SagaDomainError, SagaOrchestrator, sagaOrchestrator } from './sagaOrchestrator';

export interface CreateOrderInput {
  orderId?: string;
  baseAmount: number;
  programDuration: string;
  isFreeTrial: boolean;
  expiryMinutes: number;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  addressLine?: string;
  city?: string;
  state?: string;
  country?: string;
  isForeign?: boolean;
  nationality?: string;
}

interface CreateOrderContext {
  orderId?: string;
  input: CreateOrderInput;
  order?: OrderRecord;
  pricing?: PricingResult;
  paymentLink?: string;
}

interface RetryOrderContext {
  orderId: string;
  additionalMinutes: number;
  order?: OrderRecord;
}

export class OrderLifecycleSaga {
  constructor(
    private readonly orders: IOrderRepository = orderRepository,
    private readonly broadcaster: INotificationBroadcaster = notificationService,
    private readonly orchestrator: SagaOrchestrator = sagaOrchestrator
  ) {}

  public async createOrderLink(input: CreateOrderInput) {
    const idempotencyKey = `create:${input.orderId || 'auto'}:${Date.now()}:${Math.random().toString(36).substring(2, 8)}`;
    const context: CreateOrderContext = { input };

    await this.orchestrator.run({
      sagaType: 'CREATE_ORDER_LINK',
      idempotencyKey,
      context,
      steps: [
        {
          name: 'allocate_and_create_order',
          execute: async (ctx) => {
            const identifierId = `pay_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`;
            const resolvedForeign =
              ctx.input.isForeign !== undefined
                ? Boolean(ctx.input.isForeign)
                : ctx.input.country !== undefined && ctx.input.country.toLowerCase() !== 'india';
            const resolvedCountry =
              ctx.input.country && ctx.input.country.toLowerCase() !== 'india'
                ? ctx.input.country
                : resolvedForeign
                  ? 'International'
                  : 'India';
            const resolvedNationality =
              ctx.input.nationality || (resolvedForeign ? 'Foreign' : 'Indian');

            const pricing = calculatePricing({
              baseAmount: ctx.input.baseAmount,
              isFreeTrial: ctx.input.isFreeTrial,
              isForeign: resolvedForeign,
            });
            const expiresAt =
              ctx.input.expiryMinutes > 0 ? new Date(Date.now() + ctx.input.expiryMinutes * 60 * 1000) : null;

            const created = await db.transaction(async (tx) => {
              const resolvedOrderId =
                ctx.input.orderId && ctx.input.orderId.trim()
                  ? ctx.input.orderId.trim()
                  : await this.orders.allocateNextOrderId(tx);

              return await this.orders.createOrder(
                {
                  id: resolvedOrderId,
                  identifierId,
                  baseAmount: pricing.baseAmount,
                  programDuration: ctx.input.programDuration,
                  isFreeTrial: ctx.input.isFreeTrial,
                  gstRate: pricing.gstRate,
                  cgst: pricing.cgst,
                  sgst: pricing.sgst,
                  igst: pricing.igst,
                  totalAmount: pricing.totalAmount,
                  customerName: ctx.input.customerName,
                  customerEmail: ctx.input.customerEmail,
                  customerPhone: ctx.input.customerPhone,
                  addressLine: ctx.input.addressLine,
                  city: ctx.input.city,
                  state: ctx.input.state,
                  country: resolvedCountry,
                  isForeign: pricing.isForeign,
                  nationality: resolvedNationality,
                  razorpayFee: pricing.isForeign && !pricing.isFreeTrial ? pricing.razorpayFee : 0,
                  expiresAt,
                },
                tx
              );
            });

            const checkoutBaseUrl = process.env.CHECKOUT_URL || 'http://localhost:3001';
            ctx.orderId = created.id;
            ctx.order = created;
            ctx.pricing = pricing;
            ctx.paymentLink = `${checkoutBaseUrl}/pay/${identifierId}`;
          },
        },
        {
          name: 'broadcast_order_created',
          execute: async (ctx) => {
            if (!ctx.order) return;
            this.broadcaster.broadcast({
              event: 'ORDER_CREATED',
              orderId: ctx.order.id,
              identifierId: ctx.order.identifierId,
              amount: ctx.order.totalAmount,
              customerName: ctx.order.customerName,
              timestamp: new Date().toISOString(),
            });
          },
        },
      ],
      serializePayload: (ctx) => ({
        orderId: ctx.order?.id,
        identifierId: ctx.order?.identifierId,
        totalAmount: ctx.order?.totalAmount,
      }),
    });

    return {
      order: context.order!,
      pricing: context.pricing!,
      paymentLink: context.paymentLink!,
    };
  }

  public async retryOrder(orderId: string, additionalMinutes: number = 1440) {
    const context: RetryOrderContext = { orderId, additionalMinutes };
    const idempotencyKey = `retry:${orderId}:${Date.now()}:${Math.random().toString(36).substring(2, 7)}`;

    await this.orchestrator.run({
      sagaType: 'RETRY_ORDER',
      idempotencyKey,
      context,
      steps: [
        {
          name: 'extend_order_expiry',
          execute: async (ctx) => {
            const retried = await db.transaction(async (tx) => {
              return await this.orders.retryOrder(ctx.orderId, ctx.additionalMinutes, tx);
            });
            if (!retried) {
              throw new SagaDomainError(404, 'Order not found');
            }
            ctx.order = retried;
          },
        },
        {
          name: 'broadcast_order_retried',
          execute: async (ctx) => {
            if (!ctx.order) return;
            this.broadcaster.broadcast({
              event: 'ORDER_RETRIED',
              orderId: ctx.order.id,
              identifierId: ctx.order.identifierId,
              amount: ctx.order.totalAmount,
              timestamp: new Date().toISOString(),
            });
          },
        },
      ],
      serializePayload: (ctx) => ({
        orderId: ctx.orderId,
        expiresAt: ctx.order?.expiresAt?.toISOString() || null,
      }),
    });

    return context.order!;
  }
}

export const orderLifecycleSaga = new OrderLifecycleSaga();
