import type { ISagaRepository, SagaExecutionRecord } from '../interfaces/repositories';
import { sagaRepository } from '../repositories/sagaRepository';

export class SagaDomainError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
  }
}

export interface SagaStep<TCtx> {
  name: string;
  execute: (ctx: TCtx) => Promise<void>;
  compensate?: (ctx: TCtx) => Promise<void>;
}

export interface RunSagaOptions<TCtx extends { orderId?: string }> {
  sagaType: string;
  idempotencyKey: string;
  context: TCtx;
  steps: SagaStep<TCtx>[];
  serializePayload?: (ctx: TCtx) => Record<string, unknown>;
}

export interface RunSagaResult<TCtx> {
  idempotentHit: boolean;
  sagaRecord: SagaExecutionRecord;
  context: TCtx;
}

export class SagaOrchestrator {
  constructor(private readonly sagaRepo: ISagaRepository = sagaRepository) {}

  public async run<TCtx extends { orderId?: string }>(
    options: RunSagaOptions<TCtx>
  ): Promise<RunSagaResult<TCtx>> {
    const existing = await this.sagaRepo.findByIdempotencyKey(options.idempotencyKey);
    if (existing && existing.status === 'completed') {
      return {
        idempotentHit: true,
        sagaRecord: existing,
        context: options.context,
      };
    }

    const sagaId = `saga_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const firstStep = options.steps[0]?.name || 'init';
    const record = await this.sagaRepo.create({
      id: sagaId,
      orderId: options.context.orderId || null,
      sagaType: options.sagaType,
      idempotencyKey: options.idempotencyKey,
      status: 'running',
      currentStep: firstStep,
      payload: options.serializePayload ? JSON.stringify(options.serializePayload(options.context)) : null,
    });

    const completedSteps: SagaStep<TCtx>[] = [];

    try {
      for (const step of options.steps) {
        await this.sagaRepo.updateStatus(record.id, {
          orderId: options.context.orderId || null,
          status: 'running',
          currentStep: step.name,
        });
        await step.execute(options.context);
        completedSteps.push(step);
      }

      const finalPayload = options.serializePayload
        ? JSON.stringify(options.serializePayload(options.context))
        : null;

      const completed = await this.sagaRepo.updateStatus(record.id, {
        orderId: options.context.orderId || null,
        status: 'completed',
        currentStep: 'completed',
        payload: finalPayload,
      });

      return {
        idempotentHit: false,
        sagaRecord: completed || record,
        context: options.context,
      };
    } catch (err: any) {
      await this.sagaRepo.updateStatus(record.id, {
        orderId: options.context.orderId || null,
        status: 'compensating',
        currentStep: completedSteps[completedSteps.length - 1]?.name || firstStep,
        errorMessage: err?.message || 'Saga execution failed',
      });

      let compensatedAny = false;
      for (let i = completedSteps.length - 1; i >= 0; i--) {
        const step = completedSteps[i];
        if (step.compensate) {
          try {
            await step.compensate(options.context);
            compensatedAny = true;
          } catch {}
        }
      }

      await this.sagaRepo.updateStatus(record.id, {
        orderId: options.context.orderId || null,
        status: compensatedAny ? 'compensated' : 'failed',
        currentStep: 'rolled_back',
        errorMessage: err?.message || 'Saga execution failed',
        compensatedAt: compensatedAny ? new Date() : null,
      });

      throw err;
    }
  }
}

export const sagaOrchestrator = new SagaOrchestrator(sagaRepository);
