import { NextResponse } from 'next/server';
import cloudinary from '@/lib/cloudinary';
import { REVIEW_IMAGE_FOLDER, sniffImageType } from '@/lib/reviews.mjs';

const MAX_BYTES = 4 * 1024 * 1024; // stays under the ~4.5MB serverless request-body cap
const WINDOW_MS = 60 * 60 * 1000;
const MAX_UPLOADS_PER_WINDOW = 12;

// Best-effort per-IP throttle. In-memory, so it resets on a cold start; the real guards are the
// size/type checks below and the fact that unused uploads never appear anywhere on the site.
const hits = new Map();
function throttled(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_UPLOADS_PER_WINDOW;
}

// Public: reviewers attach up to three photos before submitting. JPEG, PNG or WebP, 4MB max.
export async function POST(request) {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  if (throttled(ip)) {
    return NextResponse.json({ error: 'Too many uploads. Please try again later.' }, { status: 429 });
  }

  let file;
  try {
    file = (await request.formData()).get('file');
  } catch {
    return NextResponse.json({ error: 'Invalid upload.' }, { status: 400 });
  }
  if (!file || typeof file === 'string') {
    return NextResponse.json({ error: 'No photo received.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Photos can be up to 4MB each.' }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!sniffImageType(buffer)) {
    return NextResponse.json({ error: 'Only JPG, PNG or WebP photos are allowed.' }, { status: 415 });
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: REVIEW_IMAGE_FOLDER,
        resource_type: 'image',
        // Downscale on Cloudinary so a phone photo never ships to visitors at full size.
        transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
      },
      (error, uploaded) => (error ? reject(error) : resolve(uploaded))
    );
    stream.end(buffer);
  });

  return NextResponse.json({ url: result.secure_url });
}
