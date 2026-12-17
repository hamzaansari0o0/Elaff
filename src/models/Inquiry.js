import mongoose from 'mongoose';
import LeadContextSchema from './leadContextSchema';

const InquiryItemSchema = new mongoose.Schema(
  {
    productTitle: { type: String, required: true },
    productSlug: { type: String, default: '' },
    quantity: { type: String, required: true },
  },
  { _id: false }
);

const InquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    // `phone` stays the human-readable number ("+86 182 1944 1950") so older rows and the
    // other forms keep working; the fields below are only set when the number was validated.
    phone: { type: String, default: '' },
    phoneE164: { type: String, default: '' },
    phoneCountry: { type: String, default: '' },
    phoneDialCode: { type: String, default: '' },
    message: { type: String, default: '' },
    items: { type: [InquiryItemSchema], required: true },
    // Which form the lead came from: home-drawer, cart, product, or '' for older rows.
    source: { type: String, default: '' },
    context: { type: LeadContextSchema, default: undefined },
    status: { type: String, enum: ['new', 'contacted', 'closed'], default: 'new' },
  },
  { timestamps: true }
);

export default mongoose.models.Inquiry || mongoose.model('Inquiry', InquirySchema);
