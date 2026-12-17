'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { getCountryOptions, validatePhone } from '@/lib/phone.mjs';

const THEMES = {
  dark: {
    r: 'rounded-xl',
    rl: 'rounded-l-xl',
    py: 'py-3',
    box: 'border-white/15 bg-white/[0.04] focus-within:border-brand-cta',
    boxError: 'border-red-400/60 bg-red-500/[0.04]',
    input: 'text-white placeholder-white/30',
    trigger: 'text-white hover:bg-white/[0.06]',
    divider: 'bg-white/15',
    muted: 'text-white/40',
    panel: 'bg-[#0f1520] border-white/15 shadow-2xl shadow-black/60',
    search: 'bg-white/[0.05] border-white/10 text-white placeholder-white/30',
    option: 'text-white/80 hover:bg-white/[0.07]',
    optionActive: 'bg-brand-cta/15 text-white',
    error: 'text-red-400',
    ok: 'text-emerald-400',
  },
  light: {
    r: 'rounded-lg',
    rl: 'rounded-l-lg',
    py: 'py-2.5',
    box: 'border-gray-300 bg-white focus-within:border-brand-navy',
    boxError: 'border-red-400 bg-red-50/40',
    input: 'text-gray-900 placeholder-gray-400',
    trigger: 'text-gray-800 hover:bg-slate-50',
    divider: 'bg-gray-200',
    muted: 'text-gray-400',
    panel: 'bg-white border-gray-200 shadow-xl',
    search: 'bg-slate-50 border-gray-200 text-gray-900 placeholder-gray-400',
    option: 'text-gray-700 hover:bg-slate-50',
    optionActive: 'bg-teal-50 text-gray-900',
    error: 'text-red-600',
    ok: 'text-brand-green',
  },
};

// Phone input with a searchable country-code picker. Controlled: the parent owns
// `country` (ISO code) and `value` (national number as typed). Validation runs on
// blur and whenever the parent passes `showError` after a failed submit.
export default function PhoneField({
  country,
  onCountryChange,
  value,
  onChange,
  required = false,
  showError = false,
  theme = 'dark',
  name = 'phone',
}) {
  const t = THEMES[theme] || THEMES.dark;
  const options = useMemo(() => getCountryOptions(), []);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [touched, setTouched] = useState(false);
  const rootRef = useRef(null);
  const searchRef = useRef(null);
  const listId = useId();

  const selected = options.find((o) => o.iso === country);

  const result = useMemo(() => {
    if (!value.trim()) return required ? { ok: false, error: 'Please enter your phone number.' } : null;
    return validatePhone(country, value);
  }, [country, value, required]);

  const visibleError = (touched || showError) && result && !result.ok ? result.error : '';
  const isValid = result?.ok && value.trim();

  useEffect(() => {
    if (!open) return undefined;
    searchRef.current?.focus();
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, '');
    if (!q) return options;
    return options.filter(
      (o) => o.name.toLowerCase().includes(q) || o.iso.toLowerCase() === q || o.dial.slice(1).startsWith(q)
    );
  }, [options, query]);

  function pick(iso) {
    onCountryChange(iso);
    setOpen(false);
    setQuery('');
  }

  return (
    <div ref={rootRef} className="relative">
      <div
        className={`flex items-stretch ${t.r} border transition-colors ${visibleError ? t.boxError : t.box}`}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={selected ? `Country code ${selected.name} ${selected.dial}` : 'Choose country code'}
          className={`flex items-center gap-1.5 pl-3.5 pr-2.5 ${t.rl} text-sm font-semibold transition-colors shrink-0 ${t.trigger}`}
        >
          <span className="tabular-nums">{selected ? `${selected.iso} ${selected.dial}` : 'Code'}</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${t.muted} ${open ? 'rotate-180' : ''}`} />
        </button>
        <span className={`w-px my-2.5 ${t.divider}`} aria-hidden />
        <input
          type="tel"
          name={name}
          inputMode="tel"
          autoComplete="tel-national"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d\s().\-]/g, ''))}
          onBlur={() => setTouched(true)}
          aria-invalid={Boolean(visibleError)}
          className={`min-w-0 flex-1 bg-transparent px-3 ${t.py} text-sm outline-none ${t.input}`}
          placeholder="Phone number"
        />
      </div>

      {open && (
        <div className={`absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl border overflow-hidden ${t.panel}`}>
          <div className="p-2">
            <div className="relative">
              <Search className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${t.muted}`} />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country or code"
                className={`w-full rounded-lg border pl-8 pr-2.5 py-2 text-xs outline-none ${t.search}`}
              />
            </div>
          </div>
          <ul id={listId} role="listbox" className="max-h-56 overflow-y-auto pb-1.5">
            {filtered.length === 0 && <li className={`px-3.5 py-3 text-xs ${t.muted}`}>No country found</li>}
            {filtered.map((o) => (
              <li key={o.iso} role="option" aria-selected={o.iso === country}>
                <button
                  type="button"
                  onClick={() => pick(o.iso)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-xs transition-colors ${
                    o.iso === country ? t.optionActive : t.option
                  }`}
                >
                  <span className="flex-1 truncate">{o.name}</span>
                  <span className={`tabular-nums ${t.muted}`}>{o.dial}</span>
                  {o.iso === country && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {visibleError ? (
        <p className={`mt-1.5 text-[11px] font-semibold ${t.error}`} role="alert">
          {visibleError}
        </p>
      ) : isValid ? (
        <p className={`mt-1.5 text-[11px] font-semibold flex items-center gap-1 ${t.ok}`}>
          <Check className="w-3 h-3" /> {result.international}
        </p>
      ) : null}
    </div>
  );
}
