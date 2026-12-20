'use client';

import { useMemo, useRef, useState } from 'react';
import { X, Star, ImagePlus, Loader2, CircleCheckBig, ShieldCheck } from 'lucide-react';
import useLockBodyScroll from '@/hooks/useLockBodyScroll';
import { trackEvent } from '@/lib/analytics';
import { collectClientContext } from '@/lib/leadClient';
import { getCountryOptions } from '@/lib/phone.mjs';
import { optimizedImage } from '@/lib/imageUrl';
import { MAX_IMAGES, MIN_COMMENT, MAX_COMMENT } from '@/lib/reviews.mjs';

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
const INPUT =
  'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-brand-navy bg-white placeholder-gray-400';
const LABEL = 'block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1';

const EMPTY = { name: '', email: '', company: '', country: '', title: '', comment: '', website: '' };

export default function ReviewForm({ isOpen, onClose, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [images, setImages] = useState([]); // { url } once uploaded
  const [uploading, setUploading] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const fileRef = useRef(null);
  const countries = useMemo(() => getCountryOptions(), []);

  useLockBodyScroll(isOpen);

  if (!isOpen) return null;

  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  function close() {
    onClose();
    if (done) {
      setTimeout(() => {
        setDone(false);
        setRating(0);
        setForm(EMPTY);
        setImages([]);
      }, 200);
    }
  }

  async function addFiles(fileList) {
    setError('');
    const room = MAX_IMAGES - images.length - uploading;
    const files = Array.from(fileList).slice(0, Math.max(0, room));
    if (fileList.length > room) setError(`You can attach up to ${MAX_IMAGES} photos.`);

    for (const file of files) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
        setError('Only JPG, PNG or WebP photos are allowed.');
        continue;
      }
      if (file.size > 4 * 1024 * 1024) {
        setError('Each photo can be up to 4MB.');
        continue;
      }
      setUploading((n) => n + 1);
      try {
        const body = new FormData();
        body.append('file', file);
        const res = await fetch('/api/reviews/upload', { method: 'POST', body });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Photo upload failed.');
        setImages((prev) => [...prev, { url: data.url }]);
      } catch (err) {
        setError(err.message);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (fileRef.current) fileRef.current.value = '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldError('');
    if (!rating) {
      setFieldError('rating');
      setError('Please choose a star rating.');
      return;
    }
    if (uploading > 0) {
      setError('Please wait for your photos to finish uploading.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, rating, images: images.map((i) => i.url), client: collectClientContext() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldError(data.field || '');
        throw new Error(data.error || 'Could not submit your review.');
      }
      setDone(true);
      trackEvent('review_submit', { rating });
      if (data.id && onSubmitted) {
        onSubmitted({
          id: data.id,
          name: form.name.trim(),
          company: form.company.trim(),
          country: form.country,
          rating,
          title: form.title.trim(),
          comment: form.comment.trim(),
          images: images.map((i) => i.url),
          verified: false,
          ownerReply: null,
          createdAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const shown = hover || rating;
  const ring = (name) => (fieldError === name ? 'border-red-400' : '');

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Write a review"
        className="relative bg-white w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col"
      >
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h3 className="font-fraunces text-lg font-black text-gray-900">Write a review</h3>
            <p className="text-xs text-gray-500">Share your experience working with Elaff Trade Co.</p>
          </div>
          <button onClick={close} className="p-1.5 rounded-full hover:bg-slate-100" aria-label="Close">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {done ? (
          <div className="px-6 py-14 text-center">
            <div className="w-14 h-14 rounded-full bg-brand-green/10 text-brand-green flex items-center justify-center mx-auto mb-4">
              <CircleCheckBig className="w-7 h-7" />
            </div>
            <p className="font-fraunces text-lg font-black text-gray-900 mb-1.5">Thank you for your review</p>
            <p className="text-sm text-gray-500 max-w-sm mx-auto mb-6">
              Our team checks every review before it is published. Until then it is shown on this page for you only, marked as awaiting approval.
            </p>
            <button onClick={close} className="text-xs font-bold text-brand-navy hover:underline uppercase tracking-wide">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div>
                <label className={LABEL}>Your rating *</label>
                <div className="flex items-center gap-3" onMouseLeave={() => setHover(0)}>
                  <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={rating === n}
                        aria-label={`${n} star${n > 1 ? 's' : ''}`}
                        onMouseEnter={() => setHover(n)}
                        onClick={() => setRating(n)}
                        className="p-0.5 rounded focus-visible:outline-2 focus-visible:outline-brand-cta"
                      >
                        <Star className={`w-8 h-8 transition-colors ${n <= shown ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}`} />
                      </button>
                    ))}
                  </div>
                  <span className="text-sm font-semibold text-gray-600">{RATING_LABELS[shown]}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL} htmlFor="rv-name">Full name *</label>
                  <input id="rv-name" name="name" required maxLength={60} value={form.name} onChange={set} className={`${INPUT} ${ring('name')}`} placeholder="John Doe" autoComplete="name" />
                </div>
                <div>
                  <label className={LABEL} htmlFor="rv-email">Email *</label>
                  <input id="rv-email" type="email" name="email" required maxLength={120} value={form.email} onChange={set} className={`${INPUT} ${ring('email')}`} placeholder="you@company.com" autoComplete="email" />
                  <p className="mt-1 text-[11px] text-gray-400">Never shown publicly.</p>
                </div>
                <div>
                  <label className={LABEL} htmlFor="rv-company">Company</label>
                  <input id="rv-company" name="company" maxLength={80} value={form.company} onChange={set} className={INPUT} placeholder="Optional" autoComplete="organization" />
                </div>
                <div>
                  <label className={LABEL} htmlFor="rv-country">Country</label>
                  <select id="rv-country" name="country" value={form.country} onChange={set} className={INPUT}>
                    <option value="">Optional</option>
                    {countries.map((c) => (
                      <option key={c.iso} value={c.iso}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={LABEL} htmlFor="rv-title">Review title</label>
                <input id="rv-title" name="title" maxLength={80} value={form.title} onChange={set} className={INPUT} placeholder="Sum it up in a few words (optional)" />
              </div>

              <div>
                <label className={LABEL} htmlFor="rv-comment">Your review *</label>
                <textarea
                  id="rv-comment"
                  name="comment"
                  required
                  rows={5}
                  minLength={MIN_COMMENT}
                  maxLength={MAX_COMMENT}
                  value={form.comment}
                  onChange={set}
                  className={`${INPUT} resize-none ${ring('comment')}`}
                  placeholder="What did you order? How were the quality, communication and delivery?"
                />
                <p className="text-right text-[11px] text-gray-400 mt-1">{form.comment.length} / {MAX_COMMENT}</p>
              </div>

              {/* Honeypot: invisible to people, tempting to bots. */}
              <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                <label>
                  Website
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set} />
                </label>
              </div>

              <div>
                <label className={LABEL}>Photos (optional)</label>
                <div className="flex flex-wrap gap-2.5">
                  {images.map((img, i) => (
                    <div key={img.url} className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={optimizedImage(img.url, 200)} alt={`Attached photo ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((p) => p.url !== img.url))}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black"
                        aria-label="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {Array.from({ length: uploading }).map((_, i) => (
                    <div key={`up-${i}`} className="w-20 h-20 rounded-lg border border-dashed border-gray-300 flex items-center justify-center bg-slate-50">
                      <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                    </div>
                  ))}
                  {images.length + uploading < MAX_IMAGES && (
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="w-20 h-20 rounded-lg border border-dashed border-gray-300 hover:border-brand-navy hover:bg-slate-50 flex flex-col items-center justify-center gap-1 text-gray-400 hover:text-brand-navy transition-colors"
                    >
                      <ImagePlus className="w-5 h-5" />
                      <span className="text-[10px] font-bold uppercase">Add</span>
                    </button>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
                <p className="mt-1.5 text-[11px] text-gray-400">Up to {MAX_IMAGES} photos, JPG / PNG / WebP, 4MB each. Photos of the product you received help other buyers.</p>
              </div>

              {error && (
                <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2" role="alert">
                  {error}
                </p>
              )}
            </div>

            <div className="shrink-0 border-t border-gray-100 px-6 py-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="flex items-center gap-1.5 text-[11px] text-gray-400">
                <ShieldCheck className="w-3.5 h-3.5" /> Reviews are checked by our team before they are published.
              </p>
              <button
                type="submit"
                disabled={submitting || uploading > 0}
                className="flex items-center justify-center gap-2 bg-brand-cta hover:bg-brand-cta-hover disabled:opacity-60 text-white font-extrabold text-xs md:text-sm py-3 px-6 rounded-xl uppercase tracking-widest transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Submitting...' : 'Submit review'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
