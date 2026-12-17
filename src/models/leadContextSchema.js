import mongoose from 'mongoose';

// Facts collected automatically when the lead submits (see lib/leadContext.mjs).
const LeadContextSchema = new mongoose.Schema(
  {
    ipAddress: { type: String, default: '' },
    ipCountry: { type: String, default: '' },
    ipCity: { type: String, default: '' },
    device: { type: String, default: '' },
    browser: { type: String, default: '' },
    os: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    language: { type: String, default: '' },
    timezone: { type: String, default: '' },
    screen: { type: String, default: '' },
    pageUrl: { type: String, default: '' },
    referrer: { type: String, default: '' },
    trafficSource: { type: String, default: '' },
    utm: { type: mongoose.Schema.Types.Mixed, default: undefined },
    visitorId: { type: String, default: '' },
  },
  { _id: false }
);

export default LeadContextSchema;
