/** API value for gateway payments whose method the gateway did not report. */
export const PAYMENT_METHOD_NOT_REPORTED = 'not_reported';

type Lang = 'en' | 'ar';

const LABELS: Record<string, Record<Lang, string>> = {
  apple_pay: { en: 'Apple Pay', ar: 'Apple Pay' },
  samsung_pay: { en: 'Samsung Pay', ar: 'Samsung Pay' },
  google_pay: { en: 'Google Pay', ar: 'Google Pay' },
  stc_bank: { en: 'STC Bank', ar: 'STC Bank' },
  tabby: { en: 'Tabby', ar: 'تابي' },
  tamara: { en: 'Tamara', ar: 'تمارا' },
  mada: { en: 'Mada', ar: 'مدى' },
  visa: { en: 'Visa', ar: 'فيزا' },
  mastercard: { en: 'Mastercard', ar: 'ماستركارد' },
  amex: { en: 'American Express', ar: 'أمريكان إكسبريس' },
  card: { en: 'Card', ar: 'بطاقة' },
  wallet: { en: 'Wallet', ar: 'المحفظة' },
  cash: { en: 'Cash', ar: 'نقدي' },
  [PAYMENT_METHOD_NOT_REPORTED]: { en: 'Not reported', ar: 'غير محددة من البوابة' },
  unspecified: { en: 'Unspecified', ar: 'غير محدد' },
};

/** Methods offered in list filters. `unspecified` is a report bucket, not a filter. */
export const ACTUAL_PAYMENT_METHOD_OPTIONS = Object.keys(LABELS)
  .filter((value) => value !== 'unspecified')
  .map((value) => ({ value, label: LABELS[value].en }));

type PaymentFields = {
  payment_gateway?: string | null;
  actual_payment_method?: string | null;
};

/** Methods added later by the gateway have no label yet: "new_wallet" → "New Wallet". */
export function actualPaymentMethodLabel(value: string, lang: Lang = 'en'): string {
  return (
    LABELS[value]?.[lang] ??
    value.replace(/_/g, ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
  );
}

/** null when nothing is recorded; "Not reported" when only the gateway is known. */
export function describeActualPaymentMethod(
  payment: PaymentFields | null | undefined,
  lang: Lang = 'en'
): string | null {
  if (payment?.actual_payment_method) {
    return actualPaymentMethodLabel(payment.actual_payment_method, lang);
  }
  return payment?.payment_gateway
    ? actualPaymentMethodLabel(PAYMENT_METHOD_NOT_REPORTED, lang)
    : null;
}
