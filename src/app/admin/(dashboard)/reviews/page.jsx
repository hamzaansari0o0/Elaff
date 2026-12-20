'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, Check, Ban, Trash2, BadgeCheck, ImageIcon, ChevronRight } from 'lucide-react';
import Stars from '@/components/reviews/Stars';
import ReviewDetailDrawer, { REVIEW_STATUS_STYLES } from '@/components/admin/ReviewDetailDrawer';

const TABS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Published' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('pending');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  async function load() {
    const res = await fetch('/api/reviews/admin');
    if (res.ok) setReviews(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount, same pattern as the other admin pages
    load();
  }, []);

  async function update(id, patch) {
    setError('');
    const res = await fetch(`/api/reviews/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      setError('Could not update the review.');
      return;
    }
    const saved = await res.json();
    setReviews((prev) => prev.map((r) => (r._id === id ? { ...r, ...saved } : r)));
  }

  async function remove(id) {
    if (!confirm('Delete this review and its photos? This cannot be undone.')) return;
    const res = await fetch(`/api/reviews/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      setError('Could not delete the review.');
      return;
    }
    setSelectedId(null);
    setReviews((prev) => prev.filter((r) => r._id !== id));
  }

  const counts = useMemo(
    () => ({
      all: reviews.length,
      pending: reviews.filter((r) => r.status === 'pending').length,
      approved: reviews.filter((r) => r.status === 'approved').length,
      rejected: reviews.filter((r) => r.status === 'rejected').length,
    }),
    [reviews]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter(
      (r) =>
        (tab === 'all' || r.status === tab) &&
        (!q || [r.name, r.email, r.company, r.title, r.comment].some((v) => (v || '').toLowerCase().includes(q)))
    );
  }, [reviews, tab, search]);

  const selected = reviews.find((r) => r._id === selectedId) || null;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <h1 className="font-fraunces text-2xl font-black text-gray-900">Reviews</h1>
        {counts.pending > 0 && <span className="bg-brand-amber text-white text-xs font-bold px-2.5 py-1 rounded-full">{counts.pending} awaiting approval</span>}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 overflow-x-auto">
          {TABS.map((t) => (
            <button key={t.value} onClick={() => setTab(t.value)} className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition-colors ${tab === t.value ? 'bg-brand-navy text-white' : 'text-gray-500 hover:bg-slate-50'}`}>
              {t.label} <span className="opacity-70">({counts[t.value]})</span>
            </button>
          ))}
        </div>
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, review..." className="w-full border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-navy bg-white" />
        </div>
      </div>

      {error && <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">{error}</p>}

      {loading ? (
        <div className="bg-white border border-gray-200 rounded-xl p-6 text-sm text-gray-500">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-6 text-sm text-gray-500">
          {reviews.length === 0 ? 'No reviews yet. They will appear here when customers submit them from the home page.' : 'No reviews in this view.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div
              key={r._id}
              onClick={() => setSelectedId(r._id)}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedId(r._id)}
              tabIndex={0}
              className={`bg-white border rounded-xl p-4 md:p-5 cursor-pointer hover:bg-slate-50 focus:bg-slate-50 outline-none transition-colors ${r.status === 'pending' ? 'border-amber-200' : 'border-gray-200'}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-gray-800">{r.name}</p>
                    {r.verified && <BadgeCheck className="w-4 h-4 text-brand-green" aria-label="Verified customer" />}
                    <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-md ${REVIEW_STATUS_STYLES[r.status]}`}>{r.status}</span>
                  </div>
                  <p className="text-xs text-gray-500">{[r.company, r.email].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <Stars value={r.rating} />
                  <span className="whitespace-nowrap">{new Date(r.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <p className="mt-2.5 text-sm text-gray-600 leading-relaxed line-clamp-2">
                {r.title && <span className="font-bold text-gray-800">{r.title} — </span>}
                {r.comment}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                  {r.images?.length > 0 && <><ImageIcon className="w-3.5 h-3.5" /> {r.images.length} photo{r.images.length > 1 ? 's' : ''}</>}
                </span>
                <div className="flex items-center gap-1">
                  {r.status !== 'approved' && (
                    <button onClick={() => update(r._id, { status: 'approved' })} className="inline-flex items-center gap-1 text-xs font-bold text-brand-green hover:bg-green-50 px-2.5 py-1.5 rounded-lg">
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button onClick={() => update(r._id, { status: 'rejected' })} className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 hover:bg-slate-100 px-2.5 py-1.5 rounded-lg">
                      <Ban className="w-3.5 h-3.5" /> {r.status === 'approved' ? 'Unpublish' : 'Reject'}
                    </button>
                  )}
                  <button onClick={() => remove(r._id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg" aria-label="Delete review">
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <ChevronRight className="w-4 h-4 text-gray-300" aria-hidden />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ReviewDetailDrawer review={selected} onClose={() => setSelectedId(null)} onUpdate={update} onDelete={remove} />
    </div>
  );
}
