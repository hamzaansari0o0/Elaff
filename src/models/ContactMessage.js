import mongoose from 'mongoose';
import LeadContextSchema from './leadContextSchema';

const ContactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    // `phone` is the readable number; the fields below are set when it was validated
    // against a chosen country code (older messages only have `phone`, as typed).
    phone: { type: String, default: '' },
    phoneE164: { type: String, default: '' },
    phoneCountry: { type: String, default: '' },
    phoneDialCode: { type: String, default: '' },
    message: { type: String, required: true },
    // Page, device, location etc. collected at submit time (see lib/leadContext.mjs).
    context: { type: LeadContextSchema, default: undefined },
    status: { type: String, enum: ['new', 'read', 'closed'], default: 'new' },
  },
  { timestamps: true }
);

export default mongoose.models.ContactMessage || mongoose.model('ContactMessage', ContactMessageSchema);
