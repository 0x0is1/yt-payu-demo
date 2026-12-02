import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../db/client';
import { orders, orderSequences } from '../db/schema';
import type {
  DbExecutor,
  IOrderRepository,
  IPaymentAttemptRepository,
  NewOrderRecord,
  OrderRecord,
  OrderWithAttempts,
} from '../interfaces/repositories';
import { paymentAttemptRepository } from './paymentAttemptRepository';

export type { NewOrderRecord };

export class OrderRepository implements IOrderRepository {
  constructor(private readonly attemptRepo: IPaymentAttemptRepository = paymentAttemptRepository) {}

  private async scanMaxOrderSequence(executor: DbExecutor): Promise<number> {
    const allOrders = await executor.select({ id: orders.id }).from(orders);
    let maxSeq = 0;
    for (const o of allOrders) {
      const match = o.id.match(/^ORD-(\d+)$/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxSeq) maxSeq = num;
      }
    }
    return maxSeq;
  }

  public async getNextOrderId(): Promise<string> {
    const maxExisting = await this.scanMaxOrderSequence(db);
    const seqRows = await db.select().from(orderSequences).where(eq(orderSequences.id, 'orders')).limit(1);
    const seqVal = seqRows[0]?.nextSeq ?? 1;
    const nextNum = Math.max(maxExisting + 1, seqVal);
    return `ORD-${String(nextNum).padStart(4, '0')}`;
  }

  public async allocateNextOrderId(executor?: DbExecutor): Promise<string> {
    const run = async (exec: DbExecutor): Promise<string> => {
      const now = new Date();
      const updated = await exec
        .update(orderSequences)
        .set({
          nextSeq: sql`${orderSequences.nextSeq} + 1`,
          updatedAt: now,
        })
        .where(eq(orderSequences.id, 'orders'))
        .returning({ allocatedSeq: sql<number>`${orderSequences.nextSeq} - 1` });

      if (updated[0]) {
        const maxExisting = await this.scanMaxOrderSequence(exec);
        const allocated = Math.max(updated[0].allocatedSeq, maxExisting + 1);
        if (allocated >= updated[0].allocatedSeq + 1) {
          await exec
            .update(orderSequences)
            .set({ nextSeq: allocated + 1, updatedAt: now })
            .where(eq(orderSequences.id, 'orders'));
        }
        return `ORD-${String(allocated).padStart(4, '0')}`;
      }

      const maxExisting = await this.scanMaxOrderSequence(exec);
      const nextNum = maxExisting + 1;
      await exec
        .insert(orderSequences)
        .values({ id: 'orders', nextSeq: nextNum + 1, updatedAt: now })
        .onConflictDoNothing();
      return `ORD-${String(nextNum).padStart(4, '0')}`;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async createOrder(data: NewOrderRecord, executor?: DbExecutor): Promise<OrderRecord> {
    const run = async (exec: DbExecutor): Promise<OrderRecord> => {
      const now = new Date();
      const [newOrder] = await exec
        .insert(orders)
        .values({
          id: data.id,
          identifierId: data.identifierId,
          baseAmount: data.baseAmount,
          programDuration: data.programDuration || '1 Month',
          isFreeTrial: Boolean(data.isFreeTrial),
          gstRate: data.gstRate,
          cgst: data.cgst,
          sgst: data.sgst,
          igst: data.igst,
          totalAmount: data.totalAmount,
          customerName: data.customerName || null,
          customerEmail: data.customerEmail || null,
          customerPhone: data.customerPhone || null,
          addressLine: data.addressLine || null,
          city: data.city || null,
          state: data.state || null,
          country: data.country || 'India',
          isForeign: Boolean(data.isForeign),
          nationality: data.nationality || 'Indian',
          razorpayFee: data.razorpayFee ?? 0,
          latitude: data.latitude || null,
          longitude: data.longitude || null,
          status: 'pending',
          expiresAt: data.expiresAt || null,
          createdAt: now,
          updatedAt: now,
        })
        .returning();
      return newOrder;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async findById(id: string, executor?: DbExecutor): Promise<OrderRecord | undefined> {
    const exec = executor || db;
    const rows = await exec.select().from(orders).where(eq(orders.id, id)).limit(1);
    return rows[0];
  }

  public async findByIdentifier(identifierId: string, executor?: DbExecutor): Promise<OrderRecord | undefined> {
    const exec = executor || db;
    const rows = await exec.select().from(orders).where(eq(orders.identifierId, identifierId)).limit(1);
    return rows[0];
  }

  public async findAll(): Promise<OrderWithAttempts[]> {
    const [allOrders, allAttempts] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      this.attemptRepo.findAll(),
    ]);

    const attemptsByOrderId = new Map<string, typeof allAttempts>();
    for (const attempt of allAttempts) {
      const list = attemptsByOrderId.get(attempt.orderId) || [];
      list.push(attempt);
      attemptsByOrderId.set(attempt.orderId, list);
    }

    return allOrders.map((order) => ({
      ...order,
      attempts: attemptsByOrderId.get(order.id) || [],
    }));
  }

  public async updatePricingAndLocation(
    identifierId: string,
    data: {
      gstRate?: number;
      cgst: number;
      sgst: number;
      igst: number;
      totalAmount: number;
      razorpayFee: number;
      state?: string;
      country?: string;
      isForeign?: boolean;
    },
    executor?: DbExecutor
  ): Promise<OrderRecord | undefined> {
    const run = async (exec: DbExecutor) => {
      const existing = await this.findByIdentifier(identifierId, exec);
      if (!existing) return undefined;

      const [updated] = await exec
        .update(orders)
        .set({
          ...(data.gstRate !== undefined ? { gstRate: data.gstRate } : {}),
          cgst: data.cgst,
          sgst: data.sgst,
          igst: data.igst,
          totalAmount: data.totalAmount,
          razorpayFee: data.razorpayFee,
          ...(data.state !== undefined ? { state: data.state } : {}),
          ...(data.country !== undefined ? { country: data.country } : {}),
          ...(data.isForeign !== undefined ? { isForeign: data.isForeign } : {}),
          updatedAt: new Date(),
        })
        .where(eq(orders.identifierId, identifierId))
        .returning();
      return updated;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async updateCustomerDetails(
    identifierId: string,
    data: {
      customerName: string;
      customerEmail?: string | null;
      customerPhone?: string | null;
      addressLine?: string | null;
      city?: string | null;
      state: string;
      country: string;
      isForeign: boolean;
      nationality?: string;
      latitude?: number | null;
      longitude?: number | null;
      gstRate?: number;
      cgst: number;
      sgst: number;
      igst: number;
      totalAmount: number;
      razorpayFee: number;
    },
    executor?: DbExecutor
  ): Promise<OrderRecord | undefined> {
    const run = async (exec: DbExecutor) => {
      const existing = await this.findByIdentifier(identifierId, exec);
      if (!existing) return undefined;

      const [updated] = await exec
        .update(orders)
        .set({
          customerName: data.customerName,
          customerEmail: data.customerEmail || null,
          customerPhone: data.customerPhone || null,
          addressLine: data.addressLine || null,
          city: data.city || null,
          state: data.state,
          country: data.country,
          isForeign: data.isForeign,
          nationality: data.nationality || 'Indian',
          latitude: data.latitude || null,
          longitude: data.longitude || null,
          ...(data.gstRate !== undefined ? { gstRate: data.gstRate } : {}),
          cgst: data.cgst,
          sgst: data.sgst,
          igst: data.igst,
          totalAmount: data.totalAmount,
          razorpayFee: data.razorpayFee,
          updatedAt: new Date(),
        })
        .where(eq(orders.identifierId, identifierId))
        .returning();
      return updated;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async recordPaymentAttempt(
    orderId: string,
    platform: string,
    status: string,
    referenceData?: string,
    executor?: DbExecutor
  ): Promise<void> {
    const run = async (exec: DbExecutor) => {
      await this.attemptRepo.record(orderId, platform, status, referenceData, exec);
    };
    if (executor) return await run(executor);
    await db.transaction(async (tx) => await run(tx));
  }

  public async setRazorpayLink(
    orderId: string,
    linkId: string,
    linkUrl: string,
    razorpayFee: number,
    razorpayOrderId?: string,
    executor?: DbExecutor
  ): Promise<void> {
    const run = async (exec: DbExecutor) => {
      await exec
        .update(orders)
        .set({
          razorpayPaymentLinkId: linkId,
          razorpayPaymentLinkUrl: linkUrl,
          ...(razorpayOrderId ? { razorpayOrderId } : {}),
          razorpayFee,
          paymentMethod: 'razorpay',
          updatedAt: new Date(),
        })
        .where(eq(orders.id, orderId));
    };

    if (executor) return await run(executor);
    await db.transaction(async (tx) => await run(tx));
  }

  public async markUpiPaid(identifierId: string, executor?: DbExecutor): Promise<OrderRecord | undefined> {
    const run = async (exec: DbExecutor) => {
      const existing = await this.findByIdentifier(identifierId, exec);
      if (!existing) return undefined;

      const now = new Date();
      const [updated] = await exec
        .update(orders)
        .set({
          paymentMethod: 'upi',
          status: 'upi_claimed',
          upiMarkedPaidAt: now,
          updatedAt: now,
        })
        .where(eq(orders.identifierId, identifierId))
        .returning();

      await this.attemptRepo.record(
        existing.id,
        'upi',
        'claimed_by_customer',
        JSON.stringify({ claimedAt: now.toISOString() }),
        exec
      );
      return updated;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async confirmUpiPayment(
    orderId: string,
    upiTransactionId: string,
    executor?: DbExecutor
  ): Promise<OrderRecord | undefined> {
    const run = async (exec: DbExecutor) => {
      const existing = await this.findById(orderId, exec);
      if (!existing) return undefined;

      const now = new Date();
      const [updated] = await exec
        .update(orders)
        .set({
          status: 'paid',
          paymentMethod: 'upi',
          upiTransactionId,
          upiConfirmedAt: now,
          updatedAt: now,
        })
        .where(eq(orders.id, orderId))
        .returning();

      await this.attemptRepo.record(
        orderId,
        'upi',
        'confirmed_by_admin',
        JSON.stringify({ upiTransactionId, confirmedAt: now.toISOString() }),
        exec
      );
      return updated;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async markBankPaid(
    identifierId: string,
    bankReferenceId?: string,
    executor?: DbExecutor
  ): Promise<OrderRecord | undefined> {
    const run = async (exec: DbExecutor) => {
      const existing = await this.findByIdentifier(identifierId, exec);
      if (!existing) return undefined;

      const now = new Date();
      const [updated] = await exec
        .update(orders)
        .set({
          paymentMethod: 'bank_transfer',
          status: 'bank_claimed',
          bankReferenceId: bankReferenceId || null,
          bankMarkedPaidAt: now,
          updatedAt: now,
        })
        .where(eq(orders.identifierId, identifierId))
        .returning();

      await this.attemptRepo.record(
        existing.id,
        'bank_transfer',
        'claimed_by_customer',
        JSON.stringify({ bankReferenceId: bankReferenceId || null, claimedAt: now.toISOString() }),
        exec
      );
      return updated;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async confirmBankPayment(
    orderId: string,
    bankReferenceId: string,
    executor?: DbExecutor
  ): Promise<OrderRecord | undefined> {
    const run = async (exec: DbExecutor) => {
      const existing = await this.findById(orderId, exec);
      if (!existing) return undefined;

      const now = new Date();
      const [updated] = await exec
        .update(orders)
        .set({
          status: 'paid',
          paymentMethod: 'bank_transfer',
          bankReferenceId,
          bankConfirmedAt: now,
          updatedAt: now,
        })
        .where(eq(orders.id, orderId))
        .returning();

      await this.attemptRepo.record(
        orderId,
        'bank_transfer',
        'confirmed_by_admin',
        JSON.stringify({ bankReferenceId, confirmedAt: now.toISOString() }),
        exec
      );
      return updated;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async activateFreeTrial(identifierId: string, executor?: DbExecutor): Promise<OrderRecord | undefined> {
    const run = async (exec: DbExecutor) => {
      const existing = await this.findByIdentifier(identifierId, exec);
      if (!existing) return undefined;
      if (existing.status === 'paid') return existing;

      const now = new Date();
      const [updated] = await exec
        .update(orders)
        .set({
          status: 'paid',
          paymentMethod: 'free_trial',
          updatedAt: now,
        })
        .where(eq(orders.identifierId, identifierId))
        .returning();

      await this.attemptRepo.record(
        existing.id,
        'free_trial',
        'activated',
        JSON.stringify({ activatedAt: now.toISOString() }),
        exec
      );
      return updated;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async fulfillRazorpayCaptured(
    orderId: string,
    paymentId: string,
    razorpayOrderId?: string,
    executor?: DbExecutor
  ): Promise<OrderRecord | undefined> {
    const run = async (exec: DbExecutor) => {
      const existing = await this.findById(orderId, exec);
      if (!existing) return undefined;
      if (existing.status === 'paid') return existing;

      const now = new Date();
      const [updated] = await exec
        .update(orders)
        .set({
          status: 'paid',
          razorpayPaymentId: paymentId,
          paymentMethod: 'razorpay',
          ...(razorpayOrderId ? { razorpayOrderId } : {}),
          updatedAt: now,
        })
        .where(eq(orders.id, orderId))
        .returning();

      await this.attemptRepo.record(
        orderId,
        'razorpay',
        'captured',
        JSON.stringify({ paymentId, razorpayOrderId, capturedAt: now.toISOString() }),
        exec
      );
      return updated;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }

  public async retryOrder(
    orderId: string,
    additionalMinutes: number = 1440,
    executor?: DbExecutor
  ): Promise<OrderRecord | undefined> {
    const run = async (exec: DbExecutor) => {
      const existing = await this.findById(orderId, exec);
      if (!existing) return undefined;

      const now = new Date();
      const newExpiresAt = additionalMinutes > 0 ? new Date(now.getTime() + additionalMinutes * 60 * 1000) : null;

      const [updated] = await exec
        .update(orders)
        .set({
          status: 'pending',
          expiresAt: newExpiresAt,
          updatedAt: now,
        })
        .where(eq(orders.id, orderId))
        .returning();

      await this.attemptRepo.record(
        orderId,
        'admin',
        'link_retried',
        JSON.stringify({ additionalMinutes, expiresAt: newExpiresAt?.toISOString() || null }),
        exec
      );
      return updated;
    };

    if (executor) return await run(executor);
    return await db.transaction(async (tx) => await run(tx));
  }
}

export const orderRepository = new OrderRepository(paymentAttemptRepository);
