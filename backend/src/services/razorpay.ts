import { razorpayGateway } from '../gateways/razorpayGateway';
import type {
  CreatedLinkResult,
  CreatedOrderResult,
  CreateLinkParams,
  CreateOrderParams,
} from '../interfaces/gateways';

export type { CreateLinkParams, CreatedLinkResult, CreateOrderParams, CreatedOrderResult };

export async function createRazorpayPaymentLink(params: CreateLinkParams): Promise<CreatedLinkResult> {
  return await razorpayGateway.createPaymentLink(params);
}

export async function createRazorpayOrder(params: CreateOrderParams): Promise<CreatedOrderResult> {
  return await razorpayGateway.createOrder(params);
}

export function verifyRazorpayPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
  return razorpayGateway.verifyPaymentSignature(orderId, paymentId, signature);
}

export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  return razorpayGateway.verifyWebhookSignature(rawBody, signature);
}
