import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Review from '@/models/Review';
import { sendMail } from '@/lib/mailer';
import { validateReviewInput } from '@/lib/reviews.mjs';
import { buildLeadContext } from '@/lib/leadContext.mjs';
import { getPublicReviews } from '@/lib/reviewsData';

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const MAX_PER_IP_PER_DAY = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

// Public: approved reviews, one page at a time (10 per page).
export async function GET(request) {
  const params = request.nextUrl.searchParams;
  const data = await getPublicReviews({
    page: Number(params.get('page')) || 1,
    sort: params.get('sort') || 'recent',
    rating: Number(params.get('rating')) || 0,
  });
  return NextResponse.json(data);
}

// Public: anyone can submit a review. It is saved as "pending" and only appears on the
// site once an admin approves it.
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const result = validateReviewInput(body, { cloudName: process.env.CLOUDINARY_CLOUD_NAME });
  // Bots that fill the hidden field get the same "thanks" as everyone else, but nothing is saved.
  if (result.spam) return NextResponse.json({ ok: true }, { status: 201 });
  if (!result.ok) return NextResponse.json({ error: result.error, field: result.field }, { status: 400 });

  await connectDB();
  const context = buildLeadContext(request.headers, body.client);
  const since = new Date(Date.now() - DAY_MS);

  if (context.ipAddress) {
    const fromIp = await Review.countDocuments({ 'context.ipAddress': context.ipAddress, createdAt: { $gte: since } });
    if (fromIp >= MAX_PER_IP_PER_DAY) {
      return NextResponse.json({ error: 'You have submitted several reviews today. Please try again tomorrow.' }, { status: 429 });
    }
  }
  const duplicate = await Review.exists({ email: result.data.email, createdAt: { $gte: since } });
  if (duplicate) {
    return NextResponse.json({ error: 'We already received a review from this email today. Thank you!' }, { status: 429 });
  }

  const review = await Review.create({ ...result.data, context });

  const notifyTo = process.env.INQUIRY_NOTIFY_EMAIL;
  if (notifyTo) {
    const adminUrl = new URL('/admin/reviews', request.nextUrl.origin).toString();
    try {
      await sendMail({
        to: notifyTo,
        subject: `New ${review.rating}-star review awaiting approval — Elaff Trade Co.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;"><p style="font-size:15px;"><b>${esc(review.name)}</b> left a <b>${review.rating}/5</b> review.</p><p style="font-size:13px;color:#334155;white-space:pre-line;">${esc(review.comment)}</p><p><a href="${adminUrl}" style="color:#0D9488;font-weight:bold;">Review it in the admin panel</a></p></div>`,
        text: `${review.name} left a ${review.rating}/5 review awaiting approval.\n\n${review.comment}\n\n${adminUrl}`,
        replyTo: review.email,
      });
    } catch (err) {
      console.error('Failed to send review notification email:', err);
    }
  }

  return NextResponse.json({ ok: true, id: String(review._id) }, { status: 201 });
}
