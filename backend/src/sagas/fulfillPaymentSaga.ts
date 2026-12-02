import { db } from '../db/client';
import { razorpayGateway } from '../gateways/razorpayGateway';
import type { INotificationBroadcaster, IPaymentGateway } from '../interfaces/gateways';
import type { IOrderRepository, OrderRecord } from '../interfaces/repositories';
import { orderRepository } from '../repositories/orderRepository';
import { notificationService } from '../services/notificationService';
import { SagaDomainError, SagaOrchestrator, sagaOrchestrator } from './sagaOrchestrator';

export type FulfillPaymentInput =
  | {
      kind: 'razorpay_verify';
      identifierId: string;
      paymentId?: string;
      razorpayOrderId?: string;
      signature?: string;
    }
  | {
      kind: 'razorpay_webhook';
      orderId: string;
      paymentId: string;
      razorpayOrderId?: string;
      amountPaise?: number;
      method?: string;
    }
  | {
      kind: 'upi_confirm';
      orderId: string;
      upiTransactionId: string;
    }
  | {
      kind: 'bank_confirm';
      orderId: string;
      bankReferenceId: string;
    }
  | {
      kind: 'free_trial';
      identifierId: string;
    };

interface FulfillContext {
  input: FulfillPaymentInput;
  orderId?: string;
  order?: OrderRecord;
  resolvedPaymentId?: string;
  resolvedRzpOrderId?: string;
  alreadyPaid?: boolean;
}

export class FulfillPaymentSaga {
  constructor(
    private readonly orders: IOrderRepository = orderRepository,
    private readonly gateway: IPaymentGateway = razorpayGateway,
    private readonly broadcaster: INotificationBroadcaster = notificationService,
    private readonly orchestrator: SagaOrchestrator = sagaOrchestrator
  ) {}

  private buildIdempotencyKey(input: FulfillPaymentInput): string {
    if (input.kind === 'razorpay_verify') {
      return `fulfill:rzp_verify:${input.identifierId}:${input.paymentId || 'auto'}`;
    }
    if (input.kind === 'razorpay_webhook') {
      return `fulfill:rzp_webhook:${input.orderId}:${input.paymentId}`;
    }
    if (input.kind === 'upi_confirm') {
      return `fulfill:upi:${input.orderId}:${input.upiTransactionId}`;
    }
    if (input.kind === 'bank_confirm') {
      return `fulfill:bank:${input.orderId}:${input.bankReferenceId}`;
    }
    return `fulfill:trial:${input.identifierId}`;
  }

  public async execute(input: FulfillPaymentInput): Promise<{ order: OrderRecord; idempotentHit: boolean }> {
    const context: FulfillContext = {
      input,
      orderId: 'orderId' in input ? input.orderId : undefined,
    };

    const result = await this.orchestrator.run({
      sagaType: `FULFILL_${input.kind.toUpperCase()}`,
      idempotencyKey: this.buildIdempotencyKey(input),
      context,
      steps: [
        {
          name: 'verify_and_fulfill_atomic',
          execute: async (ctx) => {
            const fulfilled = await db.transaction(async (tx) => {
              let existing: OrderRecord | undefined;

              if (ctx.input.kind === 'razorpay_verify' || ctx.input.kind === 'free_trial') {
                existing = await this.orders.findByIdentifier(ctx.input.identifierId, tx);
              } else {
                existing = await this.orders.findById(ctx.input.orderId, tx);
              }

              if (!existing) {
                throw new SagaDomainError(404, 'Order not found');
              }
              ctx.orderId = existing.id;

              if (ctx.input.kind === 'free_trial' && !existing.isFreeTrial && existing.baseAmount > 0) {
                throw new SagaDomainError(400, 'This payment link is not a free trial request');
              }

              if (ctx.input.kind === 'razorpay_verify') {
                const paymentId = ctx.input.paymentId || `pay_${Date.now()}`;
                const rzpOrderId = ctx.input.razorpayOrderId || existing.razorpayOrderId || undefined;
                if (ctx.input.signature && rzpOrderId && paymentId) {
                  const isValid = this.gateway.verifyPaymentSignature(rzpOrderId, paymentId, ctx.input.signature);
                  if (!isValid) {
                    throw new SagaDomainError(400, 'Invalid payment signature');
                  }
                }
                ctx.resolvedPaymentId = paymentId;
                ctx.resolvedRzpOrderId = rzpOrderId;
              }

              if (existing.status === 'paid') {
                ctx.alreadyPaid = true;
                return existing;
              }

              if (ctx.input.kind === 'razorpay_verify') {
                return await this.orders.fulfillRazorpayCaptured(
                  existing.id,
                  ctx.resolvedPaymentId!,
                  ctx.resolvedRzpOrderId,
                  tx
                );
              }
              if (ctx.input.kind === 'razorpay_webhook') {
                return await this.orders.fulfillRazorpayCaptured(
                  existing.id,
                  ctx.input.paymentId,
                  ctx.input.razorpayOrderId,
                  tx
                );
              }
              if (ctx.input.kind === 'upi_confirm') {
                return await this.orders.confirmUpiPayment(existing.id, ctx.input.upiTransactionId, tx);
              }
              if (ctx.input.kind === 'bank_confirm') {
                return await this.orders.confirmBankPayment(existing.id, ctx.input.bankReferenceId, tx);
              }
              return await this.orders.activateFreeTrial(ctx.input.identifierId, tx);
            });

            ctx.order = fulfilled;
          },
        },
        {
          name: 'broadcast_fulfilled',
          execute: async (ctx) => {
            if (!ctx.order || ctx.alreadyPaid) return;

            if (ctx.input.kind === 'upi_confirm') {
              this.broadcaster.broadcast({
                event: 'UPI_CONFIRMED',
                orderId: ctx.order.id,
                identifierId: ctx.order.identifierId,
                amount: ctx.order.totalAmount,
                customerName: ctx.order.customerName,
                platform: 'upi',
                timestamp: new Date().toISOString(),
                data: { upiTransactionId: ctx.input.upiTransactionId },
              });
              return;
            }

            if (ctx.input.kind === 'bank_confirm') {
              this.broadcaster.broadcast({
                event: 'BANK_CONFIRMED',
                orderId: ctx.order.id,
                identifierId: ctx.order.identifierId,
                amount: ctx.order.totalAmount,
                customerName: ctx.order.customerName,
                platform: 'bank_transfer',
                timestamp: new Date().toISOString(),
                data: { bankReferenceId: ctx.input.bankReferenceId },
              });
              return;
            }

            if (ctx.input.kind === 'free_trial') {
              this.broadcaster.broadcast({
                event: 'TRIAL_ACTIVATED',
                orderId: ctx.order.id,
                identifierId: ctx.order.identifierId,
                amount: 0,
                customerName: ctx.order.customerName,
                platform: 'free_trial',
                timestamp: new Date().toISOString(),
              });
              return;
            }

            this.broadcaster.broadcast({
              event: 'PAYMENT_CAPTURED',
              orderId: ctx.order.id,
              identifierId: ctx.order.identifierId,
              amount:
                ctx.input.kind === 'razorpay_webhook' && ctx.input.amountPaise
                  ? ctx.input.amountPaise / 100
                  : ctx.order.totalAmount,
              customerName: ctx.order.customerName,
              platform: 'razorpay',
              timestamp: new Date().toISOString(),
              data:
                ctx.input.kind === 'razorpay_webhook'
                  ? { paymentId: ctx.input.paymentId, method: ctx.input.method }
                  : { paymentId: ctx.resolvedPaymentId, razorpayOrderId: ctx.resolvedRzpOrderId },
            });
          },
        },
      ],
      serializePayload: (ctx) => ({
        orderId: ctx.orderId,
        status: ctx.order?.status,
        paymentMethod: ctx.order?.paymentMethod,
      }),
    });

    if (result.idempotentHit && !context.order) {
      const existing =
        input.kind === 'razorpay_verify' || input.kind === 'free_trial'
          ? await this.orders.findByIdentifier(input.identifierId)
          : await this.orders.findById(input.orderId);
      if (!existing) throw new SagaDomainError(404, 'Order not found');
      return { order: existing, idempotentHit: true };
    }

    return { order: context.order!, idempotentHit: result.idempotentHit };
  }
}

export const fulfillPaymentSaga = new FulfillPaymentSaga();
