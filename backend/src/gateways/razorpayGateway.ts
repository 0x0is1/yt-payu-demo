import { createHmac } from 'crypto';
import { getMerchantSettings } from '../services/settingsService';
import type {
  CreatedLinkResult,
  CreatedOrderResult,
  CreateLinkParams,
  CreateOrderParams,
  IPaymentGateway,
} from '../interfaces/gateways';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';

export class RazorpayGateway implements IPaymentGateway {
  private getAuthHeader(): string {
    const config = getMerchantSettings();
    const keyId = config.razorpayKeyId || process.env.RAZORPAY_KEY_ID;
    const keySecret = config.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      throw new Error('Razorpay credentials missing');
    }
    return 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  }

  public async createPaymentLink(params: CreateLinkParams): Promise<CreatedLinkResult> {
    const payload: Record<string, any> = {
      amount: Math.round(params.amountRupees * 100),
      currency: 'INR',
      accept_partial: false,
      description: params.description,
      reference_id: params.referenceId,
      customer: {
        name: params.customer.name || 'Customer',
        email: params.customer.email || 'customer@example.com',
        ...(params.customer.contact ? { contact: params.customer.contact } : {}),
      },
      notify: { sms: false, email: false },
      notes: params.notes || {},
    };

    if (params.callbackUrl) {
      payload.callback_url = params.callbackUrl;
      payload.callback_method = 'get';
    }

    if (params.expireBy) {
      payload.expire_by = params.expireBy;
    }

    const res = await fetch(`${RAZORPAY_API_BASE}/payment_links`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: this.getAuthHeader(),
      },
      body: JSON.stringify(payload),
    });

    const data: any = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.description || `Razorpay API error (${res.status})`);
    }

    return {
      id: data.id,
      short_url: data.short_url,
      reference_id: data.reference_id,
      status: data.status,
    };
  }

  public async createOrder(params: CreateOrderParams): Promise<CreatedOrderResult> {
    const payload = {
      amount: Math.round(params.amountRupees * 100),
      currency: 'INR',
      receipt: params.receipt,
      notes: params.notes || {},
    };

    const res = await fetch(`${RAZORPAY_API_BASE}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: this.getAuthHeader(),
      },
      body: JSON.stringify(payload),
    });

    const data: any = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.description || `Razorpay API error (${res.status})`);
    }

    return {
      id: data.id,
      amount: data.amount,
      currency: data.currency,
      receipt: data.receipt,
      status: data.status,
    };
  }

  public async cancelPaymentLink(linkId: string): Promise<boolean> {
    if (!linkId) return false;
    try {
      const res = await fetch(`${RAZORPAY_API_BASE}/payment_links/${linkId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.getAuthHeader(),
        },
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  public verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
    const config = getMerchantSettings();
    const secret = config.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return false;
    }
    const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    return expected === signature;
  }

  public verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const config = getMerchantSettings();
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || config.razorpayWebhookSecret;
    if (!secret) {
      throw new Error('RAZORPAY_WEBHOOK_SECRET missing');
    }
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    return expected === signature;
  }
}

export const razorpayGateway = new RazorpayGateway();
