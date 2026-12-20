'use client';

import { useEffect, useState } from 'react';
import { X, Check, Ban, BadgeCheck, Trash2, Clock, FileText, Mail, MessageSquareReply, Globe2 } from 'lucide-react';
import useLockBodyScroll from '@/hooks/useLockBodyScroll';
import Stars from '@/components/reviews/Stars';
import { getCountryName } from '@/lib/phone.mjs';
import { optimizedImage } from '@/lib/imageUrl';
import { Section, Row, Missing, LeadContextSections, fullDate, initials } from '@/components/admin/LeadDetailParts';

export const REVIEW_STATUS_STYLES = {
  pending: 'bg-amber-50 text-brand-amber',
  approved: 'bg-green-50 text-brand-green',
  rejected: 'bg-gray-100 text-gray-500',
};

export default function ReviewDetailDrawer({ review, onClose, onUpdate, onDelete }) {
  const isOpen = Boolean(review);
  const [reply, setReply] = useState('');
  const [savingReply, setSavingReply] = useState(false);
  const [openedId, setOpenedId] = useState(null);

  // Load the saved reply into the box each time a different review is opened.
  if (review && review._id !== openedId) {
    setOpenedId(review._id);
    setReply(review.ownerReply?.text || '');
  }

  useLockBodyScroll(isOpen);
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!review) return null;

  const ctx = review.context || {};
  const replyChanged = reply.trim() !== (review.ownerReply?.text || '');

  async function saveReply() {
    setSavingReply(true);
    await onUpdate(review._id, { ownerReply: reply });
    setSavingReply(false);
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[60]" onClick={onClose} />
      <aside className="fixed top-0 right-0 bottom-0 w-full sm:w-[560px] bg-white z-[60] shadow-2xl flex flex-col" role="dialog" aria-modal="true" aria-label={`Review by ${review.name}`}>
        <div className="shrink-0 bg-brand-navy text-white px-6 pt-5 pb-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-full bg-white/10 border border-white/15 flex items-center justify-center font-fraunces font-black text-lg shrink-0">
                {initials(review.name) || '?'}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50">Review</p>
                <h3 className="font-fraunces text-xl font-black leading-tight truncate">{review.name}</h3>
                <p className="text-xs text-white/60 mt-0.5">Submitted {fullDate(review.createdAt)}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10 transition-colors shrink-0" aria-label="Close review">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            <span className={`text-xs font-bold uppercase px-3 py-2 rounded-lg ${REVIEW_STATUS_STYLES[review.status]}`}>{review.status}</span>
            {review.status !== 'approved' && (
              <button onClick={() => onUpdate(review._id, { status: 'approved' })} className="inline-flex items-center gap-1.5 text-xs font-bold bg-brand-cta hover:bg-brand-cta-hover px-3 py-2 rounded-lg transition-colors">
                <Check className="w-3.5 h-3.5" /> Approve &amp; publish
              </button>
            )}
            {review.status !== 'rejected' && (
              <button onClick={() => onUpdate(review._id, { status: 'rejected' })} className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg transition-colors">
                <Ban className="w-3.5 h-3.5" /> {review.status === 'approved' ? 'Unpublish' : 'Reject'}
              </button>
            )}
            <button
              onClick={() => onUpdate(review._id, { verified: !review.verified })}
              aria-pressed={review.verified}
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg transition-colors ${review.verified ? 'bg-white text-brand-green' : 'bg-white/10 hover:bg-white/20'}`}
            >
              <BadgeCheck className="w-3.5 h-3.5" /> {review.verified ? 'Verified customer' : 'Mark as verified'}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6">
          <Section icon={FileText} title="Review">
            <div className="flex items-center gap-2 mb-2">
              <Stars value={review.rating} size="w-5 h-5" />
              <span className="text-sm font-bold text-gray-700">{review.rating}/5</span>
            </div>
            {review.title && <p className="text-sm font-bold text-gray-900 mb-1.5">{review.title}</p>}
            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-line bg-slate-50 border border-gray-100 rounded-xl p-4 break-words">{review.comment}</p>
            {review.images?.length > 0 && (
              <div className="flex flex-wrap gap-2.5 mt-3">
                {review.images.map((url, i) => (
                  <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="w-24 h-24 rounded-lg overflow-hidden border border-gray-200 hover:opacity-90" aria-label={`Open photo ${i + 1}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={optimizedImage(url, 240)} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                  </a>
                ))}
              </div>
            )}
          </Section>

          <Section icon={MessageSquareReply} title="Reply as Elaff Trade Co.">
            <textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Optional public reply shown under this review once it is published."
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-brand-navy resize-none"
            />
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] text-gray-400">{review.ownerReply?.text ? `Replied ${fullDate(review.ownerReply.repliedAt)}` : 'No reply yet'}</span>
              <button onClick={saveReply} disabled={!replyChanged || savingReply} className="text-xs font-bold bg-brand-navy hover:bg-brand-navy-hover disabled:opacity-40 text-white px-4 py-2 rounded-lg transition-colors">
                {savingReply ? 'Saving...' : reply.trim() ? 'Save reply' : 'Remove reply'}
              </button>
            </div>
          </Section>

          <Section icon={Mail} title="Reviewer (private)">
            <dl>
              <Row label="Name">{review.name}</Row>
              <Row label="Email">
                <a href={`mailto:${review.email}`} className="text-brand-navy hover:underline">{review.email}</a>
              </Row>
              <Row label="Company">{review.company || <Missing />}</Row>
              <Row label="Country">{review.country ? getCountryName(review.country) : <Missing />}</Row>
            </dl>
          </Section>

          <LeadContextSections context={review.context} source="Review form" />

          <Section icon={Clock} title="Activity">
            <dl>
              <Row label="Submitted">{fullDate(review.createdAt)}</Row>
              <Row label="Last updated">{fullDate(review.updatedAt)}</Row>
              <Row label="Review ID"><span className="font-mono text-xs">{review._id}</span></Row>
            </dl>
            {ctx.userAgent && (
              <details className="mt-2 text-xs text-gray-500">
                <summary className="cursor-pointer inline-flex items-center gap-1.5 hover:text-gray-700">
                  <Globe2 className="w-3 h-3" /> Raw user agent
                </summary>
                <p className="mt-1.5 font-mono bg-slate-50 border border-gray-100 rounded-lg p-2.5 break-all">{ctx.userAgent}</p>
              </details>
            )}
          </Section>
        </div>

        <div className="shrink-0 border-t border-gray-200 px-6 py-3.5 flex items-center justify-between bg-white">
          <button onClick={() => onDelete(review._id)} className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors">
            <Trash2 className="w-3.5 h-3.5" /> Delete review
          </button>
          <button onClick={onClose} className="text-xs font-bold text-gray-600 hover:bg-slate-100 px-4 py-2 rounded-lg transition-colors">Close</button>
        </div>
      </aside>
    </>
  );
}
