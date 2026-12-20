'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BadgeCheck, Clock, ChevronLeft, ChevronRight, MessageSquareQuote, PenLine, X, Loader2 } from 'lucide-react';
import Stars from '@/components/reviews/Stars';
import ReviewForm from '@/components/reviews/ReviewForm';
import { getCountryName } from '@/lib/phone.mjs';
import { optimizedImage } from '@/lib/imageUrl';
import { PAGE_SIZE } from '@/lib/reviews.mjs';
import { trackEvent } from '@/lib/analytics';
import { subscribe, getSnapshot, getServerSnapshot, addMyReview, removeMyReviews } from '@/lib/myReviews';

const SORT_OPTIONS = [
  { value: 'recent', label: 'Most recent' },
  { value: 'highest', label: 'Highest rated' },
  { value: 'lowest', label: 'Lowest rated' },
];

const CLAMP_AT = 300;

// Fixed locale + UTC so server and browser render the same date text.
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}

function pageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

function Lightbox({ images, index, onClose, onIndex }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onIndex((index + 1) % images.length);
      if (e.key === 'ArrowLeft') onIndex((index - 1 + images.length) % images.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, images.length, onClose, onIndex]);

  return (
    <div className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label="Review photo">
      <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white" aria-label="Close photo">
        <X className="w-5 h-5" />
      </button>
      {images.length > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + images.length) % images.length); }} className="absolute left-3 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white" aria-label="Previous photo">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % images.length); }} className="absolute right-3 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white" aria-label="Next photo">
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={optimizedImage(images[index], 1400)} alt={`Review photo ${index + 1} of ${images.length}`} className="max-h-full max-w-full object-contain rounded-lg" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

function ReviewCard({ review, onOpenPhoto, pending = false }) {
  const [expanded, setExpanded] = useState(false);
  const long = review.comment.length > CLAMP_AT;
  const text = long && !expanded ? `${review.comment.slice(0, CLAMP_AT).trimEnd()}…` : review.comment;
  const meta = [review.company, review.country && getCountryName(review.country)].filter(Boolean).join(' · ');

  return (
    <article className={`bg-white rounded-2xl p-5 md:p-6 border ${pending ? 'border-amber-300 ring-1 ring-amber-100' : 'border-gray-200'}`}>
      {pending && (
        <p className="mb-3.5 flex items-start gap-2 text-xs font-semibold text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
          <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>
            Your review — awaiting approval. Only you can see it for now; it will be visible to everyone once our team publishes it.
          </span>
        </p>
      )}
      <header className="flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-full bg-brand-navy/5 text-brand-navy flex items-center justify-center font-fraunces font-black text-sm shrink-0" aria-hidden="true">
          {initials(review.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="text-sm font-bold text-gray-900 truncate">{review.name}</h3>
            {review.verified && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-brand-green bg-brand-green/10 rounded-full px-2 py-0.5">
                <BadgeCheck className="w-3 h-3" /> Verified customer
              </span>
            )}
          </div>
          {meta && <p className="text-xs text-gray-500 mt-0.5">{meta}</p>}
        </div>
        <time dateTime={review.createdAt} className="text-xs text-gray-400 whitespace-nowrap pt-0.5">
          {formatDate(review.createdAt)}
        </time>
      </header>

      <div className="mt-3.5">
        <Stars value={review.rating} />
        {review.title && <h4 className="mt-2 text-sm md:text-base font-bold text-gray-900">{review.title}</h4>}
        <p className="mt-1.5 text-sm text-gray-600 leading-relaxed whitespace-pre-line">{text}</p>
        {long && (
          <button onClick={() => setExpanded((v) => !v)} className="mt-1 text-xs font-bold text-brand-navy hover:underline">
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>

      {review.images.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2.5">
          {review.images.map((url, i) => (
            <button key={url} onClick={() => onOpenPhoto(review.images, i)} className="w-20 h-20 rounded-lg overflow-hidden border border-gray-200 hover:opacity-90 transition-opacity" aria-label={`Open photo ${i + 1} from ${review.name}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={optimizedImage(url, 240)} alt="" loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {review.ownerReply && (
        <div className="mt-4 bg-slate-50 border-l-4 border-brand-cta rounded-r-lg px-4 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500 mb-1">
            Response from Elaff Trade Co.
            {review.ownerReply.repliedAt && <span className="font-medium normal-case tracking-normal text-gray-400"> · {formatDate(review.ownerReply.repliedAt)}</span>}
          </p>
          <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{review.ownerReply.text}</p>
        </div>
      )}
    </article>
  );
}

export default function ReviewsSection({ initial }) {
  const [data, setData] = useState(initial);
  const [page, setPage] = useState(initial.page);
  const [sort, setSort] = useState('recent');
  const [rating, setRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [photo, setPhoto] = useState(null); // { images, index }
  const listTop = useRef(null);
  const mine = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const { summary } = data;

  const load = useCallback(async (next) => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ page: String(next.page), sort: next.sort, ...(next.rating ? { rating: String(next.rating) } : {}) });
      const res = await fetch(`/api/reviews?${qs}`);
      if (!res.ok) throw new Error('Could not load reviews.');
      const json = await res.json();
      setData(json);
      setPage(json.page);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Once a review this visitor submitted is approved (it then shows in the public list) or rejected,
  // stop showing the private "awaiting approval" copy.
  const myIds = mine.map((r) => r.id).join(',');
  useEffect(() => {
    if (!myIds) return;
    let cancelled = false;
    fetch(`/api/reviews/status?ids=${myIds}`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((statuses) => {
        if (cancelled) return;
        const settled = myIds.split(',').filter((id) => statuses[id] !== 'pending');
        if (settled.length) {
          removeMyReviews(settled);
          if (settled.some((id) => statuses[id] === 'approved')) load({ page: 1, sort: 'recent', rating: 0 });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [myIds, load]);

  function goTo(nextPage) {
    load({ page: nextPage, sort, rating });
    listTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function changeSort(value) {
    setSort(value);
    load({ page: 1, sort: value, rating });
  }
  function changeRating(value) {
    const next = rating === value ? 0 : value;
    setRating(next);
    load({ page: 1, sort, rating: next });
  }

  const showMine = mine.length > 0 && page === 1 && rating === 0;
  const from = data.total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(page * PAGE_SIZE, data.total);

  return (
    <section id="reviews" className="max-w-6xl mx-auto px-4 py-10 md:py-14 scroll-mt-24" aria-labelledby="reviews-heading">
      <div className="text-center max-w-2xl mx-auto mb-8 md:mb-10">
        <span className="inline-block text-[11px] font-bold text-brand-cta uppercase tracking-widest mb-2">Customer Reviews</span>
        <h2 id="reviews-heading" className="font-fraunces text-2xl md:text-3xl font-black text-gray-900">
          What our trade partners say
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Honest feedback from wholesalers, distributors and retailers we supply. Every review is checked by our team before it is published.
        </p>
      </div>

      {summary.count === 0 ? (
        <div className="space-y-4">
        {showMine && mine.map((r) => <ReviewCard key={r.id} review={r} pending onOpenPhoto={(images, index) => setPhoto({ images, index })} />)}
        <div className="bg-white border border-gray-200 rounded-2xl px-6 py-14 text-center">
          <div className="w-12 h-12 rounded-full bg-brand-navy/5 text-brand-navy flex items-center justify-center mx-auto mb-4">
            <MessageSquareQuote className="w-6 h-6" />
          </div>
          <p className="font-fraunces text-lg font-black text-gray-900 mb-1.5">No reviews yet</p>
          <p className="text-sm text-gray-500 max-w-sm mx-auto mb-6">Have you worked with us? Be the first to share your experience.</p>
          <button onClick={() => { setFormOpen(true); trackEvent('review_open'); }} className="inline-flex items-center gap-2 bg-brand-cta hover:bg-brand-cta-hover text-white font-extrabold text-xs md:text-sm py-3 px-6 rounded-xl uppercase tracking-widest transition-colors">
            <PenLine className="w-4 h-4" /> Write a review
          </button>
        </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 items-start">
          {/* Summary */}
          <aside className="bg-white border border-gray-200 rounded-2xl p-6 lg:sticky lg:top-24">
            <div className="flex items-end gap-3">
              <span className="font-fraunces text-5xl font-black text-gray-900 leading-none">{summary.average.toFixed(1)}</span>
              <span className="text-sm text-gray-400 pb-1">out of 5</span>
            </div>
            <Stars value={summary.average} size="w-5 h-5" className="mt-2" />
            <p className="mt-1.5 text-xs text-gray-500">
              Based on {summary.count} review{summary.count === 1 ? '' : 's'}
            </p>

            <ul className="mt-5 space-y-1.5">
              {summary.distribution.map((row) => (
                <li key={row.stars}>
                  <button
                    onClick={() => row.count > 0 && changeRating(row.stars)}
                    disabled={row.count === 0}
                    aria-pressed={rating === row.stars}
                    className={`w-full flex items-center gap-2.5 rounded-md px-1.5 py-1 text-xs transition-colors ${rating === row.stars ? 'bg-brand-navy/5' : 'hover:bg-slate-50'} disabled:opacity-50 disabled:hover:bg-transparent`}
                  >
                    <span className="w-8 text-gray-600 font-semibold text-left">{row.stars} ★</span>
                    <span className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                      <span className="block h-full rounded-full bg-amber-400" style={{ width: `${row.percent}%` }} />
                    </span>
                    <span className="w-8 text-right text-gray-500 tabular-nums">{row.count}</span>
                  </button>
                </li>
              ))}
            </ul>

            <button onClick={() => { setFormOpen(true); trackEvent('review_open'); }} className="mt-6 w-full flex items-center justify-center gap-2 bg-brand-cta hover:bg-brand-cta-hover text-white font-extrabold text-xs py-3 rounded-xl uppercase tracking-widest transition-colors">
              <PenLine className="w-4 h-4" /> Write a review
            </button>
          </aside>

          {/* List */}
          <div ref={listTop} className="scroll-mt-24 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <p className="text-xs text-gray-500">
                Showing <span className="font-semibold text-gray-700">{from}–{to}</span> of {data.total} review{data.total === 1 ? '' : 's'}
                {rating > 0 && (
                  <button onClick={() => changeRating(rating)} className="ml-2 inline-flex items-center gap-1 bg-brand-navy/5 text-brand-navy font-bold rounded-full px-2.5 py-1">
                    {rating} ★ only <X className="w-3 h-3" />
                  </button>
                )}
              </p>
              <label className="flex items-center gap-2 text-xs text-gray-500">
                Sort by
                <select value={sort} onChange={(e) => changeSort(e.target.value)} className="border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-700 bg-white outline-none focus:border-brand-navy">
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
            </div>

            {error && <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-3">{error}</p>}

            <div className={`space-y-4 transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
              {showMine && mine.map((r) => <ReviewCard key={r.id} review={r} pending onOpenPhoto={(images, index) => setPhoto({ images, index })} />)}
              {data.reviews.map((r) => (
                <ReviewCard key={r.id} review={r} onOpenPhoto={(images, index) => setPhoto({ images, index })} />
              ))}
            </div>

            {data.totalPages > 1 && (
              <nav className="mt-6 flex items-center justify-center gap-1.5" aria-label="Reviews pages">
                <button onClick={() => goTo(page - 1)} disabled={page <= 1 || loading} className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-slate-50 disabled:opacity-40" aria-label="Previous page">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {pageList(page, data.totalPages).map((p, i) =>
                  p === '…' ? (
                    <span key={`gap-${i}`} className="px-1 text-gray-400">…</span>
                  ) : (
                    <button key={p} onClick={() => goTo(p)} disabled={loading} aria-current={p === page ? 'page' : undefined} className={`min-w-9 h-9 px-2 rounded-lg text-sm font-bold border transition-colors ${p === page ? 'bg-brand-navy text-white border-brand-navy' : 'bg-white text-gray-600 border-gray-200 hover:bg-slate-50'}`}>
                      {p}
                    </button>
                  )
                )}
                <button onClick={() => goTo(page + 1)} disabled={page >= data.totalPages || loading} className="p-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-slate-50 disabled:opacity-40" aria-label="Next page">
                  <ChevronRight className="w-4 h-4" />
                </button>
                {loading && <Loader2 className="w-4 h-4 text-gray-400 animate-spin ml-1" />}
              </nav>
            )}
          </div>
        </div>
      )}

      <ReviewForm isOpen={formOpen} onClose={() => setFormOpen(false)} onSubmitted={addMyReview} />
      {photo && <Lightbox images={photo.images} index={photo.index} onClose={() => setPhoto(null)} onIndex={(i) => setPhoto((p) => ({ ...p, index: i }))} />}
    </section>
  );
}
