'use client';

import { useEffect } from 'react';
import { X, Mail, Phone, MessageCircle, Trash2, Clock, FileText, Globe2 } from 'lucide-react';
import useLockBodyScroll from '@/hooks/useLockBodyScroll';
import { getCountryName } from '@/lib/phone.mjs';
import { CopyButton, Section, Row, Missing, LeadContextSections, fullDate, initials } from '@/components/admin/LeadDetailParts';

export const CONTACT_STATUS_STYLES = {
  new: 'bg-amber-50 text-brand-amber',
  read: 'bg-blue-50 text-blue-600',
  closed: 'bg-gray-100 text-gray-500',
};

export default function ContactMessageDrawer({ message, onClose, onStatusChange, onDelete }) {
  const isOpen = Boolean(message);
  useLockBodyScroll(isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!message) return null;

  const ctx = message.context || {};
  const waNumber = (message.phoneE164 || '').replace(/\D/g, '');

  return (
    <>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[60]" onClick={onClose} />
      <aside
        className="fixed top-0 right-0 bottom-0 w-full sm:w-[540px] bg-white z-[60] shadow-2xl flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label={`Message from ${message.name}`}
      >
        <div className="shrink-0 bg-brand-navy text-white px-6 pt-5 pb-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-full bg-white/10 border border-white/15 flex items-center justify-center font-fraunces font-black text-lg shrink-0">
                {initials(message.name) || '?'}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">Contact message</p>
                <h3 className="font-fraunces text-xl font-black leading-tight truncate">{message.name}</h3>
                <p className="text-xs text-white/60 mt-0.5">Received {fullDate(message.createdAt)}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 transition-colors shrink-0" aria-label="Close message">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            <select
              value={message.status}
              onChange={(e) => onStatusChange(message._id, e.target.value)}
              aria-label="Message status"
              className={`text-xs font-bold uppercase px-3 py-2 rounded-lg border-0 outline-none cursor-pointer ${CONTACT_STATUS_STYLES[message.status]}`}
            >
              <option value="new">New</option>
              <option value="read">Read</option>
              <option value="closed">Closed</option>
            </select>
            <a
              href={`mailto:${message.email}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg transition-colors"
            >
              <Mail className="w-3.5 h-3.5" /> Reply by email
            </a>
            {message.phone && (
              <a
                href={`tel:${message.phoneE164 || message.phone}`}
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

        <div className="flex-1 overflow-y-auto px-6">
          <Section icon={FileText} title="Message">
            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line bg-slate-50 border border-gray-100 rounded-xl p-4 break-words">
              {message.message}
            </p>
          </Section>

          <Section icon={Mail} title="Contact details">
            <dl>
              <Row label="Full name">{message.name}</Row>
              <Row label="Email" copy={message.email}>
                <a href={`mailto:${message.email}`} className="text-brand-navy hover:underline">{message.email}</a>
              </Row>
              <Row label="Phone" copy={message.phoneE164 || message.phone}>
                {message.phone || <Missing />}
              </Row>
              {message.phoneCountry && (
                <Row label="Phone country">
                  {getCountryName(message.phoneCountry)} <span className="text-gray-400">({message.phoneDialCode})</span>
                </Row>
              )}
            </dl>
          </Section>

          <LeadContextSections context={message.context} source="Contact page form" />

          <Section icon={Clock} title="Activity">
            <dl>
              <Row label="Submitted">{fullDate(message.createdAt)}</Row>
              <Row label="Last updated">{fullDate(message.updatedAt)}</Row>
              <Row label="Message ID" copy={message._id}>
                <span className="font-mono text-xs">{message._id}</span>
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
            {!message.context && (
              <p className="text-xs text-gray-400 mt-3">
                This message was sent before detailed tracking was added, so only the details above are available.
              </p>
            )}
          </Section>
        </div>

        <div className="shrink-0 border-t border-gray-200 px-6 py-3.5 flex items-center justify-between bg-white">
          <button
            onClick={() => onDelete(message._id)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete message
          </button>
          <button onClick={onClose} className="text-xs font-bold text-gray-600 hover:bg-slate-100 px-4 py-2 rounded-lg transition-colors">
            Close
          </button>
        </div>
      </aside>
    </>
  );
}
