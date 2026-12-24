import { Property } from '@/types';
import { toInternationalDigits } from '@/lib/phone';

/** Public share URL of a property (/view/{token}); null when the link is switched off. */
export function propertyPublicUrl(property: Pick<Property, 'public_link_token' | 'public_link_enabled'>): string | null {
  return property.public_link_enabled && property.public_link_token
    ? `${window.location.origin}/view/${property.public_link_token}`
    : null;
}

/** The Arabic message a prospect receives: the property's details and its public link. */
export function buildPropertyShareMessage(
  property: Pick<Property, 'name' | 'property_code' | 'listing_type' | 'category' | 'address' | 'public_link_token' | 'public_link_enabled'>,
  clientName?: string,
): string {
  const url = propertyPublicUrl(property);
  const lines = [
    clientName ? `مرحباً ${clientName}،` : 'مرحباً،',
    `نود مشاركتك تفاصيل العقار التالي${property.listing_type ? ` (${property.listing_type})` : ''}:`,
    `${property.name}${property.property_code ? ` — ${property.property_code}` : ''}`,
  ];
  if (property.category) lines.push(`النوع: ${property.category}`);
  if (property.address) lines.push(`العنوان: ${property.address}`);
  if (url) lines.push('', 'للاطلاع على التفاصيل والصور:', url);
  return lines.join('\n');
}

/** wa.me link with the property message pre-filled; null when the phone is unusable. */
export function propertyWhatsAppHref(
  phone: string | null | undefined,
  property: Parameters<typeof buildPropertyShareMessage>[0],
  clientName?: string,
): string | null {
  const number = toInternationalDigits(phone);
  return number
    ? `https://wa.me/${number}?text=${encodeURIComponent(buildPropertyShareMessage(property, clientName))}`
    : null;
}
