import { getMerchantSettings } from './settingsService';

export interface PricingInput {
  baseAmount: number;
  gstRate?: number;
  isForeign?: boolean | null;
  isFreeTrial?: boolean | null;
}

export interface PricingResult {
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

export function calculatePricing(input: PricingInput): PricingResult {
  const isForeign = Boolean(input.isForeign);
  const isFreeTrial = Boolean(input.isFreeTrial || input.baseAmount === 0);

  const baseAmount = isFreeTrial ? 0 : Math.round(input.baseAmount * 100) / 100;
  const configuredRate = getMerchantSettings().defaultGstRate ?? 5.0;
  const standardGstRate = input.gstRate !== undefined ? input.gstRate : configuredRate;

  if (isFreeTrial) {
    return {
      baseAmount: 0,
      gstRate: 0,
      gstAmount: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalAmount: 0,
      razorpayFee: 0,
      razorpayTotal: 0,
      isForeign,
      isFreeTrial: true,
      taxType: 'free_trial',
      availableMethods: isForeign ? ['razorpay'] : ['upi', 'bank_transfer'],
    };
  }

  if (isForeign) {
    const totalAmount = baseAmount;
    const razorpayFee = Math.round(totalAmount * 0.02 * 100) / 100;
    const razorpayTotal = Math.round((totalAmount + razorpayFee) * 100) / 100;

    return {
      baseAmount,
      gstRate: 0,
      gstAmount: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalAmount,
      razorpayFee,
      razorpayTotal,
      isForeign: true,
      isFreeTrial: false,
      taxType: 'export_zero_gst',
      availableMethods: ['razorpay'],
    };
  }

  const gstAmount = Math.round(((baseAmount * standardGstRate) / 100) * 100) / 100;
  const totalAmount = Math.round((baseAmount + gstAmount) * 100) / 100;
  const razorpayFee = Math.round(totalAmount * 0.02 * 100) / 100;
  const razorpayTotal = Math.round((totalAmount + razorpayFee) * 100) / 100;

  return {
    baseAmount,
    gstRate: standardGstRate,
    gstAmount,
    cgst: 0,
    sgst: 0,
    igst: 0,
    totalAmount,
    razorpayFee,
    razorpayTotal,
    isForeign: false,
    isFreeTrial: false,
    taxType: 'flat_gst',
    availableMethods: ['upi', 'bank_transfer'],
  };
}
