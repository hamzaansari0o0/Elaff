'use client';

import { trackEvent } from '@/lib/analytics';
import { buildWhatsAppLink } from '@/lib/contactInfo';

export function WhatsAppIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.05 2C6.55 2 2.1 6.45 2.1 11.95c0 1.87.51 3.63 1.4 5.13L2 22l5.05-1.33a9.9 9.9 0 004.99 1.35h.005c5.5 0 9.95-4.45 9.95-9.95S17.55 2 12.05 2zm0 18.13h-.005a8.2 8.2 0 01-4.18-1.14l-.3-.18-3.1.81.82-3.02-.2-.31a8.18 8.18 0 01-1.26-4.37c0-4.53 3.69-8.22 8.23-8.22 2.2 0 4.26.86 5.82 2.42a8.18 8.18 0 012.41 5.81c0 4.53-3.69 8.2-8.24 8.2z" />
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.78-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51-.17-.01-.37-.01-.57-.01-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.87 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z" />
    </svg>
  );
}

// Floating WhatsApp button (bottom-right on every storefront page). One tap opens a WhatsApp
// chat with the company's business number. `number` comes from Company Settings; when it is
// empty the number in lib/contactInfo.js is used.
export default function WhatsAppButton({ number }) {
  return (
    <a
      href={buildWhatsAppLink(number)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent('whatsapp_click')}
      aria-label="Chat with us on WhatsApp"
      title="Chat with us on WhatsApp"
      className="group fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#25D366] text-white shadow-xl hover:bg-[#20BD5A] transition-colors h-12 w-12 sm:h-14 sm:w-14 justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
    >
      <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-40 animate-ping motion-reduce:hidden" aria-hidden="true" />
      <WhatsAppIcon className="relative w-6 h-6 sm:w-7 sm:h-7" />
    </a>
  );
}
