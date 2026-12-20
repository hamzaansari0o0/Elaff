import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Review from '@/models/Review';

// Public: lets a visitor's browser check whether the reviews it submitted are still awaiting
// approval. Returns only { id: status } — never any review content — for up to 5 ids.
export async function GET(request) {
  const ids = (request.nextUrl.searchParams.get('ids') || '')
    .split(',')
    .filter((id) => /^[a-f0-9]{24}$/i.test(id))
    .slice(0, 5);
  if (ids.length === 0) return NextResponse.json({});

  await connectDB();
  const rows = await Review.find({ _id: { $in: ids } }, { status: 1 }).lean();
  return NextResponse.json(Object.fromEntries(rows.map((r) => [String(r._id), r.status])));
}
