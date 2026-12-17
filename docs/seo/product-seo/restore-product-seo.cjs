// Puts the products back exactly as they were in before.json (the copy taken on 2026-11-08, before
// apply-product-seo.cjs ran). Dry run unless --apply is given.
//
//   node docs/seo/product-seo/restore-product-seo.cjs            dry run
//   node docs/seo/product-seo/restore-product-seo.cjs --apply    restore
//
// It restores title, category, short and full description, specifications and shipping rows, removes
// the faq field, and sets updatedAt back to its old value. Anything else edited since is left alone.
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');

const APPLY = process.argv.includes('--apply');
const before = require('./before.json');
const env = fs.readFileSync(path.join(__dirname, '../../../.env.local'), 'utf8');
const uri = (env.match(/^MONGODB_URI=(.*)$/m) || [])[1]?.trim().replace(/^["']|["']$/g, '');

(async () => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 20000 });
  const col = mongoose.connection.db.collection('products');
  for (const old of before) {
    const set = {
      title: old.title,
      category: old.category ?? '',
      shortDescription: old.shortDescription ?? '',
      fullDescription: old.fullDescription ?? '',
      specifications: old.specifications ?? [],
      shippingInfo: old.shippingInfo ?? [],
      updatedAt: new Date(old.updatedAt),
    };
    const update = { $set: set };
    if (!old.faq) update.$unset = { faq: '' };
    else set.faq = old.faq;
    console.log(`${APPLY ? 'restoring' : 'would restore'} ${old.slug}: ${JSON.stringify(old.title)}`);
    if (APPLY) await col.updateOne({ _id: new mongoose.Types.ObjectId(old._id) }, update);
  }
  console.log(APPLY ? '\nRestored.' : '\nDry run only. Add --apply to restore.');
  await mongoose.disconnect();
})().catch((e) => { console.log('ERROR:', e.message); process.exit(1); });
