import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { paymentAttempts } from '../db/schema';
import type { DbExecutor, IPaymentAttemptRepository, PaymentAttemptRecord } from '../interfaces/repositories';

export class PaymentAttemptRepository implements IPaymentAttemptRepository {
  public async record(
    orderId: string,
    platform: string,
    status: string,
    referenceData?: string,
    executor?: DbExecutor
  ): Promise<PaymentAttemptRecord> {
    const exec = executor || db;
    const attemptId = `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const [created] = await exec
      .insert(paymentAttempts)
      .values({
        id: attemptId,
        orderId,
        platform,
        status,
        referenceData: referenceData || null,
        createdAt: new Date(),
      })
      .returning();
    return created;
  }

  public async findByOrderId(orderId: string, executor?: DbExecutor): Promise<PaymentAttemptRecord[]> {
    const exec = executor || db;
    return await exec
      .select()
      .from(paymentAttempts)
      .where(eq(paymentAttempts.orderId, orderId))
      .orderBy(desc(paymentAttempts.createdAt));
  }

  public async findAll(executor?: DbExecutor): Promise<PaymentAttemptRecord[]> {
    const exec = executor || db;
    return await exec.select().from(paymentAttempts).orderBy(desc(paymentAttempts.createdAt));
  }
}

export const paymentAttemptRepository = new PaymentAttemptRepository();
