import { describe, expect, it } from 'vitest';
import {
  CalculatorError,
  SAMPLE_DEDUCTION_NOTICE,
  calculateTransaction,
} from '@mandimitra/shared';

describe('calculateTransaction (decimal-safe agricultural calculator)', () => {
  it('computes quintal transaction with percentage and flat deductions accurately', () => {
    const result = calculateTransaction({
      confirmed: true,
      crop: 'Paddy',
      quantity: 20,
      quantityUnit: 'quintal',
      offerPrice: 2300,
      priceUnit: 'per_quintal',
      deductions: [
        { label: 'Commission', type: 'percentage', rate: 2 },
        { label: 'Hamali', type: 'flat', rate: 150 },
      ],
    });

    expect(result.totalKg).toBe(2000);
    expect(result.totalQuintals).toBe(20);
    expect(result.totalTonnes).toBe(2);
    expect(result.grossAmount).toBe(46000);
    expect(result.grossAmountFormatted).toBe('46000.00');
    expect(result.totalDeductions).toBe(1070); // 920 + 150
    expect(result.netPayment).toBe(44930);
    expect(result.effectiveNetPricePerQuintal).toBe(2246.5);
  });

  it('converts kg, tonne, bag, and khandi units properly with explicit kgPerLocalUnit', () => {
    const kgResult = calculateTransaction({
      confirmed: true,
      crop: 'Chilli',
      quantity: 250,
      quantityUnit: 'kg',
      offerPrice: 18500,
      priceUnit: 'per_quintal',
    });
    expect(kgResult.totalQuintals).toBe(2.5);
    expect(kgResult.grossAmount).toBe(46250);
    expect(kgResult.effectivePricePerKg).toBe(185);

    const tonneResult = calculateTransaction({
      confirmed: true,
      crop: 'Maize',
      quantity: 3.5,
      quantityUnit: 'tonne',
      offerPrice: 2150,
      priceUnit: 'per_quintal',
    });
    expect(tonneResult.totalKg).toBe(3500);
    expect(tonneResult.totalQuintals).toBe(35);
    expect(tonneResult.grossAmount).toBe(75250);

    const bagResult = calculateTransaction({
      confirmed: true,
      crop: 'Paddy',
      quantity: 40,
      quantityUnit: 'bag',
      kgPerLocalUnit: 50,
      offerPrice: 2300,
      priceUnit: 'per_quintal',
      deductions: [
        { label: 'Bag handling', type: 'per_bag', rate: 10 },
        { label: 'Weighing', type: 'per_quintal', rate: 5 },
        { label: 'Moisture', type: 'per_kg', rate: 0.25 },
      ],
    });
    expect(bagResult.totalKg).toBe(2000);
    expect(bagResult.totalQuintals).toBe(20);
    expect(bagResult.grossAmount).toBe(46000);
    // 40*10=400 + 20*5=100 + 2000*0.25=500 => 1000
    expect(bagResult.totalDeductions).toBe(1000);
    expect(bagResult.netPayment).toBe(45000);

    const khandiResult = calculateTransaction({
      confirmed: true,
      crop: 'Cotton',
      quantity: 2,
      quantityUnit: 'khandi',
      kgPerLocalUnit: 355.6,
      offerPrice: 60000,
      priceUnit: 'per_khandi',
    });
    expect(khandiResult.totalKg).toBe(711.2);
    expect(khandiResult.grossAmount).toBe(120000);
  });

  it('avoids IEEE-754 floating-point money bugs and rounds to paise using ROUND_HALF_UP', () => {
    // 0.1 + 0.2 style float trap: 19.99 * 3 = 59.97 (not 59.970000000000006)
    const r1 = calculateTransaction({
      confirmed: true,
      crop: 'Tomato',
      quantity: 3,
      quantityUnit: 'kg',
      offerPrice: 19.99,
      priceUnit: 'per_kg',
      deductions: [
        { label: 'D1', type: 'flat', rate: 0.1 },
        { label: 'D2', type: 'flat', rate: 0.2 },
      ],
    });
    expect(r1.grossAmount).toBe(59.97);
    expect(r1.totalDeductions).toBe(0.3);
    expect(r1.netPayment).toBe(59.67);
    expect(r1.netPaymentFormatted).toBe('59.67');

    // Half-paise rounding test: 1.005 -> 1.01
    const r2 = calculateTransaction({
      confirmed: true,
      crop: 'Paddy',
      quantity: 1,
      quantityUnit: 'kg',
      offerPrice: 100.5,
      priceUnit: 'per_kg',
      deductions: [{ label: 'Pct', type: 'percentage', rate: 1 }], // 1% of 100.50 = 1.005 -> 1.01
    });
    expect(r2.deductions[0]!.calculatedAmount).toBe(1.01);
    expect(r2.netPayment).toBe(99.49);
    // Exact paise accounting invariant: grossPaise - totalDeductionsPaise === netPaymentPaise
    expect(BigInt(r2.grossPaise) - BigInt(r2.totalDeductionsPaise)).toBe(
      BigInt(r2.netPaymentPaise)
    );
  });

  it('attaches exact sample notice on sample deductions', () => {
    const result = calculateTransaction({
      confirmed: true,
      crop: 'Paddy',
      quantity: 10,
      quantityUnit: 'quintal',
      offerPrice: 2200,
      priceUnit: 'per_quintal',
      deductions: [{ label: 'Commission', type: 'percentage', rate: 2, isSample: true }],
    });

    expect(result.hasSampleDeductions).toBe(true);
    expect(result.deductions[0]!.isSample).toBe(true);
    expect(result.deductions[0]!.sampleNotice).toBe(SAMPLE_DEDUCTION_NOTICE);
  });

  it('rejects unconfirmed transactions (Rule 4: confirm before calculating)', () => {
    expect(() =>
      calculateTransaction({
        confirmed: false as unknown as true,
        crop: 'Paddy',
        quantity: 10,
        quantityUnit: 'quintal',
        offerPrice: 2300,
        priceUnit: 'per_quintal',
      })
    ).toThrow(CalculatorError);
  });

  it('never assumes bag or khandi weight when kgPerLocalUnit is missing', () => {
    expect(() =>
      calculateTransaction({
        confirmed: true,
        crop: 'Paddy',
        quantity: 25,
        quantityUnit: 'bag',
        offerPrice: 2300,
        priceUnit: 'per_quintal',
      })
    ).toThrow(/kgPerLocalUnit/i);
  });

  it('handles zero, negative, non-finite, and huge inputs safely', () => {
    // Zero quantity
    expect(() =>
      calculateTransaction({
        confirmed: true,
        crop: 'Paddy',
        quantity: 0,
        quantityUnit: 'quintal',
        offerPrice: 2300,
        priceUnit: 'per_quintal',
      })
    ).toThrow(/greater than zero/i);

    // Zero price
    expect(() =>
      calculateTransaction({
        confirmed: true,
        crop: 'Paddy',
        quantity: 10,
        quantityUnit: 'quintal',
        offerPrice: 0,
        priceUnit: 'per_quintal',
      })
    ).toThrow(/greater than zero/i);

    // Zero deduction is valid
    const zeroDed = calculateTransaction({
      confirmed: true,
      crop: 'Paddy',
      quantity: 10,
      quantityUnit: 'quintal',
      offerPrice: 2300,
      priceUnit: 'per_quintal',
      deductions: [{ label: 'Commission', type: 'percentage', rate: 0 }],
    });
    expect(zeroDed.totalDeductions).toBe(0);
    expect(zeroDed.netPayment).toBe(23000);

    // Negative quantity
    expect(() =>
      calculateTransaction({
        confirmed: true,
        crop: 'Paddy',
        quantity: -5,
        quantityUnit: 'quintal',
        offerPrice: 2300,
        priceUnit: 'per_quintal',
      })
    ).toThrow(CalculatorError);

    // Negative deduction rate
    expect(() =>
      calculateTransaction({
        confirmed: true,
        crop: 'Paddy',
        quantity: 5,
        quantityUnit: 'quintal',
        offerPrice: 2300,
        priceUnit: 'per_quintal',
        deductions: [{ label: 'Bad', type: 'flat', rate: -10 }],
      })
    ).toThrow(/cannot be negative/i);

    // Percentage > 100
    expect(() =>
      calculateTransaction({
        confirmed: true,
        crop: 'Paddy',
        quantity: 5,
        quantityUnit: 'quintal',
        offerPrice: 2300,
        priceUnit: 'per_quintal',
        deductions: [{ label: 'TooHigh', type: 'percentage', rate: 105 }],
      })
    ).toThrow(/cannot exceed 100%/i);

    // NaN / Infinity
    expect(() =>
      calculateTransaction({
        confirmed: true,
        crop: 'Paddy',
        quantity: Number.NaN,
        quantityUnit: 'quintal',
        offerPrice: 2300,
        priceUnit: 'per_quintal',
      })
    ).toThrow(CalculatorError);

    // Huge valid agricultural lot using exact decimal strings
    const hugeValid = calculateTransaction({
      confirmed: true,
      crop: 'Paddy',
      quantity: '50000.25',
      quantityUnit: 'tonne',
      offerPrice: '23456.78',
      priceUnit: 'per_tonne',
    });
    expect(hugeValid.grossAmountFormatted).toBe('1172844864.20');

    // Overflow / unsafe magnitude rejected cleanly
    expect(() =>
      calculateTransaction({
        confirmed: true,
        crop: 'Paddy',
        quantity: 1e15,
        quantityUnit: 'tonne',
        offerPrice: 2300,
        priceUnit: 'per_tonne',
      })
    ).toThrow(/exceeds/i);
  });
});
