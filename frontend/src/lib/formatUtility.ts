/**
 * Utility functions for formatting and parsing numbers and currency according to Vietnamese standards.
 * - Thousands separator: . (dot)
 * - Decimal separator: , (comma)
 * - Currency symbol: ₫
 */

/**
 * Formats a number or numeric string into Vietnamese format (e.g. 1000000 -> "1.000.000", 1234.5 -> "1.234,5").
 */
export const formatVietnameseNumber = (value: number | string | undefined | null): string => {
  if (value === undefined || value === null || value === '') return '';
  const str = String(value);
  const parts = str.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return parts.join(',');
};

/**
 * Parses a Vietnamese formatted number string back to standard number string for internal storage / calculations.
 * (e.g. "1.000.000" -> "1000000", "1.234,5" -> "1234.5").
 */
export const parseVietnameseNumber = (value: string | undefined | null): any => {
  if (!value) return '';
  const str = String(value).trim();
  // If multiple commas and no dots, user pasted US format (e.g. "1,000,000")
  if ((str.match(/,/g) || []).length > 1 && !str.includes('.')) {
    return str.replace(/,/g, '');
  }
  return str.replace(/\./g, '').replace(',', '.');
};

/**
 * Formats a number or numeric string into Vietnamese currency (e.g. 1000000 -> "1.000.000 ₫").
 */
export const formatVietnameseCurrency = (
  value: number | string | undefined | null,
  includeSymbol: boolean = true
): string => {
  const formatted = formatVietnameseNumber(value);
  if (!formatted) return includeSymbol ? '0 ₫' : '0';
  return includeSymbol ? `${formatted} ₫` : formatted;
};
