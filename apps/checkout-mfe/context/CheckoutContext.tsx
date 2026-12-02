'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface OrderData {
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
  razorpayFee?: number | null;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  addressLine: string | null;
  city: string | null;
  country: string | null;
  isForeign: boolean | null;
  nationality: string | null;
  status: string;
  paymentMethod: string | null;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  upiTransactionId: string | null;
  bankReferenceId: string | null;
  expiresAt: string | null;
}

export interface PricingData {
  baseAmount: number;
  gstRate: number;
  gstAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  razorpayFee: number;
  razorpayTotal: number;
  isForeign: boolean;
  isFreeTrial: boolean;
  taxType: 'free_trial' | 'flat_gst' | 'export_zero_gst';
  availableMethods: ('razorpay' | 'upi' | 'bank_transfer')[];
}

export type CheckoutStep =
  | 'loading'
  | 'expired'
  | 'customer_details'
  | 'payment_selection'
  | 'verifying_payment'
  | 'success';

interface CheckoutContextType {
  order: OrderData | null;
  pricing: PricingData | null;
  step: CheckoutStep;
  merchantUpiId: string;
  merchantName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankAccountName: string;
  bankName: string;
  loading: boolean;
  error: string | null;
  verificationError: string | null;
  setStep: (step: CheckoutStep) => void;
  updatePricing: (isForeign: boolean) => Promise<void>;
  submitCustomer: (payload: {
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    isForeign: boolean;
  }) => Promise<boolean>;
  initiateRazorpayPayment: () => Promise<{
    paymentLinkUrl?: string;
    orderId?: string;
    keyId?: string;
    amount?: number;
  }>;
  verifyRazorpayPayment: (
    paymentId?: string,
    razorpayOrderId?: string,
    signature?: string
  ) => Promise<boolean>;
  submitUpiPaid: () => Promise<boolean>;
  submitBankPaid: (bankReferenceId?: string) => Promise<boolean>;
  activateTrial: () => Promise<boolean>;
  refreshOrder: () => Promise<void>;
}

const CheckoutContext = createContext<CheckoutContextType | undefined>(undefined);

export function CheckoutProvider({
  identifierId,
  children,
}: {
  identifierId: string;
  children: React.ReactNode;
}) {
  const [order, setOrder] = useState<OrderData | null>(null);
  const [pricing, setPricing] = useState<PricingData | null>(null);
  const [step, setStep] = useState<CheckoutStep>('loading');
  const [merchantUpiId, setMerchantUpiId] = useState('payu-demo@okhdfcbank');
  const [merchantName, setMerchantName] = useState('PayLink Merchant');
  const [bankAccountNumber, setBankAccountNumber] = useState('919876543210');
  const [bankIfsc, setBankIfsc] = useState('HDFC0001234');
  const [bankAccountName, setBankAccountName] = useState('PayLink Merchant');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

  const updatePricing = useCallback(
    async (isForeignVal: boolean) => {
      try {
        const res = await fetch(`${backendUrl}/api/orders/${identifierId}/calculate-pricing`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            country: isForeignVal ? 'International' : 'India',
            isForeign: isForeignVal,
          }),
        });
        const data = await res.json();
        if (data.success && data.pricing) {
          setPricing(data.pricing);
        }
      } catch {}
    },
    [backendUrl, identifierId]
  );

  const verifyRazorpayPayment = useCallback(
    async (paymentId?: string, razorpayOrderId?: string, signature?: string): Promise<boolean> => {
      setStep('verifying_payment');
      setVerificationError(null);
      try {
        const res = await fetch(`${backendUrl}/api/orders/${identifierId}/verify-razorpay`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpay_payment_id: paymentId,
            razorpay_order_id: razorpayOrderId,
            razorpay_signature: signature,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success && data.order) {
          setOrder(data.order);
          setStep('success');
          return true;
        }
        setVerificationError(data.error || 'Payment verification pending or failed. Please try again.');
        return false;
      } catch (err: any) {
        setVerificationError(err.message || 'Network error while verifying payment.');
        return false;
      }
    },
    [backendUrl, identifierId]
  );

  const refreshOrder = useCallback(async () => {
    try {
      setLoading(true);
      const [configRes, orderRes] = await Promise.all([
        fetch(`${backendUrl}/api/config`),
        fetch(`${backendUrl}/api/orders/${identifierId}`),
      ]);

      if (configRes.ok) {
        const cfg = await configRes.json();
        if (cfg.merchantUpiId) setMerchantUpiId(cfg.merchantUpiId);
        if (cfg.merchantName) setMerchantName(cfg.merchantName);
        if (cfg.bankAccountNumber) setBankAccountNumber(cfg.bankAccountNumber);
        if (cfg.bankIfsc) setBankIfsc(cfg.bankIfsc);
        if (cfg.bankAccountName) setBankAccountName(cfg.bankAccountName);
        if (cfg.bankName) setBankName(cfg.bankName);
      }

      const data = await orderRes.json();
      if (!orderRes.ok || !data.success) {
        setError(data.error || 'Payment link not found or invalid');
        setLoading(false);
        return;
      }

      const fetchedOrder: OrderData = data.order;
      setOrder(fetchedOrder);

      await updatePricing(Boolean(fetchedOrder.isForeign));

      const params =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const returnStatus = params?.get('status');
      const rzpPaymentId = params?.get('razorpay_payment_id') || undefined;
      const rzpOrderId = params?.get('razorpay_order_id') || undefined;
      const rzpSignature = params?.get('razorpay_signature') || undefined;
      const isAlreadySettled =
        fetchedOrder.status === 'paid' ||
        fetchedOrder.status === 'trial_active' ||
        fetchedOrder.status === 'upi_marked_paid' ||
        fetchedOrder.status === 'upi_claimed' ||
        fetchedOrder.status === 'bank_marked_paid' ||
        fetchedOrder.status === 'bank_claimed';

      if (isAlreadySettled) {
        setStep('success');
      } else if (returnStatus === 'success' || rzpPaymentId) {
        await verifyRazorpayPayment(rzpPaymentId, rzpOrderId, rzpSignature);
      } else if (data.isExpired || fetchedOrder.status === 'expired') {
        setStep('expired');
      } else {
        setStep('customer_details');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load payment link');
    } finally {
      setLoading(false);
    }
  }, [backendUrl, identifierId, updatePricing, verifyRazorpayPayment]);

  useEffect(() => {
    refreshOrder();
  }, [refreshOrder]);

  const submitCustomer = async (payload: {
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    isForeign: boolean;
  }): Promise<boolean> => {
    try {
      const res = await fetch(`${backendUrl}/api/orders/${identifierId}/customer-details`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: payload.customerName,
          customerEmail: payload.customerEmail || undefined,
          customerPhone: payload.customerPhone || undefined,
          country: payload.isForeign ? 'International' : 'India',
          isForeign: payload.isForeign,
          nationality: payload.isForeign ? 'Foreign' : 'Indian',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOrder(data.order);
        if (data.pricing) {
          setPricing(data.pricing);
        }
        setStep('payment_selection');
        return true;
      }
      setError(data.error || 'Failed to save customer details');
      return false;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  };

  const initiateRazorpayPayment = async (): Promise<{
    paymentLinkUrl?: string;
    orderId?: string;
    keyId?: string;
    amount?: number;
  }> => {
    const res = await fetch(`${backendUrl}/api/orders/${identifierId}/razorpay-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to create Razorpay checkout session');
    }
    return {
      paymentLinkUrl: data.paymentLinkUrl,
      orderId: data.orderId,
      keyId: data.keyId,
      amount: data.amount,
    };
  };

  const submitUpiPaid = async (): Promise<boolean> => {
    try {
      const res = await fetch(`${backendUrl}/api/orders/${identifierId}/mark-upi-paid`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOrder(data.order);
        setStep('success');
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const submitBankPaid = async (bankReferenceId?: string): Promise<boolean> => {
    try {
      const res = await fetch(`${backendUrl}/api/orders/${identifierId}/mark-bank-paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bankReferenceId: bankReferenceId || undefined }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOrder(data.order);
        setStep('success');
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const activateTrial = async (): Promise<boolean> => {
    try {
      const res = await fetch(`${backendUrl}/api/orders/${identifierId}/activate-trial`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOrder(data.order);
        setStep('success');
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return (
    <CheckoutContext.Provider
      value={{
        order,
        pricing,
        step,
        merchantUpiId,
        merchantName,
        bankAccountNumber,
        bankIfsc,
        bankAccountName,
        bankName,
        loading,
        error,
        verificationError,
        setStep,
        updatePricing,
        submitCustomer,
        initiateRazorpayPayment,
        verifyRazorpayPayment,
        submitUpiPaid,
        submitBankPaid,
        activateTrial,
        refreshOrder,
      }}
    >
      {children}
    </CheckoutContext.Provider>
  );
}

export function useCheckoutSession() {
  const ctx = useContext(CheckoutContext);
  if (!ctx) throw new Error('useCheckoutSession must be used inside CheckoutProvider');
  return ctx;
}
