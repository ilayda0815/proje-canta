const TR_CHAR_MAP: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  İ: 'i',
  I: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
};

const NAMED_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&raquo;': '»',
  '&laquo;': '«',
  '&bull;': '•',
};

const UPDATE_STAMP_RE =
  /(?:Son\s+veri\s+güncelleme\s*:?\s*)?\d{1,2}[-./]\d{1,2}[-./]\d{2,4}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?/gi;
const BR_TAG_RE = /<\s*br\s*\/?\s*>/gi;
const HTML_TAG_RE = /<[^>]+>/g;
const MULTISPACE_RE = /[ \t\r\f\v]+/g;

export function slugify(input: string): string {
  const mapped = String(input || '')
    .split('')
    .map((ch) => TR_CHAR_MAP[ch] ?? ch)
    .join('')
    .toLowerCase();

  return mapped
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function decodeHtmlEntities(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/&(amp|lt|gt|quot|apos|nbsp|raquo|laquo|bull|#39);/gi, (match) => {
      return NAMED_ENTITIES[match.toLowerCase()] ?? match;
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

export function cleanXmlDescription(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (!str) return '';

  const decoded = decodeHtmlEntities(str)
    .replace(BR_TAG_RE, '\n')
    .replace(HTML_TAG_RE, ' ')
    .replace(UPDATE_STAMP_RE, '');

  const lines = decoded
    .split('\n')
    .map((line) => line.replace(MULTISPACE_RE, ' ').replace(/^[\s\-•»]+|[\s\-•»]+$/g, ''))
    .filter(Boolean);

  return lines.join(' • ');
}

export function parseNumber(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  const cleaned = String(raw ?? '')
    .trim()
    .replace(',', '.');
  if (!cleaned) return fallback;
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function calculateFinalPrice(
  basePrice: number,
  productDiscountRate: number | null | undefined,
  categoryDiscountRate: number | null | undefined
): { effective_discount_rate: number; final_price: number } {
  const rawDiscount =
    productDiscountRate !== null && productDiscountRate !== undefined
      ? Number(productDiscountRate)
      : Number(categoryDiscountRate ?? 0);

  const clampedDiscount = Number.isFinite(rawDiscount)
    ? Math.min(Math.max(rawDiscount, 0), 100)
    : 0;

  const safeBase = Number.isFinite(basePrice) && basePrice > 0 ? basePrice : 0;
  const finalPrice = Math.round(safeBase * (1 - clampedDiscount / 100) * 100) / 100;

  return {
    effective_discount_rate: Math.round(clampedDiscount * 100) / 100,
    final_price: finalPrice,
  };
}
