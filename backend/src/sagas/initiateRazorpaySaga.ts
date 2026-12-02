import { db } from '../db/client';
import { razorpayGateway } from '../gateways/razorpayGateway';
import type { CreatedLinkResult, CreatedOrderResult, INotificationBroadcaster, IPaymentGateway } from '../interfaces/gateways';
import type { IOrderRepository, IPaymentAttemptRepository, OrderRecord } from '../interfaces/repositories';
import { orderRepository } from '../repositories/orderRepository';
import { paymentAttemptRepository } from '../repositories/paymentAttemptRepository';
import { notificationService } from '../services/notificationService';
import { getMerchantSettings } from '../services/settingsService';
import { calculatePricing, type PricingResult } from '../services/taxEngine';
import { SagaDomainError, SagaOrchestrator, sagaOrchestrator } from './sagaOrchestrator';

interface InitiateRazorpayContext {
  identifierId: string;
  orderId?: string;
  order?: OrderRecord;
  pricing?: PricingResult;
  keyId?: string;
  link?: CreatedLinkResult;
  rzpOrder?: CreatedOrderResult;
  reusedExisting?: boolean;
}

export class InitiateRazorpaySaga {
  constructor(
    private readonly orders: IOrderRepository = orderRepository,
    private readonly attempts: IPaymentAttemptRepository = paymentAttemptRepository,
    private readonly gateway: IPaymentGateway = razorpayGateway,
    private readonly broadcaster: INotificationBroadcaster = notificationService,
    private readonly orchestrator: SagaOrchestrator = sagaOrchestrator
  ) {}

  public async execute(identifierId: string) {
    const context: InitiateRazorpayContext = { identifierId };
    const idempotencyKey = `init_rzp:${identifierId}:${Date.now()}:${Math.random().toString(36).substring(2, 7)}`;

    await this.orchestrator.run({
      sagaType: 'INITIATE_RAZORPAY',
      idempotencyKey,
      context,
      steps: [
        {
          name: 'validate_eligibility',
          execute: async (ctx) => {
            const order = await this.orders.findByIdentifier(ctx.identifierId);
            if (!order) throw new SagaDomainError(404, 'Order not found');
            if (order.status === 'paid') throw new SagaDomainError(400, 'Order is already paid');

            const isExpired = order.expiresAt ? new Date(order.expiresAt).getTime() < Date.now() : false;
            if (isExpired) throw new SagaDomainError(400, 'Order has expired');

            const pricing = calculatePricing({
              baseAmount: order.baseAmount,
              gstRate: order.gstRate,
              isFreeTrial: order.isFreeTrial,
              isForeign: order.isForeign,
            });

            const settings = getMerchantSettings();
            ctx.orderId = order.id;
            ctx.order = order;
            ctx.pricing = pricing;
            ctx.keyId = settings.razorpayKeyId || process.env.RAZORPAY_KEY_ID || 'rzp_test_2xGYyaqTbp0HNw';

            if (order.razorpayOrderId && order.razorpayPaymentLinkUrl) {
              ctx.reusedExisting = true;
            }
          },
        },
        {
          name: 'create_gateway_session',
          execute: async (ctx) => {
            if (ctx.reusedExisting || !ctx.order || !ctx.pricing) return;

            const checkoutBaseUrl = process.env.CHECKOUT_URL || 'http://localhost:3001';
            const callbackUrl = `${checkoutBaseUrl}/pay/${ctx.order.identifierId}?status=success`;

            const [link, rzpOrder] = await Promise.all([
              this.gateway.createPaymentLink({
                amountRupees: ctx.pricing.razorpayTotal,
                description: `Payment for Order ${ctx.order.id} - ${ctx.order.programDuration}`,
                referenceId: `${ctx.order.id}_${Date.now()}`,
                callbackUrl,
                customer: {
                  name: ctx.order.customerName || 'Customer',
                  email: ctx.order.customerEmail || undefined,
                  contact: ctx.order.customerPhone || undefined,
                },
                notes: {
                  orderId: ctx.order.id,
                  identifierId: ctx.order.identifierId,
                },
              }),
              this.gateway.createOrder({
                amountRupees: ctx.pricing.razorpayTotal,
                receipt: ctx.order.id,
                notes: {
                  orderId: ctx.order.id,
                  identifierId: ctx.order.identifierId,
                },
              }),
            ]);

            ctx.link = link;
            ctx.rzpOrder = rzpOrder;
          },
          compensate: async (ctx) => {
            if (ctx.link?.id) {
              await this.gateway.cancelPaymentLink(ctx.link.id);
            }
            if (ctx.orderId) {
              this.broadcaster.broadcast({
                event: 'SAGA_COMPENSATED',
                orderId: ctx.orderId,
                identifierId: ctx.identifierId,
                amount: ctx.pricing?.razorpayTotal || 0,
                platform: 'razorpay',
                timestamp: new Date().toISOString(),
                data: { cancelledLinkId: ctx.link?.id },
              });
            }
          },
        },
        {
          name: 'persist_gateway_link',
          execute: async (ctx) => {
            if (ctx.reusedExisting || !ctx.order || !ctx.pricing || !ctx.link || !ctx.rzpOrder) return;

            await db.transaction(async (tx) => {
              await this.orders.setRazorpayLink(
                ctx.order!.id,
                ctx.link!.id,
                ctx.link!.short_url,
                ctx.pricing!.razorpayFee,
                ctx.rzpOrder!.id,
                tx
              );
              await this.attempts.record(
                ctx.order!.id,
                'razorpay',
                'link_generated',
                JSON.stringify({
                  orderId: ctx.rzpOrder!.id,
                  linkId: ctx.link!.id,
                  linkUrl: ctx.link!.short_url,
                  amount: ctx.pricing!.razorpayTotal,
                }),
                tx
              );
            });

            this.broadcaster.broadcast({
              event: 'RAZORPAY_LINK_CREATED',
              orderId: ctx.order.id,
              identifierId: ctx.order.identifierId,
              amount: ctx.pricing.razorpayTotal,
              customerName: ctx.order.customerName,
              platform: 'razorpay',
              timestamp: new Date().toISOString(),
              data: { razorpayOrderId: ctx.rzpOrder.id },
            });
          },
        },
      ],
      serializePayload: (ctx) => ({
        orderId: ctx.orderId,
        razorpayOrderId: ctx.rzpOrder?.id || ctx.order?.razorpayOrderId,
        paymentLinkUrl: ctx.link?.short_url || ctx.order?.razorpayPaymentLinkUrl,
      }),
    });

    return {
      keyId: context.keyId!,
      orderId: context.reusedExisting ? context.order!.razorpayOrderId! : context.rzpOrder!.id,
      amount: context.pricing!.razorpayTotal,
      paymentLinkUrl: context.reusedExisting ? context.order!.razorpayPaymentLinkUrl! : context.link!.short_url,
      totalWithFee: context.pricing!.razorpayTotal,
      razorpayFee: context.pricing!.razorpayFee,
    };
  }
}

export const initiateRazorpaySaga = new InitiateRazorpaySaga();
