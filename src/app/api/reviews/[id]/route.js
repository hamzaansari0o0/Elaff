import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/auth';
import Review from '@/models/Review';
import { deleteCloudinaryImages } from '@/lib/cloudinary';

const STATUSES = ['pending', 'approved', 'rejected'];

// Admin-only: approve / reject, mark as verified customer, write or clear the owner's reply.
export async function PATCH(request, { params }) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  await connectDB();
  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  const update = {};
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    update.status = body.status;
  }
  if (body.verified !== undefined) update.verified = Boolean(body.verified);
  if (body.ownerReply !== undefined) {
    const text = String(body.ownerReply || '').trim().slice(0, 1000);
    update.ownerReply = text ? { text, repliedAt: new Date() } : { text: '' };
  }

  const review = await Review.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true }).lean();
  if (!review) return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  return NextResponse.json(review);
}

export async function DELETE(request, { params }) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  await connectDB();
  const { id } = await params;
  const review = await Review.findByIdAndDelete(id);
  if (!review) return NextResponse.json({ error: 'Review not found' }, { status: 404 });
  await deleteCloudinaryImages(review.images);
  return NextResponse.json({ success: true });
}
