'use client';

import { useState } from 'react';
import { ShieldCheck, Package, Stamp, Check, Search, X } from 'lucide-react';
import useLockBodyScroll from '@/hooks/useLockBodyScroll';

const TABS = [
  { key: 'details', label: 'Product Details' },
  { key: 'company', label: 'Company Profile' },
  { key: 'certificates', label: 'Certificates' },
  { key: 'shipping', label: 'Shipping & Payment' },
];

function Row({ label, value }) {
  if (!value) return null;
  return (
    <tr className="odd:bg-slate-50 even:bg-white">
      <th className="py-3 px-4 font-bold text-gray-700 w-1/2 border-r border-gray-200 align-top">{label}</th>
      <td className="py-3 px-4 text-gray-600 font-medium align-top">{value}</td>
    </tr>
  );
}

function DataTable({ children }) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <table className="w-full text-left text-sm">
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function EmptyNote({ children }) {
  return <p className="text-sm text-gray-400 italic">{children}</p>;
}

function SectionLabel({ children }) {
  return <h3 className="font-bold text-gray-900 uppercase text-xs tracking-widest mb-3">{children}</h3>;
}

// Dashed border + slight alternating tilt + a "verified" corner check reads
// as an ink stamp — a deliberate nod to the customs-stamp motif this site
// already uses for its SALE/HOT/NEW badges, rather than another generic
// rounded pill. Cards with an uploaded certificate image open it full-size
// on click (the badge icon itself is too small to actually read a document).
function CertificationStamp({ cert, index, onOpen }) {
  const tilt = index % 2 === 0 ? '-rotate-1' : 'rotate-1';
  const Tag = cert.image ? 'button' : 'div';

  return (
    <Tag
      type={cert.image ? 'button' : undefined}
      onClick={cert.image ? () => onOpen(cert) : undefined}
      className={`group relative flex flex-col items-center gap-3 bg-white border-2 border-dashed border-brand-navy/25 rounded-lg px-4 pt-6 pb-4 text-center transition-transform hover:rotate-0 hover:border-brand-navy/40 ${tilt} ${
        cert.image ? 'cursor-zoom-in' : ''
      }`}
    >
      <span className="absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-brand-green text-white flex items-center justify-center shadow-sm ring-2 ring-white">
        <Check className="w-3.5 h-3.5" strokeWidth={3} />
      </span>
      <div className="relative w-12 h-12 rounded-full bg-brand-navy/5 border border-brand-navy/15 flex items-center justify-center shrink-0">
        {cert.image ? (
          <>
            <img src={cert.image} alt={cert.name} className="w-7 h-7 object-contain" />
            <span className="absolute inset-0 rounded-full bg-brand-navy/0 group-hover:bg-brand-navy/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
              <Search className="w-4 h-4 text-white" />
            </span>
          </>
        ) : (
          <Stamp className="w-5 h-5 text-brand-navy" />
        )}
      </div>
      <p className="text-xs font-bold text-brand-navy uppercase tracking-wide leading-snug">{cert.name}</p>
    </Tag>
  );
}

function CertificationLightbox({ cert, onClose }) {
  useLockBodyScroll(Boolean(cert));
  if (!cert) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div data-lenis-prevent className="relative z-10 max-w-3xl w-full max-h-[90vh] flex flex-col items-center">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute -top-11 right-0 sm:-right-11 sm:top-0 p-2 text-white/80 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        <img
          src={cert.image}
          alt={cert.name}
          className="max-w-full max-h-[75vh] w-auto h-auto object-contain rounded-lg shadow-2xl bg-white"
        />
        <p className="mt-4 text-sm font-bold text-white uppercase tracking-wide text-center">{cert.name}</p>
      </div>
    </div>
  );
}

function specValue(specifications, keyword) {
  return specifications?.find((s) => s.label.toLowerCase().includes(keyword))?.value;
}

export default function ProductProfileTabs({ product, company }) {
  const [activeTab, setActiveTab] = useState('details');
  const [lightboxCert, setLightboxCert] = useState(null);

  const packagingValue = specValue(product.specifications, 'packag');
  const lifestyleImage = product.images?.[1] || product.images?.[0];

  return (
    <div>
      {/* Flat underline tabs */}
      <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide border-b border-gray-200">
        {TABS.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`shrink-0 px-4 md:px-5 py-3.5 text-xs md:text-sm font-bold uppercase tracking-wide border-b-2 -mb-px transition-colors ${
                active
                  ? 'border-brand-amber text-brand-navy'
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-b-2xl border border-t-0 border-gray-200 shadow-sm p-6 md:p-10">
        {/* ---------- PRODUCT DETAILS ---------- */}
        {activeTab === 'details' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <SectionLabel>Key Specifications</SectionLabel>
              {product.fullDescription && (
                <div
                  className="text-sm text-gray-600 leading-relaxed mb-4"
                  dangerouslySetInnerHTML={{ __html: product.fullDescription }}
                />
              )}
              {product.specifications?.length > 0 ? (
                <DataTable>
                  {product.specifications.map((s, i) => (
                    <Row key={i} label={s.label} value={s.value} />
                  ))}
                </DataTable>
              ) : (
                <EmptyNote>No specifications listed yet.</EmptyNote>
              )}
            </div>

            <div className="lg:col-span-1 space-y-6">
              <div className="bg-slate-50 border border-gray-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Package className="w-4 h-4 text-brand-amber" />
                  <p className="text-xs font-bold text-gray-800 uppercase tracking-wide">Available Packaging</p>
                </div>
                <p className="text-sm text-gray-600">{packagingValue || 'Contact us for packaging options.'}</p>
              </div>

              <div className="bg-slate-50 border border-gray-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <ShieldCheck className="w-4 h-4 text-brand-amber" />
                  <p className="text-xs font-bold text-gray-800 uppercase tracking-wide">Certifications</p>
                </div>
                {company?.certifications?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {company.certifications.map((c, i) => (
                      <span
                        key={i}
                        className="bg-white border border-gray-200 text-gray-700 text-xs font-bold px-2.5 py-1.5 rounded-md"
                      >
                        {c.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 italic">Not listed yet.</p>
                )}
              </div>
            </div>

            {lifestyleImage && (
              <div className="lg:col-span-1 lg:self-start">
                <div className="relative rounded-xl overflow-hidden aspect-[4/5] bg-gray-100">
                  <img src={lifestyleImage} alt={product.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/80 via-brand-navy/0 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    {product.category && (
                      <span className="text-[10px] font-extrabold text-brand-cyan uppercase tracking-widest block mb-1">
                        {product.category}
                      </span>
                    )}
                    <p className="font-fraunces text-lg font-black text-white leading-snug">{product.title}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---------- COMPANY PROFILE ---------- */}
        {activeTab === 'company' && (
          <div className="space-y-8">
            <div>
              <SectionLabel>Basic Information</SectionLabel>
              <DataTable>
                <Row label="Country / Region" value={company?.country} />
                <Row label="Year Established" value={company?.yearEstablished} />
                <Row
                  label="Business Type"
                  value={company?.businessTypes?.length > 0 ? company.businessTypes.join(', ') : undefined}
                />
                <Row
                  label="Main Products"
                  value={company?.mainProducts?.length > 0 ? company.mainProducts.join(', ') : undefined}
                />
                <Row label="Verification" value={company?.verified ? company.verifiedLabel || 'Verified' : undefined} />
              </DataTable>
            </div>

            <div>
              <SectionLabel>Trading Capabilities</SectionLabel>
              <DataTable>
                <Row label="Response Time" value={company?.responseTime} />
                <Row label="On-time Delivery" value={company?.onTimeDelivery} />
                <Row
                  label="Export Markets"
                  value={company?.exportMarkets?.length > 0 ? company.exportMarkets.join(', ') : undefined}
                />
              </DataTable>
            </div>
          </div>
        )}

        {/* ---------- CERTIFICATES ---------- */}
        {activeTab === 'certificates' && (
          <div>
            <SectionLabel>Certifications</SectionLabel>
            {company?.certifications?.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 pt-1">
                {company.certifications.map((c, i) => (
                  <CertificationStamp key={i} cert={c} index={i} onOpen={setLightboxCert} />
                ))}
              </div>
            ) : (
              <EmptyNote>No certifications listed yet — contact us for compliance documents.</EmptyNote>
            )}
          </div>
        )}

        {/* ---------- SHIPPING & PAYMENT ---------- */}
        {activeTab === 'shipping' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <SectionLabel>Shipping Information</SectionLabel>
              <DataTable>
                <Row label="Lead Time" value={product.leadTime || 'Contact us'} />
                <Row label="Minimum Order" value={product.moq || 'Contact us'} />
                {product.shippingInfo?.map((row, i) => (
                  <Row key={i} label={row.label} value={row.value} />
                ))}
              </DataTable>
            </div>

            <div>
              <SectionLabel>Main Export Markets</SectionLabel>
              {company?.exportMarkets?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {company.exportMarkets.map((m, i) => (
                    <span key={i} className="bg-brand-cyan/10 text-brand-cyan text-xs font-semibold px-2.5 py-1.5 rounded-md">
                      {m}
                    </span>
                  ))}
                </div>
              ) : (
                <EmptyNote>Contact us for current shipping coverage.</EmptyNote>
              )}
            </div>

            <div>
              <SectionLabel>Payment Terms</SectionLabel>
              {company?.paymentInfo?.length > 0 ? (
                <DataTable>
                  {company.paymentInfo.map((row, i) => (
                    <Row key={i} label={row.label} value={row.value} />
                  ))}
                </DataTable>
              ) : (
                <EmptyNote>Contact us for payment terms.</EmptyNote>
              )}
            </div>
          </div>
        )}
      </div>

      <CertificationLightbox cert={lightboxCert} onClose={() => setLightboxCert(null)} />
    </div>
  );
}
