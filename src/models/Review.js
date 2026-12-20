import mongoose from 'mongoose';
import LeadContextSchema from './leadContextSchema';

// A customer review. Nothing is shown on the storefront until an admin approves it
// (`status: 'approved'`); email and context are private and never leave the admin API.
const ReviewSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    company: { type: String, default: '', trim: true },
    country: { type: String, default: '' }, // ISO 3166-1 alpha-2, optional
    email: { type: String, required: true, trim: true, lowercase: true }, // private: spam control + admin follow-up
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: '', trim: true },
    comment: { type: String, required: true, trim: true },
    images: { type: [String], default: [] },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    // Set by an admin only, after confirming the reviewer really did business with us.
    verified: { type: Boolean, default: false },
    ownerReply: {
      text: { type: String, default: '' },
      repliedAt: { type: Date },
    },
    context: { type: LeadContextSchema, default: undefined },
  },
  { timestamps: true }
);

ReviewSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Review || mongoose.model('Review', ReviewSchema);
