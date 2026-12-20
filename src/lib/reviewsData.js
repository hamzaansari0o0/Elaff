import { connectDB } from '@/lib/mongodb';
import Review from '@/models/Review';
import { PAGE_SIZE, summarize, toPublicReview } from '@/lib/reviews.mjs';

const SORTS = {
  recent: { createdAt: -1 },
  highest: { rating: -1, createdAt: -1 },
  lowest: { rating: 1, createdAt: -1 },
};

// Approved reviews only. Summary always covers every approved review, even when a
// star filter narrows the list, so the headline number never changes with the filter.
export async function getPublicReviews({ page = 1, sort = 'recent', rating = 0 } = {}) {
  await connectDB();

  const grouped = await Review.aggregate([
    { $match: { status: 'approved' } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(grouped.map((g) => [g._id, g.count]));
  const summary = summarize(counts);

  const filter = { status: 'approved' };
  if (Number.isInteger(rating) && rating >= 1 && rating <= 5) filter.rating = rating;
  const matching = filter.rating ? counts[filter.rating] || 0 : summary.count;

  const totalPages = Math.max(1, Math.ceil(matching / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);

  const docs = await Review.find(filter)
    .sort(SORTS[sort] || SORTS.recent)
    .skip((safePage - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .lean();

  return {
    reviews: docs.map(toPublicReview),
    summary,
    page: safePage,
    totalPages,
    total: matching,
  };
}
