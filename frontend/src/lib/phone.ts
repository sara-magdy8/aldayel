/**
 * Phone numbers are stored as local digits only (e.g. 50012345). The country code
 * is configured once here (VITE_PHONE_COUNTRY_CODE, default Kuwait 965) and added
 * whenever a number is shown or dialled. Keep in step with backend config/phone.php.
 */
export const COUNTRY_CODE: string = import.meta.env.VITE_PHONE_COUNTRY_CODE || '965';
export const LOCAL_LENGTH: number = Number(import.meta.env.VITE_PHONE_LOCAL_LENGTH) || 8;

/** Local digits of a stored number, tolerating legacy values that carry the code. */
export function toLocalPhone(value?: string | null): string {
  let digits = (value ?? '').replace(/\D/g, '');
  if (digits.startsWith('00' + COUNTRY_CODE)) digits = digits.slice(2);
  if (digits.startsWith(COUNTRY_CODE) && digits.length > LOCAL_LENGTH) digits = digits.slice(COUNTRY_CODE.length);
  return digits;
}

/** "+965 50012345" for display; '' when there is no number. */
export function formatPhone(value?: string | null): string {
  const local = toLocalPhone(value);
  return local ? `+${COUNTRY_CODE} ${local}` : '';
}

/** "tel:+96550012345" for links; undefined when there is no number. */
export function telHref(value?: string | null): string | undefined {
  const local = toLocalPhone(value);
  return local ? `tel:+${COUNTRY_CODE}${local}` : undefined;
}

/** Digits-only international form (wa.me); null when nothing usable. */
export function toInternationalDigits(value?: string | null): string | null {
  const local = toLocalPhone(value).replace(/^0+/, '');
  return local.length >= LOCAL_LENGTH ? COUNTRY_CODE + local : null;
}

/** wa.me link that opens a chat with no message; undefined when the phone is unusable. */
export function whatsAppHref(value?: string | null): string | undefined {
  const digits = toInternationalDigits(value);
  return digits ? `https://wa.me/${digits}` : undefined;
}
