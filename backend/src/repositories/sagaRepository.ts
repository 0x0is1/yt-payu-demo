import { desc, eq } from 'drizzle-orm';
import { db } from '../db/client';
import { sagaExecutions } from '../db/schema';
import type { DbExecutor, ISagaRepository, SagaExecutionRecord } from '../interfaces/repositories';

export class SagaRepository implements ISagaRepository {
  public async findByIdempotencyKey(key: string, executor?: DbExecutor): Promise<SagaExecutionRecord | undefined> {
    const exec = executor || db;
    const rows = await exec
      .select()
      .from(sagaExecutions)
      .where(eq(sagaExecutions.idempotencyKey, key))
      .limit(1);
    return rows[0];
  }

  public async findByOrderId(orderId: string, executor?: DbExecutor): Promise<SagaExecutionRecord[]> {
    const exec = executor || db;
    return await exec
      .select()
      .from(sagaExecutions)
      .where(eq(sagaExecutions.orderId, orderId))
      .orderBy(desc(sagaExecutions.createdAt));
  }

  public async create(
    data: {
      id: string;
      orderId?: string | null;
      sagaType: string;
      idempotencyKey: string;
      status: string;
      currentStep: string;
      payload?: string | null;
    },
    executor?: DbExecutor
  ): Promise<SagaExecutionRecord> {
    const exec = executor || db;
    const now = new Date();
    const [created] = await exec
      .insert(sagaExecutions)
      .values({
        id: data.id,
        orderId: data.orderId || null,
        sagaType: data.sagaType,
        idempotencyKey: data.idempotencyKey,
        status: data.status,
        currentStep: data.currentStep,
        payload: data.payload || null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return created;
  }

  public async updateStatus(
    id: string,
    patch: {
      orderId?: string | null;
      status: string;
      currentStep: string;
      payload?: string | null;
      errorMessage?: string | null;
      compensatedAt?: Date | null;
    },
    executor?: DbExecutor
  ): Promise<SagaExecutionRecord | undefined> {
    const exec = executor || db;
    const [updated] = await exec
      .update(sagaExecutions)
      .set({
        ...(patch.orderId !== undefined ? { orderId: patch.orderId } : {}),
        status: patch.status,
        currentStep: patch.currentStep,
        ...(patch.payload !== undefined ? { payload: patch.payload } : {}),
        ...(patch.errorMessage !== undefined ? { errorMessage: patch.errorMessage } : {}),
        ...(patch.compensatedAt !== undefined ? { compensatedAt: patch.compensatedAt } : {}),
        updatedAt: new Date(),
      })
      .where(eq(sagaExecutions.id, id))
      .returning();
    return updated;
  }
}

export const sagaRepository = new SagaRepository();
