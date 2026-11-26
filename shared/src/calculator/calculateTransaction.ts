import { Decimal as DecimalClass } from 'decimal.js';
import {
  CalculateTransactionInput,
  CalculateTransactionInputSchema,
  CalculateTransactionOutput,
  CalculateTransactionOutputSchema,
  PriceUnit,
  QuantityUnit,
} from '../schemas/tools.js';

const Decimal = DecimalClass.clone({
  precision: 34,
  rounding: DecimalClass.ROUND_HALF_UP,
});

type DecimalInstance = InstanceType<typeof Decimal>;

const MAX_INPUT_MAGNITUDE = new Decimal('1e12');
const MAX_GROSS_INR = new Decimal('9e13'); // Keeps paise within Number.MAX_SAFE_INTEGER (9.007e15)

export const SAMPLE_DEDUCTION_NOTICE = 'Sample – edit to match your trader';

export class CalculatorError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'CalculatorError';
    this.code = code;
  }
}

function toSafeDecimal(value: number | string, fieldName: string): DecimalInstance {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new CalculatorError('INVALID_NUMBER', `${fieldName} must be a finite number`);
  }
  let d: DecimalInstance;
  try {
    d = new Decimal(value);
  } catch {
    throw new CalculatorError('INVALID_NUMBER', `${fieldName} is not a valid decimal number`);
  }
  if (!d.isFinite()) {
    throw new CalculatorError('INVALID_NUMBER', `${fieldName} must be finite`);
  }
  if (d.abs().gt(MAX_INPUT_MAGNITUDE)) {
    throw new CalculatorError(
      'VALUE_EXCEEDS_LIMIT',
      `${fieldName} exceeds maximum supported magnitude (${MAX_INPUT_MAGNITUDE.toString()})`
    );
  }
  return d;
}

function getKgFactor(unit: QuantityUnit, kgPerLocalUnit: DecimalInstance | null): DecimalInstance {
  switch (unit) {
    case 'kg':
      return new Decimal(1);
    case 'quintal':
      return new Decimal(100);
    case 'tonne':
      return new Decimal(1000);
    case 'bag':
    case 'khandi':
      if (!kgPerLocalUnit) {
        throw new CalculatorError(
          'MISSING_LOCAL_UNIT_WEIGHT',
          `kgPerLocalUnit is required for unit "${unit}"`
        );
      }
      return kgPerLocalUnit;
  }
}

function priceUnitToQuantityUnit(priceUnit: PriceUnit): QuantityUnit {
  switch (priceUnit) {
    case 'per_kg':
      return 'kg';
    case 'per_quintal':
      return 'quintal';
    case 'per_tonne':
      return 'tonne';
    case 'per_bag':
      return 'bag';
    case 'per_khandi':
      return 'khandi';
  }
}

function roundMoneyToPaise(amountInr: DecimalInstance): {
  paise: DecimalInstance;
  inr: number;
  formatted: string;
} {
  const paise = amountInr.times(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const inrDecimal = paise.div(100);
  return {
    paise,
    inr: inrDecimal.toNumber(),
    formatted: inrDecimal.toFixed(2),
  };
}

/**
 * Deterministic, decimal-safe agricultural transaction calculator.
 * Never guesses local unit weights and enforces explicit confirmation before running.
 */
export function calculateTransaction(
  rawInput: CalculateTransactionInput
): CalculateTransactionOutput {
  const parsed = CalculateTransactionInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new CalculatorError(
      'VALIDATION_ERROR',
      firstIssue?.message ?? 'Invalid transaction input'
    );
  }

  const input = parsed.data;

  const quantity = toSafeDecimal(input.quantity, 'quantity');
  if (quantity.lte(0)) {
    throw new CalculatorError('QUANTITY_MUST_BE_POSITIVE', 'Quantity must be greater than zero');
  }

  const offerPrice = toSafeDecimal(input.offerPrice, 'offerPrice');
  if (offerPrice.lte(0)) {
    throw new CalculatorError('PRICE_MUST_BE_POSITIVE', 'Offer price must be greater than zero');
  }

  let kgPerLocalUnit: DecimalInstance | null = null;
  if (input.kgPerLocalUnit !== undefined) {
    kgPerLocalUnit = toSafeDecimal(input.kgPerLocalUnit, 'kgPerLocalUnit');
    if (kgPerLocalUnit.lte(0)) {
      throw new CalculatorError(
        'KG_PER_UNIT_MUST_BE_POSITIVE',
        'kgPerLocalUnit must be greater than zero'
      );
    }
  }

  const qtyKgFactor = getKgFactor(input.quantityUnit, kgPerLocalUnit);
  const totalKg = quantity.times(qtyKgFactor);
  const totalQuintals = totalKg.div(100);
  const totalTonnes = totalKg.div(1000);

  const priceQtyUnit = priceUnitToQuantityUnit(input.priceUnit);
  const priceKgFactor = getKgFactor(priceQtyUnit, kgPerLocalUnit);
  const priceUnitsCount = totalKg.div(priceKgFactor);

  const rawGrossInr = offerPrice.times(priceUnitsCount);
  if (rawGrossInr.gt(MAX_GROSS_INR)) {
    throw new CalculatorError(
      'VALUE_EXCEEDS_LIMIT',
      'Gross amount exceeds safe calculation limit'
    );
  }

  const grossMoney = roundMoneyToPaise(rawGrossInr);
  const grossDecimalInr = grossMoney.paise.div(100);

  const effectivePricePerKg = offerPrice.div(priceKgFactor);
  const effectivePricePerQuintal = effectivePricePerKg.times(100);

  const calculatedDeductions = (input.deductions ?? []).map((deduction, index) => {
    const rate = toSafeDecimal(deduction.rate, `deductions[${index}].rate`);
    if (rate.lt(0)) {
      throw new CalculatorError(
        'DEDUCTION_RATE_NEGATIVE',
        `Deduction "${deduction.label}" rate cannot be negative`
      );
    }
    if (deduction.type === 'percentage' && rate.gt(100)) {
      throw new CalculatorError(
        'PERCENTAGE_OUT_OF_RANGE',
        `Percentage deduction "${deduction.label}" cannot exceed 100%`
      );
    }

    let rawDeductionInr: DecimalInstance;
    switch (deduction.type) {
      case 'percentage':
        rawDeductionInr = grossDecimalInr.times(rate).div(100);
        break;
      case 'flat':
        rawDeductionInr = rate;
        break;
      case 'per_quintal':
        rawDeductionInr = rate.times(totalQuintals);
        break;
      case 'per_kg':
        rawDeductionInr = rate.times(totalKg);
        break;
      case 'per_bag': {
        if (!kgPerLocalUnit) {
          throw new CalculatorError(
            'MISSING_LOCAL_UNIT_WEIGHT',
            'kgPerLocalUnit is required for per_bag deductions'
          );
        }
        const bagCount = totalKg.div(kgPerLocalUnit);
        rawDeductionInr = rate.times(bagCount);
        break;
      }
    }

    if (rawDeductionInr.gt(MAX_GROSS_INR)) {
      throw new CalculatorError(
        'VALUE_EXCEEDS_LIMIT',
        `Deduction "${deduction.label}" exceeds safe calculation limit`
      );
    }

    const dedMoney = roundMoneyToPaise(rawDeductionInr);
    const isSample = Boolean(deduction.isSample);

    return {
      id: deduction.id ?? `deduction-${index + 1}`,
      label: deduction.label,
      type: deduction.type,
      rate: rate.toNumber(),
      calculatedAmount: dedMoney.inr,
      calculatedAmountFormatted: dedMoney.formatted,
      paise: dedMoney.paise,
      isSample,
      sampleNotice: isSample ? SAMPLE_DEDUCTION_NOTICE : null,
    };
  });

  const totalDeductionsPaise = calculatedDeductions.reduce(
    (sum, item) => sum.plus(item.paise),
    new Decimal(0)
  );
  const totalDeductionsDecimal = totalDeductionsPaise.div(100);
  const netPaymentPaise = grossMoney.paise.minus(totalDeductionsPaise);
  const netPaymentDecimal = netPaymentPaise.div(100);

  const effectiveNetPricePerKg = netPaymentDecimal.div(totalKg);
  const effectiveNetPricePerQuintal = effectiveNetPricePerKg.times(100);

  const warnings: string[] = [];
  if (netPaymentPaise.lt(0)) {
    warnings.push('Total deductions exceed gross payment; net payment is negative.');
  }

  const output: CalculateTransactionOutput = {
    crop: input.crop,
    inputQuantity: quantity.toNumber(),
    inputUnit: input.quantityUnit,
    kgPerLocalUnit: kgPerLocalUnit ? kgPerLocalUnit.toNumber() : null,
    totalKg: totalKg.toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toNumber(),
    totalQuintals: totalQuintals.toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toNumber(),
    totalTonnes: totalTonnes.toDecimalPlaces(6, Decimal.ROUND_HALF_UP).toNumber(),
    offerPricePerInputUnit: offerPrice.toNumber(),
    priceUnit: input.priceUnit,
    effectivePricePerKg: effectivePricePerKg.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
    effectivePricePerQuintal: effectivePricePerQuintal
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber(),
    grossAmount: grossMoney.inr,
    grossAmountFormatted: grossMoney.formatted,
    grossPaise: grossMoney.paise.toFixed(0),
    deductions: calculatedDeductions.map(({ paise: _p, ...rest }) => rest),
    totalDeductions: totalDeductionsDecimal.toNumber(),
    totalDeductionsFormatted: totalDeductionsDecimal.toFixed(2),
    totalDeductionsPaise: totalDeductionsPaise.toFixed(0),
    netPayment: netPaymentDecimal.toNumber(),
    netPaymentFormatted: netPaymentDecimal.toFixed(2),
    netPaymentPaise: netPaymentPaise.toFixed(0),
    effectiveNetPricePerQuintal: effectiveNetPricePerQuintal
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber(),
    effectiveNetPricePerKg: effectiveNetPricePerKg
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber(),
    hasSampleDeductions: calculatedDeductions.some((d) => d.isSample),
    warnings,
  };

  return CalculateTransactionOutputSchema.parse(output);
}
