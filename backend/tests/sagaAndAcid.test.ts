import { describe, it, expect, beforeAll } from 'bun:test';
import { initializeDatabase } from '../src/db/migrate';
import { orderRepository } from '../src/repositories/orderRepository';
import { sagaRepository } from '../src/repositories/sagaRepository';
import { paymentAttemptRepository } from '../src/repositories/paymentAttemptRepository';
import { SagaOrchestrator } from '../src/sagas/sagaOrchestrator';
import { InitiateRazorpaySaga } from '../src/sagas/initiateRazorpaySaga';
import { FulfillPaymentSaga } from '../src/sagas/fulfillPaymentSaga';
import type { INotificationBroadcaster, IPaymentGateway } from '../src/interfaces/gateways';
import type { IOrderRepository } from '../src/interfaces/repositories';

describe('ACID Sequences & Saga Pattern Orchestration', () => {
  beforeAll(async () => {
    await initializeDatabase();
  });

  it('allocates unique sequential ORD IDs concurrently without collisions', async () => {
    const allocated = await Promise.all([
      orderRepository.allocateNextOrderId(),
      orderRepository.allocateNextOrderId(),
      orderRepository.allocateNextOrderId(),
    ]);

    const unique = new Set(allocated);
    expect(unique.size).toBe(3);
    for (const id of allocated) {
      expect(id).toMatch(/^ORD-\d{4,}$/);
    }
  });

  it('executes reverse-order Saga compensation when a downstream step fails', async () => {
    const orchestrator = new SagaOrchestrator(sagaRepository);
    const idempotencyKey = `test_comp_${Date.now()}`;
    const events: string[] = [];

    let threw = false;
    try {
      await orchestrator.run({
        sagaType: 'TEST_COMPENSATION',
        idempotencyKey,
        context: { orderId: 'ORD-TEST-COMP' },
        steps: [
          {
            name: 'step_1',
            execute: async () => {
              events.push('exec_1');
            },
            compensate: async () => {
              events.push('comp_1');
            },
          },
          {
            name: 'step_2',
            execute: async () => {
              events.push('exec_2');
            },
            compensate: async () => {
              events.push('comp_2');
            },
          },
          {
            name: 'step_3_fails',
            execute: async () => {
              events.push('exec_3_fail');
              throw new Error('Downstream failure');
            },
          },
        ],
      });
    } catch {
      threw = true;
    }

    expect(threw).toBe(true);
    expect(events).toEqual(['exec_1', 'exec_2', 'exec_3_fail', 'comp_2', 'comp_1']);

    const savedSaga = await sagaRepository.findByIdempotencyKey(idempotencyKey);
    expect(savedSaga?.status).toBe('compensated');
    expect(savedSaga?.compensatedAt).toBeDefined();
    expect(savedSaga?.errorMessage).toContain('Downstream failure');
  });

  it('compensates external Razorpay payment link when DB persistence fails', async () => {
    const orderId = `saga_rzp_${Date.now()}`;
    const identifierId = `saga_pay_${Date.now()}`;

    await orderRepository.createOrder({
      id: orderId,
      identifierId,
      baseAmount: 1000,
      gstRate: 18,
      cgst: 90,
      sgst: 90,
      igst: 0,
      totalAmount: 1180,
      expiresAt: new Date(Date.now() + 86400000),
    });

    const cancelledLinks: string[] = [];
    const broadcastedEvents: string[] = [];

    const mockGateway: IPaymentGateway = {
      createPaymentLink: async () => ({
        id: 'plink_comp_test_123',
        short_url: 'https://rzp.io/i/comp123',
        reference_id: 'ref_123',
        status: 'created',
      }),
      createOrder: async () => ({
        id: 'order_comp_test_123',
        amount: 120360,
        currency: 'INR',
        receipt: orderId,
        status: 'created',
      }),
      cancelPaymentLink: async (linkId) => {
        cancelledLinks.push(linkId);
        return true;
      },
      verifyPaymentSignature: () => true,
      verifyWebhookSignature: () => true,
    };

    const failingOrderRepo: IOrderRepository = {
      ...orderRepository,
      findByIdentifier: orderRepository.findByIdentifier.bind(orderRepository),
      setRazorpayLink: async () => {
        throw new Error('Simulated DB write failure');
      },
    };

    const broadcaster: INotificationBroadcaster = {
      broadcast: (payload) => {
        broadcastedEvents.push(payload.event);
      },
    };

    const saga = new InitiateRazorpaySaga(
      failingOrderRepo,
      paymentAttemptRepository,
      mockGateway,
      broadcaster,
      new SagaOrchestrator(sagaRepository)
    );

    let failed = false;
    try {
      await saga.execute(identifierId);
    } catch {
      failed = true;
    }

    expect(failed).toBe(true);
    expect(cancelledLinks).toEqual(['plink_comp_test_123']);
    expect(broadcastedEvents).toContain('SAGA_COMPENSATED');

    const persistedSagas = await sagaRepository.findByOrderId(orderId);
    expect(persistedSagas.some((s) => s.status === 'compensated')).toBe(true);
  });

  it('enforces idempotency across duplicate payment fulfillment calls', async () => {
    const orderId = `saga_idem_${Date.now()}`;
    const identifierId = `saga_pay_idem_${Date.now()}`;
    const paymentId = `pay_idem_${Date.now()}`;

    await orderRepository.createOrder({
      id: orderId,
      identifierId,
      baseAmount: 1500,
      gstRate: 18,
      cgst: 135,
      sgst: 135,
      igst: 0,
      totalAmount: 1770,
      expiresAt: new Date(Date.now() + 86400000),
    });

    const broadcasts: string[] = [];
    const saga = new FulfillPaymentSaga(
      orderRepository,
      {
        createPaymentLink: async () => {
          throw new Error('unused');
        },
        createOrder: async () => {
          throw new Error('unused');
        },
        cancelPaymentLink: async () => true,
        verifyPaymentSignature: () => true,
        verifyWebhookSignature: () => true,
      },
      {
        broadcast: (payload) => broadcasts.push(payload.event),
      },
      new SagaOrchestrator(sagaRepository)
    );

    const first = await saga.execute({
      kind: 'razorpay_webhook',
      orderId,
      paymentId,
    });
    expect(first.idempotentHit).toBe(false);
    expect(first.order.status).toBe('paid');

    const second = await saga.execute({
      kind: 'razorpay_webhook',
      orderId,
      paymentId,
    });
    expect(second.idempotentHit).toBe(true);
    expect(second.order.status).toBe('paid');
    expect(broadcasts.length).toBe(1);

    const attempts = await paymentAttemptRepository.findByOrderId(orderId);
    expect(attempts.length).toBe(1);
  });
});
