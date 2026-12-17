'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { X, Mail, Phone, MessageCircle, Trash2, Package, Globe2, Clock, FileText } from 'lucide-react';
import useLockBodyScroll from '@/hooks/useLockBodyScroll';
import { getCountryName } from '@/lib/phone.mjs';
import { CopyButton, Section, Row, Missing, LeadContextSections, fullDate, initials } from '@/components/admin/LeadDetailParts';

export const SOURCE_LABELS = {
  'home-drawer': 'Home page form',
  cart: 'Cart quote request',
  product: 'Product page',
};

export const STATUS_STYLES = {
  new: 'bg-amber-50 text-brand-amber',
  contacted: 'bg-blue-50 text-blue-600',
  closed: 'bg-gray-100 text-gray-500',
};

export default function InquiryDetailDrawer({ inquiry, onClose, onStatusChange, onDelete }) {
  const isOpen = Boolean(inquiry);
  useLockBodyScroll(isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!inquiry) return null;

  const ctx = inquiry.context || {};
  const hasContext = Boolean(inquiry.context);
  const phoneCountryName = inquiry.phoneCountry ? getCountryName(inquiry.phoneCountry) : '';
  const waNumber = (inquiry.phoneE164 || '').replace(/\D/g, '');

  return (
    <>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[60]" onClick={onClose} />
      <aside
        className="fixed top-0 right-0 bottom-0 w-full sm:w-[540px] bg-white z-[60] shadow-2xl flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label={`Lead details for ${inquiry.name}`}
      >
        {/* Header */}
        <div className="shrink-0 bg-brand-navy text-white px-6 pt-5 pb-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-full bg-white/10 border border-white/15 flex items-center justify-center font-fraunces font-black text-lg shrink-0">
                {initials(inquiry.name) || '?'}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">Lead</p>
                <h3 className="font-fraunces text-xl font-black leading-tight truncate">{inquiry.name}</h3>
                <p className="text-xs text-white/60 mt-0.5">Received {fullDate(inquiry.createdAt)}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 transition-colors shrink-0" aria-label="Close lead details">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            <select
              value={inquiry.status}
              onChange={(e) => onStatusChange(inquiry._id, e.target.value)}
              aria-label="Lead status"
              className={`text-xs font-bold uppercase px-3 py-2 rounded-lg border-0 outline-none cursor-pointer ${STATUS_STYLES[inquiry.status]}`}
            >
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="closed">Closed</option>
            </select>
            <a
              href={`mailto:${inquiry.email}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg transition-colors"
            >
              <Mail className="w-3.5 h-3.5" /> Email
            </a>
            {inquiry.phone && (
              <a
                href={`tel:${inquiry.phoneE164 || inquiry.phone}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg transition-colors"
              >
                <Phone className="w-3.5 h-3.5" /> Call
              </a>
            )}
            {waNumber && (
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold bg-brand-cta hover:bg-brand-cta-hover px-3 py-2 rounded-lg transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
              </a>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6">
          <Section icon={Mail} title="Contact details">
            <dl>
              <Row label="Full name">{inquiry.name}</Row>
              <Row label="Email" copy={inquiry.email}>
                <a href={`mailto:${inquiry.email}`} className="text-brand-navy hover:underline">{inquiry.email}</a>
              </Row>
              <Row label="Phone" copy={inquiry.phoneE164 || inquiry.phone}>
                {inquiry.phone || <Missing />}
              </Row>
              {inquiry.phoneCountry && (
                <Row label="Phone country">
                  {phoneCountryName} <span className="text-gray-400">({inquiry.phoneDialCode})</span>
                </Row>
              )}
            </dl>
          </Section>

          <Section icon={Package} title={`Requested products (${(inquiry.items || []).length})`}>
            <div className="border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
              {(inquiry.items || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 px-4 py-3 bg-slate-50/60">
                  {item.productSlug ? (
                    <Link href={`/product/${item.productSlug}`} target="_blank" className="text-sm font-semibold text-brand-navy hover:underline min-w-0 break-words">
                      {item.productTitle}
                    </Link>
                  ) : (
                    <span className="text-sm font-semibold text-gray-800 min-w-0 break-words">{item.productTitle}</span>
                  )}
                  <span className="text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-md px-2.5 py-1 shrink-0">
                    {item.quantity}
                  </span>
                </div>
              ))}
            </div>
          </Section>

          <Section icon={FileText} title="Message">
            {inquiry.message ? (
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line bg-slate-50 border border-gray-100 rounded-xl p-4">
                {inquiry.message}
              </p>
            ) : (
              <p className="text-sm text-gray-400">No message was left.</p>
            )}
          </Section>

          <LeadContextSections context={inquiry.context} source={SOURCE_LABELS[inquiry.source]} />

          <Section icon={Clock} title="Activity">
            <dl>
              <Row label="Submitted">{fullDate(inquiry.createdAt)}</Row>
              <Row label="Last updated">{fullDate(inquiry.updatedAt)}</Row>
              <Row label="Lead ID" copy={inquiry._id}>
                <span className="font-mono text-xs">{inquiry._id}</span>
              </Row>
              {ctx.visitorId && (
                <Row label="Visitor ID">
                  <span className="font-mono text-xs">{ctx.visitorId}</span>
                </Row>
              )}
            </dl>
            {ctx.userAgent && (
              <details className="mt-2 text-xs text-gray-500">
                <summary className="cursor-pointer inline-flex items-center gap-1.5 hover:text-gray-700">
                  <Globe2 className="w-3 h-3" /> Raw user agent
                </summary>
                <p className="mt-1.5 font-mono bg-slate-50 border border-gray-100 rounded-lg p-2.5 break-all">{ctx.userAgent}</p>
              </details>
            )}
            {!hasContext && (
              <p className="text-xs text-gray-400 mt-3">
                This lead was submitted before detailed tracking was added, so only the details above are available.
              </p>
            )}
          </Section>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-gray-200 px-6 py-3.5 flex items-center justify-between bg-white">
          <button
            onClick={() => onDelete(inquiry._id)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete lead
          </button>
          <button onClick={onClose} className="text-xs font-bold text-gray-600 hover:bg-slate-100 px-4 py-2 rounded-lg transition-colors">
            Close
          </button>
        </div>
      </aside>
    </>
  );
}
