import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/auth';
import Review from '@/models/Review';

// Admin-only: every review with its private details (email, context), newest first.
export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  await connectDB();
  return NextResponse.json(await Review.find().sort({ createdAt: -1 }).lean());
}
