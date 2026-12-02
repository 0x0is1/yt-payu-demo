import { db } from '../db/client';
import { orders, paymentAttempts, sagaExecutions } from '../db/schema';

export type OrderRecord = typeof orders.$inferSelect;
export type PaymentAttemptRecord = typeof paymentAttempts.$inferSelect;
export type SagaExecutionRecord = typeof sagaExecutions.$inferSelect;
export type OrderWithAttempts = OrderRecord & { attempts: PaymentAttemptRecord[] };
export type DbExecutor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export interface NewOrderRecord {
  id: string;
  identifierId: string;
  baseAmount: number;
  programDuration?: string;
  isFreeTrial?: boolean;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  isForeign?: boolean | null;
  nationality?: string | null;
  razorpayFee?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  expiresAt?: Date | null;
}

export interface IOrderRepository {
  allocateNextOrderId(executor?: DbExecutor): Promise<string>;
  getNextOrderId(): Promise<string>;
  createOrder(data: NewOrderRecord, executor?: DbExecutor): Promise<OrderRecord>;
  findById(id: string, executor?: DbExecutor): Promise<OrderRecord | undefined>;
  findByIdentifier(identifierId: string, executor?: DbExecutor): Promise<OrderRecord | undefined>;
  findAll(): Promise<OrderWithAttempts[]>;
  updatePricingAndLocation(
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
  ): Promise<OrderRecord | undefined>;
  updateCustomerDetails(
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
  ): Promise<OrderRecord | undefined>;
  setRazorpayLink(
    orderId: string,
    linkId: string,
    linkUrl: string,
    razorpayFee: number,
    razorpayOrderId?: string,
    executor?: DbExecutor
  ): Promise<void>;
  markUpiPaid(identifierId: string, executor?: DbExecutor): Promise<OrderRecord | undefined>;
  confirmUpiPayment(orderId: string, upiTransactionId: string, executor?: DbExecutor): Promise<OrderRecord | undefined>;
  markBankPaid(identifierId: string, bankReferenceId?: string, executor?: DbExecutor): Promise<OrderRecord | undefined>;
  confirmBankPayment(orderId: string, bankReferenceId: string, executor?: DbExecutor): Promise<OrderRecord | undefined>;
  activateFreeTrial(identifierId: string, executor?: DbExecutor): Promise<OrderRecord | undefined>;
  fulfillRazorpayCaptured(
    orderId: string,
    paymentId: string,
    razorpayOrderId?: string,
    executor?: DbExecutor
  ): Promise<OrderRecord | undefined>;
  retryOrder(orderId: string, additionalMinutes?: number, executor?: DbExecutor): Promise<OrderRecord | undefined>;
}

export interface IPaymentAttemptRepository {
  record(
    orderId: string,
    platform: string,
    status: string,
    referenceData?: string,
    executor?: DbExecutor
  ): Promise<PaymentAttemptRecord>;
  findByOrderId(orderId: string, executor?: DbExecutor): Promise<PaymentAttemptRecord[]>;
  findAll(executor?: DbExecutor): Promise<PaymentAttemptRecord[]>;
}

export interface ISagaRepository {
  findByIdempotencyKey(key: string, executor?: DbExecutor): Promise<SagaExecutionRecord | undefined>;
  findByOrderId(orderId: string, executor?: DbExecutor): Promise<SagaExecutionRecord[]>;
  create(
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
  ): Promise<SagaExecutionRecord>;
  updateStatus(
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
  ): Promise<SagaExecutionRecord | undefined>;
}
