// The company's public phone / WhatsApp number — one place, so the navbar, footer and the
// floating WhatsApp button can never drift apart. Pure data + helpers: safe for server and
// client components. The admin's Company Settings (phone / whatsapp) still wins where a
// component receives it; these are the defaults and the fallback.
export const PHONE_DISPLAY = '+1 (782) 900-0678';
export const PHONE_TEL = '+17829000678'; // for tel: links
export const WHATSAPP_DIGITS = '17829000678'; // for wa.me links (country code + number, digits only)

export const EMAIL_DEFAULT = 'info@elafftradingco.com'; // fallback when Company Settings has no email

export const WHATSAPP_GREETING = "Hi! I'd like to know more about your products.";

/** wa.me link for a number (any format — only digits are kept) with a prefilled message. */
export function buildWhatsAppLink(rawNumber, message = WHATSAPP_GREETING) {
  const digits = String(rawNumber || WHATSAPP_DIGITS).replace(/\D/g, '') || WHATSAPP_DIGITS;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** tel: href that keeps only the leading + and digits, so "+1 (782) 900-0678" dials cleanly. */
export function telHref(rawPhone) {
  const cleaned = String(rawPhone || PHONE_TEL).replace(/[^\d+]/g, '');
  return `tel:${cleaned || PHONE_TEL}`;
}
