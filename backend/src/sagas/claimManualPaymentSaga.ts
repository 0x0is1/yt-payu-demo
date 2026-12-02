import { db } from '../db/client';
import type { INotificationBroadcaster } from '../interfaces/gateways';
import type { IOrderRepository, OrderRecord } from '../interfaces/repositories';
import { orderRepository } from '../repositories/orderRepository';
import { notificationService } from '../services/notificationService';
import { SagaDomainError, SagaOrchestrator, sagaOrchestrator } from './sagaOrchestrator';

interface ClaimManualContext {
  identifierId: string;
  method: 'upi' | 'bank_transfer';
  bankReferenceId?: string;
  orderId?: string;
  order?: OrderRecord;
}

export class ClaimManualPaymentSaga {
  constructor(
    private readonly orders: IOrderRepository = orderRepository,
    private readonly broadcaster: INotificationBroadcaster = notificationService,
    private readonly orchestrator: SagaOrchestrator = sagaOrchestrator
  ) {}

  public async execute(input: { identifierId: string; method: 'upi' | 'bank_transfer'; bankReferenceId?: string }) {
    const context: ClaimManualContext = {
      identifierId: input.identifierId,
      method: input.method,
      bankReferenceId: input.bankReferenceId,
    };
    const idempotencyKey = `claim:${input.method}:${input.identifierId}:${Date.now()}:${Math.random().toString(36).substring(2, 7)}`;

    await this.orchestrator.run({
      sagaType: input.method === 'upi' ? 'CLAIM_UPI_PAYMENT' : 'CLAIM_BANK_PAYMENT',
      idempotencyKey,
      context,
      steps: [
        {
          name: 'validate_and_claim',
          execute: async (ctx) => {
            const updated = await db.transaction(async (tx) => {
              const order = await this.orders.findByIdentifier(ctx.identifierId, tx);
              if (!order) throw new SagaDomainError(404, 'Order not found');
              ctx.orderId = order.id;

              if (order.isForeign) {
                const label = ctx.method === 'upi' ? 'Manual UPI' : 'Direct bank transfer';
                throw new SagaDomainError(400, `${label} is not available for international customers. Please use Razorpay.`);
              }
              if (order.status === 'paid') {
                throw new SagaDomainError(400, 'Order is already paid');
              }
              const isExpired = order.expiresAt ? new Date(order.expiresAt).getTime() < Date.now() : false;
              if (isExpired) {
                throw new SagaDomainError(400, 'Order has expired');
              }

              return ctx.method === 'upi'
                ? await this.orders.markUpiPaid(ctx.identifierId, tx)
                : await this.orders.markBankPaid(ctx.identifierId, ctx.bankReferenceId, tx);
            });

            ctx.order = updated;
          },
        },
        {
          name: 'broadcast_claim',
          execute: async (ctx) => {
            if (!ctx.order) return;
            this.broadcaster.broadcast({
              event: ctx.method === 'upi' ? 'UPI_PAID_CLAIMED' : 'BANK_PAID_CLAIMED',
              orderId: ctx.order.id,
              identifierId: ctx.order.identifierId,
              amount: ctx.order.totalAmount,
              customerName: ctx.order.customerName,
              platform: ctx.method,
              timestamp: new Date().toISOString(),
              ...(ctx.bankReferenceId ? { data: { bankReferenceId: ctx.bankReferenceId } } : {}),
            });
          },
        },
      ],
      serializePayload: (ctx) => ({
        orderId: ctx.orderId,
        method: ctx.method,
        status: ctx.order?.status,
      }),
    });

    return context.order!;
  }
}

export const claimManualPaymentSaga = new ClaimManualPaymentSaga();
