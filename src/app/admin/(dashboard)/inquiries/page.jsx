'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Trash2, Mail, Phone, Search, ChevronRight } from 'lucide-react';
import InquiryDetailDrawer, { SOURCE_LABELS, STATUS_STYLES } from '@/components/admin/InquiryDetailDrawer';
import { getCountryName } from '@/lib/phone.mjs';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
];

function matchesSearch(inquiry, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    inquiry.name.toLowerCase().includes(q) ||
    inquiry.email.toLowerCase().includes(q) ||
    (inquiry.phone || '').replace(/\s/g, '').includes(q.replace(/\s/g, '')) ||
    (inquiry.context?.ipCountry || '').toLowerCase() === q ||
    (inquiry.items || []).some((item) => item.productTitle.toLowerCase().includes(q))
  );
}

function StatusSelect({ inquiry, onChange }) {
  return (
    <select
      value={inquiry.status}
      onChange={(e) => onChange(inquiry._id, e.target.value)}
      onClick={(e) => e.stopPropagation()}
      className={`text-xs font-bold uppercase px-2 py-1.5 rounded-lg border-0 outline-none cursor-pointer ${STATUS_STYLES[inquiry.status]}`}
    >
      <option value="new">New</option>
      <option value="contacted">Contacted</option>
      <option value="closed">Closed</option>
    </select>
  );
}

function ItemsList({ items }) {
  return (
    <div className="space-y-1">
      {(items || []).map((item, idx) => (
        <div key={idx} className="flex items-center gap-2 text-xs">
          {item.productSlug ? (
            <Link href={`/product/${item.productSlug}`} target="_blank" className="font-semibold text-brand-navy hover:underline">
              {item.productTitle}
            </Link>
          ) : (
            <span className="font-semibold text-gray-700">{item.productTitle}</span>
          )}
          <span className="text-gray-400">×</span>
          <span className="text-gray-600">{item.quantity}</span>
        </div>
      ))}
    </div>
  );
}

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/inquiries');
    const data = await res.json();
    setInquiries(data);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleStatusChange(id, status) {
    setError('');
    setInquiries((prev) => prev.map((inq) => (inq._id === id ? { ...inq, status } : inq)));
    const res = await fetch(`/api/inquiries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setError('Could not update status');
      load();
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this lead? This cannot be undone.')) return;
    setError('');
    const res = await fetch(`/api/inquiries/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      setError('Could not delete inquiry');
      return;
    }
    setSelectedId(null);
    load();
  }

  const selected = useMemo(() => inquiries.find((i) => i._id === selectedId) || null, [inquiries, selectedId]);

  const counts = useMemo(
    () => ({
      all: inquiries.length,
      new: inquiries.filter((i) => i.status === 'new').length,
      contacted: inquiries.filter((i) => i.status === 'contacted').length,
      closed: inquiries.filter((i) => i.status === 'closed').length,
    }),
    [inquiries]
  );

  const filtered = useMemo(
    () =>
      inquiries.filter(
        (inq) => (statusFilter === 'all' || inq.status === statusFilter) && matchesSearch(inq, search)
      ),
    [inquiries, statusFilter, search]
  );

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <h1 className="font-fraunces text-2xl font-black text-gray-900">Leads</h1>
        {counts.new > 0 && (
          <span className="bg-brand-amber text-white text-xs font-bold px-2.5 py-1 rounded-full">
            {counts.new} New
          </span>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 overflow-x-auto">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setStatusFilter(tab.value)}
              className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition-colors ${
                statusFilter === tab.value ? 'bg-brand-navy text-white' : 'text-gray-500 hover:bg-slate-50'
              }`}
            >
              {tab.label} <span className="opacity-70">({counts[tab.value]})</span>
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, product..."
            className="w-full border border-gray-200 rounded-xl pl-9 pr-3 py-2.5 text-sm outline-none focus:border-brand-navy bg-white"
          />
        </div>
      </div>

      {error && (
        <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">
          {error}
        </p>
      )}

      {loading ? (
        <div className="bg-white border border-gray-200 rounded-xl p-6 text-sm text-gray-500">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-6 text-sm text-gray-500">
          {inquiries.length === 0 ? 'No leads yet.' : 'No leads match this filter.'}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left font-bold text-gray-500 uppercase text-xs px-5 py-3">Customer</th>
                    <th className="text-left font-bold text-gray-500 uppercase text-xs px-5 py-3">Products</th>
                    <th className="text-left font-bold text-gray-500 uppercase text-xs px-5 py-3">Source</th>
                    <th className="text-left font-bold text-gray-500 uppercase text-xs px-5 py-3">Date</th>
                    <th className="text-left font-bold text-gray-500 uppercase text-xs px-5 py-3">Status</th>
                    <th className="text-right font-bold text-gray-500 uppercase text-xs px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map((inq) => (
                    <tr
                      key={inq._id}
                      onClick={() => setSelectedId(inq._id)}
                      onKeyDown={(e) => e.key === 'Enter' && setSelectedId(inq._id)}
                      tabIndex={0}
                      className="align-top cursor-pointer hover:bg-slate-50 focus:bg-slate-50 outline-none transition-colors"
                    >
                      <td className="px-5 py-3">
                        <p className="font-semibold text-gray-800">{inq.name}</p>
                        <p className="text-xs text-gray-500">{inq.email}</p>
                        {inq.phone && <p className="text-xs text-gray-400">{inq.phone}</p>}
                      </td>
                      <td className="px-5 py-3">
                        <ItemsList items={inq.items} />
                      </td>
                      <td className="px-5 py-3 text-xs">
                        <p className="text-gray-700 font-semibold">{SOURCE_LABELS[inq.source] || '—'}</p>
                        {inq.context?.ipCountry && (
                          <p className="text-gray-400">{getCountryName(inq.context.ipCountry)}</p>
                        )}
                      </td>
                      <td className="px-5 py-3 text-gray-500 text-xs whitespace-nowrap">
                        {new Date(inq.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3">
                        <StatusSelect inquiry={inq} onChange={handleStatusChange} />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <a
                            href={`mailto:${inq.email}`}
                            className="p-2 text-gray-500 hover:text-brand-navy hover:bg-slate-50 rounded-lg transition-colors"
                            aria-label={`Email ${inq.name}`}
                          >
                            <Mail className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => handleDelete(inq._id)}
                            className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            aria-label="Delete lead"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <ChevronRight className="w-4 h-4 text-gray-300" aria-hidden />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((inq) => (
              <div
                key={inq._id}
                onClick={() => setSelectedId(inq._id)}
                className="bg-white border border-gray-200 rounded-xl p-4 cursor-pointer active:bg-slate-50"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-800 truncate">{inq.name}</p>
                    <p className="text-xs text-gray-500 truncate">{inq.email}</p>
                    {inq.phone && (
                      <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {inq.phone}
                      </p>
                    )}
                  </div>
                  <StatusSelect inquiry={inq} onChange={handleStatusChange} />
                </div>

                <ItemsList items={inq.items} />

                {inq.message && <p className="text-xs text-gray-500 mt-3 leading-relaxed">{inq.message}</p>}

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                  <span className="text-[11px] text-gray-400">{new Date(inq.createdAt).toLocaleDateString()}</span>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <a
                      href={`mailto:${inq.email}`}
                      className="p-2 text-gray-500 hover:text-brand-navy hover:bg-slate-50 rounded-lg transition-colors"
                      aria-label={`Email ${inq.name}`}
                    >
                      <Mail className="w-4 h-4" />
                    </a>
                    <button
                      onClick={() => handleDelete(inq._id)}
                      className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      aria-label="Delete lead"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <InquiryDetailDrawer
        inquiry={selected}
        onClose={() => setSelectedId(null)}
        onStatusChange={handleStatusChange}
        onDelete={handleDelete}
      />
    </div>
  );
}
