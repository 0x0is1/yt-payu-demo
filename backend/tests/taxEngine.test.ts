import { describe, it, expect } from 'bun:test';
import { calculatePricing } from '../src/services/taxEngine';

describe('Tax Engine & Pricing', () => {
  it('calculates default flat 5% GST for domestic customers without state splits', () => {
    const result = calculatePricing({
      baseAmount: 1000,
      isForeign: false,
    });

    expect(result.taxType).toBe('flat_gst');
    expect(result.gstRate).toBe(5);
    expect(result.gstAmount).toBe(50);
    expect(result.cgst).toBe(0);
    expect(result.sgst).toBe(0);
    expect(result.igst).toBe(0);
    expect(result.totalAmount).toBe(1050);
    expect(result.razorpayFee).toBe(21);
    expect(result.razorpayTotal).toBe(1071);
    expect(result.availableMethods).toEqual(['upi', 'bank_transfer']);
  });

  it('calculates flat 18% GST when configured', () => {
    const result = calculatePricing({
      baseAmount: 2000,
      gstRate: 18,
      isForeign: false,
    });

    expect(result.taxType).toBe('flat_gst');
    expect(result.gstRate).toBe(18);
    expect(result.gstAmount).toBe(360);
    expect(result.totalAmount).toBe(2360);
    expect(result.razorpayFee).toBe(47.2);
    expect(result.razorpayTotal).toBe(2407.2);
    expect(result.availableMethods).toEqual(['upi', 'bank_transfer']);
  });

  it('calculates 0% extra GST and fixed 2% Razorpay cut for foreign customers', () => {
    const result = calculatePricing({
      baseAmount: 1500,
      gstRate: 18,
      isForeign: true,
    });

    expect(result.isForeign).toBe(true);
    expect(result.taxType).toBe('export_zero_gst');
    expect(result.gstRate).toBe(0);
    expect(result.gstAmount).toBe(0);
    expect(result.cgst).toBe(0);
    expect(result.sgst).toBe(0);
    expect(result.igst).toBe(0);
    expect(result.totalAmount).toBe(1500);
    expect(result.razorpayFee).toBe(30);
    expect(result.razorpayTotal).toBe(1530);
    expect(result.availableMethods).toEqual(['razorpay']);
  });

  it('calculates free trial pricing with zero amounts', () => {
    const result = calculatePricing({
      baseAmount: 0,
      isFreeTrial: true,
    });

    expect(result.isFreeTrial).toBe(true);
    expect(result.taxType).toBe('free_trial');
    expect(result.totalAmount).toBe(0);
    expect(result.availableMethods).toEqual(['upi', 'bank_transfer']);
  });
});
