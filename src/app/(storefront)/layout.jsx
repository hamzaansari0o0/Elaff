import { MotionConfig } from 'framer-motion';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { CartProvider } from '@/context/CartContext';
import AnalyticsTracker from '@/components/analytics/AnalyticsTracker';
import SmoothScroll from '@/components/layout/SmoothScroll';
import { getCompanySettings } from '@/lib/settings';
import { getAllCollections, getCategoryCards } from '@/lib/products';
import { pickFooterCollections } from '@/lib/footerLinks';
import JsonLd from '@/components/seo/JsonLd';
import { organizationLd, websiteLd } from '@/lib/seo';
import WhatsAppButton from '@/components/chatbot/WhatsAppButton';

// Applies to every page under this layout — without it, pages that don't set their
// own revalidate (shop, product, collection) render fully static, so admin edits to
// CompanySettings (WhatsApp number, phone, etc.) never show up until the next deploy.
export const revalidate = 60;

export default async function StorefrontLayout({ children }) {
  const [companySettings, collections, categoryCards] = await Promise.all([
    getCompanySettings(),
    getAllCollections(),
    getCategoryCards(),
  ]);

  // The footer links to the best-stocked real collections (the old hard-coded
  // links pointed at collections that don't exist, so they returned 404).
  const footerCollections = pickFooterCollections(collections, categoryCards);

  return (
    <CartProvider>
      {/* Makes every framer-motion component under the storefront respect the
          OS-level "reduce motion" setting automatically (transform-based
          animations skip; opacity fades still play), without threading a
          check through each component individually. */}
      <MotionConfig reducedMotion="user">
        {/* Who we are, on every page: the company and the website, from Company Settings. Page-specific nodes refer back to these by @id. */}
        <JsonLd nodes={[organizationLd(companySettings), websiteLd(companySettings)]} />
        <AnalyticsTracker />
        {/* Lenis momentum scroll — every storefront page, not just the home page.
            Scoped to this layout only, so /admin keeps native scroll. */}
        <SmoothScroll>
          <Header companySettings={companySettings} collections={collections} />
          {children}
          <Footer collections={footerCollections} email={companySettings.email} />
        </SmoothScroll>

        {/* Floating WhatsApp button (bottom-right). The AI chatbot is still switched off; to bring it
            back, import Chatbot from '@/components/chatbot/Chatbot' and render
            <Chatbot whatsappNumber={companySettings.whatsapp} /> instead (it includes its own WhatsApp button). */}
        <WhatsAppButton number={companySettings.whatsapp} />
      </MotionConfig>
    </CartProvider>
  );
}
