'use client';

import { useState } from 'react';
import { Copy, Check, MapPin, Monitor, Megaphone, ExternalLink } from 'lucide-react';
import { getCountryName } from '@/lib/phone.mjs';

// Building blocks shared by the lead detail drawers (Inquiries and Contact Messages).

const TRAFFIC_LABELS = { direct: 'Direct visit', internal: 'Internal navigation' };

export const fullDate = (value) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const titleCase = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

export function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard unavailable — ignore
        }
      }}
      className="p-1.5 text-gray-400 hover:text-brand-navy hover:bg-slate-100 rounded-md transition-colors shrink-0"
      aria-label={`Copy ${label}`}
    >
      {copied ? <Check className="w-3.5 h-3.5 text-brand-green" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

export function Section({ icon: Icon, title, children }) {
  return (
    <section className="py-5 border-b border-gray-100 last:border-b-0">
      <h4 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-3">
        <Icon className="w-3.5 h-3.5" /> {title}
      </h4>
      {children}
    </section>
  );
}

export function Row({ label, children, copy }) {
  if (children === undefined || children === null || children === '') return null;
  return (
    <div className="flex items-start gap-3 py-1.5">
      <dt className="w-28 shrink-0 text-xs text-gray-500 pt-0.5">{label}</dt>
      <dd className="flex-1 min-w-0 text-sm text-gray-900 break-words flex items-start gap-1">
        <span className="min-w-0 break-words">{children}</span>
        {copy && <CopyButton text={copy} label={label} />}
      </dd>
    </div>
  );
}

export const Missing = () => <span className="text-gray-400">Not recorded</span>;

export function UrlValue({ url }) {
  if (!url) return <Missing />;
  let label = url;
  try {
    const u = new URL(url);
    label = `${u.host}${u.pathname === '/' ? '' : u.pathname}${u.search}`;
  } catch {
    // keep raw
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-brand-navy hover:underline inline-flex items-center gap-1">
      <span className="break-all">{label}</span> <ExternalLink className="w-3 h-3 shrink-0" />
    </a>
  );
}


// "Lead source", "Location & network" and "Device" — the same for every kind of lead.
// `source` is the human label of the form it came from (e.g. "Home page form").
export function LeadContextSections({ context, source }) {
  const ctx = context || {};
  const hasContext = Boolean(context);
  const utm = ctx.utm && Object.keys(ctx.utm).length ? ctx.utm : null;
  const ipCountryName = ctx.ipCountry ? getCountryName(ctx.ipCountry) : '';
  const location = [ctx.ipCity, ipCountryName].filter(Boolean).join(', ');
  const traffic = ctx.trafficSource ? TRAFFIC_LABELS[ctx.trafficSource] || titleCase(ctx.trafficSource) : '';

  return (
    <>
      <Section icon={Megaphone} title="Lead source">
        <dl>
          <Row label="Submitted from">{source || <Missing />}</Row>
          <Row label="Page">{hasContext ? <UrlValue url={ctx.pageUrl} /> : <Missing />}</Row>
          <Row label="Came from">{hasContext ? traffic || <Missing /> : <Missing />}</Row>
          {ctx.referrer && <Row label="Referrer"><UrlValue url={ctx.referrer} /></Row>}
          {utm && Object.entries(utm).map(([k, v]) => <Row key={k} label={`UTM ${k}`}>{v}</Row>)}
        </dl>
      </Section>

      <Section icon={MapPin} title="Location & network">
        <dl>
          <Row label="Location">{location || <Missing />}</Row>
          <Row label="IP address" copy={ctx.ipAddress}>{ctx.ipAddress || <Missing />}</Row>
          <Row label="Timezone">{ctx.timezone || <Missing />}</Row>
          <Row label="Language">{ctx.language || <Missing />}</Row>
        </dl>
      </Section>

      <Section icon={Monitor} title="Device">
        <dl>
          <Row label="Device">{titleCase(ctx.device) || <Missing />}</Row>
          <Row label="Browser">{ctx.browser || <Missing />}</Row>
          <Row label="Operating system">{ctx.os || <Missing />}</Row>
          <Row label="Screen">{ctx.screen || <Missing />}</Row>
        </dl>
      </Section>
    </>
  );
}
