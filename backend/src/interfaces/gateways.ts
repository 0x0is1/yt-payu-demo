import type { NotificationPayload } from '../services/notificationService';

export interface CreateLinkParams {
  amountRupees: number;
  description: string;
  referenceId: string;
  callbackUrl?: string;
  customer: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  expireBy?: number;
}

export interface CreatedLinkResult {
  id: string;
  short_url: string;
  reference_id: string;
  status: string;
}

export interface CreateOrderParams {
  amountRupees: number;
  receipt: string;
  notes?: Record<string, string>;
}

export interface CreatedOrderResult {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface IPaymentGateway {
  createPaymentLink(params: CreateLinkParams): Promise<CreatedLinkResult>;
  createOrder(params: CreateOrderParams): Promise<CreatedOrderResult>;
  cancelPaymentLink(linkId: string): Promise<boolean>;
  verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean;
  verifyWebhookSignature(rawBody: string, signature: string): boolean;
}

export interface INotificationBroadcaster {
  broadcast(payload: NotificationPayload): void;
}
