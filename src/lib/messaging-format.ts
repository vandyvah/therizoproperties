/** Nigerian numbers to Termii's format: 2348031234567. */
export function toTermiiNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (/^234[789][01]\d{8}$/.test(digits)) return digits;
  if (/^0[789][01]\d{8}$/.test(digits)) return `234${digits.slice(1)}`;
  if (/^[789][01]\d{8}$/.test(digits)) return `234${digits}`;
  return null;
}
