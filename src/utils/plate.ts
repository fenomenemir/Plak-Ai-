/**
 * Client-side Plate Normalization & Formatting Helper
 */

export function formatPlateInput(input: string): string {
  // Uppercase and handle Turkish characters
  const upper = input
    .replace(/i/g, 'I')
    .replace(/ı/g, 'I')
    .replace(/ğ/g, 'G')
    .replace(/ü/g, 'U')
    .replace(/ş/g, 'S')
    .replace(/ö/g, 'O')
    .replace(/ç/g, 'C')
    .toUpperCase();

  // Strip non-alphanumeric
  const cleaned = upper.replace(/[^A-Z0-9]/g, '');

  if (cleaned.length <= 2) return cleaned;

  // Check if first 2 characters are digits (Turkish city code)
  const isTR = /^[0-9]{2}/.test(cleaned);
  if (!isTR) {
    return cleaned;
  }

  const city = cleaned.substring(0, 2);
  const remaining = cleaned.substring(2);

  // Extract letters and subsequent digits
  const lettersMatch = remaining.match(/^[A-Z]+/);
  if (!lettersMatch) {
    return `${city} ${remaining}`.trim();
  }

  const letters = lettersMatch[0].slice(0, 3);
  const numbers = remaining.substring(letters.length).replace(/[^0-9]/g, '').slice(0, 5);

  if (numbers) {
    return `${city} ${letters} ${numbers}`;
  }
  return `${city} ${letters}`;
}

export function cleanPlateForLookup(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
