// Rewrites the SEO copy of the best-selling products: title, category label, short and full
// description, specifications, shipping rows and FAQ. Read README.md in this folder first.
//
//   node docs/seo/product-seo/apply-product-seo.cjs            dry run: prints the changes, writes nothing
//   node docs/seo/product-seo/apply-product-seo.cjs --apply    writes them to the database
//
// Only the fields set in PRODUCTS below are touched (price, tags, images, slug, status stay as they
// are). A product is skipped if it was edited after before.json was taken (its updatedAt no longer
// matches), so a newer edit made in Admin is never overwritten. restore-product-seo.cjs undoes it.
//
// Rule for the copy: every fact comes from the product's own listing or from what the site already
// says about the company. General sentences (what IQF means, how to store frozen food) are common
// knowledge, not claims about this listing. Nothing is invented.
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');

const APPLY = process.argv.includes('--apply');
const before = require('./before.json');

const env = fs.readFileSync(path.join(__dirname, '../../../.env.local'), 'utf8');
const uri = (env.match(/^MONGODB_URI=(.*)$/m) || [])[1]?.trim().replace(/^["']|["']$/g, '');

// ---- building blocks ---------------------------------------------------------------------------
const P = (html) => `<p style="margin:0 0 .75rem">${html}</p>`;
const A = (href, text) => `<a href="${href}" style="color:#0D9488;font-weight:600;text-decoration:underline">${text}</a>`;
const REGIONS =
  'We supply wholesalers, distributors and retailers across the Gulf, the UK, the USA and South Africa, and can deliver to other locations in compliance with local laws';
const TERMS = 'on EXW, FOB or CNF terms';
const INQUIRY = 'Send an inquiry with your quantity and destination port.';
const COLD = 'Keep the product frozen at -18 °C or colder from loading until it reaches your cold store';
const where = (item) => [
  `Where can I buy ${item} wholesale?`,
  `Elaff Trade Co. is a B2B trading company in Yiwu, China. We supply ${item} to wholesalers, distributors and retailers across the Gulf, the UK, the USA and South Africa, and we can deliver to other locations in compliance with local laws, on EXW, FOB or CNF terms. Send an inquiry with your quantity and destination port.`,
];
const CHICKEN_GUIDES = `For documents, packing and checks on arrival, read our ${A('/blog/frozen-chicken-leg-quarter-wholesale-guide', "frozen chicken buyer's guide")} and our guide to ${A('/blog/ship-frozen-food-internationally', 'shipping frozen food internationally')}.`;
const FRUIT_GUIDE = `Read our guide to ${A('/blog/buying-fresh-fruit-in-bulk', 'buying fresh fruit in bulk')} for size, grade, packing, season and checks on arrival.`;
const MOZZARELLA_GUIDE = `Not sure whether shredded or block mozzarella suits you? Read our guide to ${A('/blog/wholesale-mozzarella-shredded-vs-block', 'shredded and block mozzarella for bulk buyers')}.`;

// ---- the copy ----------------------------------------------------------------------------------
// specifications / shippingInfo / faq are [label, value] / [question, answer] pairs.
const PRODUCTS = {
  'frozen-chicken-leg-quarter': {
    title: 'Frozen Chicken Leg Quarter – Halal IQF Wholesale',
    category: 'Frozen Poultry',
    shortDescription:
      'Halal-certified IQF frozen chicken leg quarters in bulk packaging. Minimum order 800 to 1,000 cartons. Wholesale on EXW, FOB or CNF terms.',
    fullDescription: [
      P('Frozen chicken leg quarter is the chicken thigh and drumstick still joined, sold frozen in bulk. This listing is IQF (individually quick frozen), packed in bulk packaging, inspected and halal certified, for wholesalers, distributors and retailers.'),
      P(`IQF pieces freeze separately, so they do not stick together and you can take out only the quantity you need. ${COLD}.`),
      P(`The minimum order is 800 to 1,000 cartons. ${REGIONS}, ${TERMS}. ${INQUIRY}`),
      P(`Read our buyer's guide to ${A('/blog/frozen-chicken-leg-quarter-wholesale-guide', 'frozen chicken leg quarter wholesale')} for cut, piece weight, halal checks, packing and paperwork.`),
    ].join(''),
    specifications: [
      ['Freezing', 'IQF (individually quick frozen)'],
      ['Certification', 'Halal certified, inspected'],
      ['Packaging', 'Bulk packaging'],
    ],
    faq: [
      ['Is the frozen chicken leg quarter halal certified?', 'Yes. This listing is inspected and halal certified. Ask for the current certificate when you send your inquiry. For export orders we also offer Halal and HACCP certification support.'],
      ['What does IQF mean for chicken leg quarters?', 'IQF means individually quick frozen. Each piece is frozen separately, so the pieces do not stick together and you can take out only the number you need.'],
      where('frozen chicken leg quarters'),
    ],
  },

  'frozen-chicken-drum-stick': {
    title: 'Frozen Chicken Drumsticks – Grade A Wholesale',
    category: 'Frozen Poultry',
    shortDescription: 'Premium A grade frozen chicken drumsticks with a one-year shelf life. Shipped worldwide in 40 ft FCL on FOB, CNF or CIF terms.',
    fullDescription: [
      P('Frozen chicken drumsticks are the lower part of the chicken leg, sold frozen in bulk. This listing is premium A grade with a shelf life of one year, supplied to wholesalers, distributors and retailers.'),
      P(`${COLD}, and check the production date and the remaining shelf life when the shipment arrives.`),
      P(`Shipping is by 40 ft FCL on FOB, CNF or CIF terms, worldwide. ${REGIONS}. ${INQUIRY}`),
      P(CHICKEN_GUIDES),
    ].join(''),
    specifications: [
      ['Grade', 'A grade, premium quality'],
      ['Shelf life', '1 year'],
      ['Container', '40 ft FCL'],
    ],
    shippingInfo: [['FOB, CNF, CIF – 40 ft FCL', 'Worldwide']],
    faq: [
      ['What shelf life do frozen chicken drumsticks have?', 'This listing has a shelf life of one year. Check the production date and the remaining shelf life when the shipment arrives.'],
      ['How are the frozen chicken drumsticks shipped?', 'They ship by 40 ft FCL on FOB, CNF or CIF terms, worldwide. Keep the product at -18 °C or colder from loading until it reaches your cold store.'],
      where('frozen chicken drumsticks'),
    ],
  },

  'frozen-chicken-breast-boneless': {
    title: 'Frozen Boneless Skinless Chicken Breast – Wholesale',
    category: 'Frozen Poultry',
    shortDescription: 'Premium A grade boneless, skinless frozen chicken breast with barcode packaging. Wholesale supply for distributors and retailers.',
    fullDescription: [
      P('Frozen boneless, skinless chicken breast is the breast meat of the chicken with the bone and skin removed, sold frozen in bulk. This listing is premium A grade, with a barcode on the pack and OEM packaging accepted, for wholesalers, distributors and retailers.'),
      P(`${COLD}, and do not refreeze product that has thawed.`),
      P(`${REGIONS}, ${TERMS}. ${INQUIRY}`),
      P(CHICKEN_GUIDES),
    ].join(''),
    specifications: [
      ['Cut', 'Boneless and skinless'],
      ['Grade', 'A grade, premium quality'],
      ['Labelling', 'Barcode; OEM packaging accepted'],
    ],
    faq: [
      ['Is the chicken breast boneless and skinless?', 'Yes. This listing is boneless and skinless frozen chicken breast, premium A grade.'],
      ['How should frozen chicken breast be stored?', 'Keep it frozen at -18 °C or colder from loading until it reaches your cold store, and do not refreeze product that has thawed.'],
      where('frozen boneless chicken breast'),
    ],
  },

  'frozen-chicken-whole-grill': {
    title: 'Frozen Whole Chicken (Grill), 1200 g – Wholesale',
    category: 'Frozen Poultry',
    shortDescription: 'Premium A grade frozen whole chicken (grill), 1200 g per packet, with barcode and production and expiry dates. Wholesale supply.',
    fullDescription: [
      P('Frozen whole chicken (grill) is a whole chicken sold frozen, here packed at 1200 g per packet. This listing is premium A grade, with a barcode and production and expiry dates on the pack, for wholesalers, distributors and retailers.'),
      P(`${COLD}, and do not refreeze product that has thawed.`),
      P(`${REGIONS}, ${TERMS}. ${INQUIRY}`),
      P(CHICKEN_GUIDES),
    ].join(''),
    specifications: [
      ['Pack weight', '1200 g per packet'],
      ['Grade', 'A grade, premium quality'],
      ['Labelling', 'Barcode, production date and expiry date; OEM packaging and own brand accepted'],
    ],
    faq: [
      ['What is the pack size of the frozen whole chicken?', 'This listing is packed at 1200 g per packet, with a barcode and production and expiry dates on the pack.'],
      where('frozen whole chicken'),
    ],
  },

  'frozen-mozzarella-cheese-sherded': {
    title: 'Frozen Shredded Mozzarella Cheese – Wholesale',
    category: 'Frozen Cheese',
    shortDescription: 'Frozen shredded mozzarella cheese in bulk for wholesalers, distributors and retailers. Minimum order 500 to 800 cartons; EXW, FOB or CNF terms.',
    fullDescription: [
      P('Shredded mozzarella is mozzarella cheese cut into strands that spread and melt easily on pizza, pasta bakes and similar dishes, sold frozen in bulk. This listing is frozen shredded mozzarella cheese for wholesalers, distributors and retailers.'),
      P('Keep the cheese frozen until you need it, and thaw it in a refrigerator before use.'),
      P(`The minimum order is 500 to 800 cartons. ${REGIONS}, ${TERMS}. ${INQUIRY}`),
      P(MOZZARELLA_GUIDE),
    ].join(''),
    specifications: [
      ['Product', 'Mozzarella cheese'],
      ['Form', 'Shredded, frozen'],
    ],
    faq: [
      ['What is the difference between shredded and block mozzarella?', 'Shredded mozzarella is ready to scatter on pizza and other dishes, while block mozzarella is sliced or grated by the buyer. Our guide to shredded and block mozzarella explains how to choose between them.'],
      where('frozen mozzarella cheese'),
    ],
  },

  'fozen-mozzarella-cheese-block': {
    title: 'Frozen Mozzarella Cheese Block – Wholesale',
    category: 'Frozen Cheese',
    shortDescription: 'Premium frozen mozzarella cheese blocks in bulk for wholesalers and distributors. Minimum order 200 to 500 cartons; packaging on request.',
    fullDescription: [
      P('Mozzarella block is mozzarella cheese sold as a solid block that the buyer slices, cuts or grates, here supplied frozen in bulk. This listing is premium quality frozen mozzarella cheese block for wholesalers, distributors and retailers, and packaging on demand is also accepted.'),
      P('Keep the cheese frozen until you need it, and thaw it in a refrigerator before use.'),
      P(`The minimum order is 200 to 500 cartons. ${REGIONS}, ${TERMS}. ${INQUIRY}`),
      P(MOZZARELLA_GUIDE),
    ].join(''),
    specifications: [
      ['Product', 'Mozzarella cheese'],
      ['Form', 'Block, frozen'],
      ['Packaging', 'Packaging on demand accepted'],
    ],
    faq: [
      ['Can the mozzarella block be packed to my requirements?', 'The listing states that packaging on demand is accepted. Tell us your packing requirements when you send an inquiry.'],
      where('frozen mozzarella cheese blocks'),
    ],
  },

  'frozen-mangoes': {
    title: 'Frozen Mango Pulp & IQF Mangoes – Wholesale',
    category: 'Frozen Fruit',
    shortDescription: 'Premium A grade frozen mango pulp and IQF mangoes, sweet and juicy, in bulk IQF packaging with barcoded cartons. Minimum order 500 to 1,000 cartons.',
    fullDescription: [
      P('Frozen mango is ripe mango frozen so it can be stored and shipped all year: as pulp for juices, smoothies and desserts, or as IQF pieces for bakery and retail packs. This listing is premium A grade, sweet and juicy mango pulp in bulk IQF packaging.'),
      P(`It can be packed in your own packets and in cartons with barcodes, and it ships by full container load (FCL). ${COLD}.`),
      P(`The minimum order is 500 to 1,000 cartons. ${REGIONS}, ${TERMS}. ${INQUIRY}`),
      P(`Read our guide to ${A('/blog/frozen-mango-pulp-wholesale', 'frozen mango pulp wholesale')} for specifications, packing and uses.`),
    ].join(''),
    specifications: [
      ['Product', 'Mango pulp, sweet and juicy'],
      ['Grade', 'Premium A grade'],
      ['Packaging', 'Bulk IQF packaging; your own packets and cartons with barcodes'],
      ['Delivery', 'Full container load (FCL)'],
    ],
    faq: [
      ['What is the difference between mango pulp and IQF mango?', 'Mango pulp is puréed mango, used for juices, smoothies and desserts. IQF mango is frozen as separate pieces. This listing mentions both pulp and bulk IQF packaging, so tell us the form you need when you send an inquiry.'],
      where('frozen mango pulp'),
    ],
  },

  'frozen-strawberry': {
    title: 'Frozen Strawberries 18–24 mm – Grade A Wholesale',
    category: 'Frozen Fruit',
    shortDescription: 'Premium A grade frozen strawberries, 18 to 24 mm, from newly harvested fruit, supplied in bulk quantities to wholesalers and distributors.',
    fullDescription: [
      P('Frozen strawberries are whole strawberries frozen soon after picking, so they can be stored and shipped all year. This listing is premium A grade, 18 to 24 mm, from newly harvested fruit, supplied in bulk quantities.'),
      P(`Buyers use frozen strawberries for smoothies, desserts, bakery, jam and ice cream. ${COLD}.`),
      P(`${REGIONS}, ${TERMS}. Send an inquiry with your quantity and destination port for the minimum order and a quote.`),
      P(`Read our guide to ${A('/blog/frozen-strawberry-wholesale', 'frozen strawberry wholesale')} for what importers should know before they order.`),
    ].join(''),
    specifications: [
      ['Size', '18 to 24 mm'],
      ['Grade', 'Premium A grade'],
      ['Harvest', 'Newly harvested fruit'],
    ],
    faq: [
      ['What size are the frozen strawberries?', 'This listing is 18 to 24 mm, premium A grade, from newly harvested fruit.'],
      where('frozen strawberries'),
    ],
  },

  'pomegranate': {
    title: 'Fresh Pomegranate, Grade A – Bulk Wholesale',
    category: 'Fresh Fruits',
    shortDescription: 'Fresh premium A grade pomegranates in bulk packaging for wholesalers and importers. Minimum order 300 to 500 cartons.',
    fullDescription: [
      P('Pomegranate is a round fruit with a leathery skin and juicy seeds called arils, sold fresh by the carton to importers, wholesalers and retailers. This listing is fresh premium A grade pomegranate in bulk packaging.'),
      P('Fresh fruit is normally shipped in refrigerated containers and should be kept cool after arrival. Ask for the variety, the size grade and the loading plan when you send an inquiry.'),
      P(`The minimum order is 300 to 500 cartons. ${REGIONS}, ${TERMS}. ${INQUIRY}`),
      P(FRUIT_GUIDE),
    ].join(''),
    specifications: [
      ['Grade', 'Premium A grade'],
      ['Packaging', 'Bulk packaging'],
    ],
    faq: [
      ['How is fresh pomegranate shipped?', 'Fresh fruit is normally shipped in refrigerated containers. Our guide to buying fresh fruit in bulk explains loading, storage and checks on arrival. Send an inquiry with your destination port for the shipping plan.'],
      where('fresh pomegranate'),
    ],
  },

  'apples-fuji-juicey': {
    title: 'Fresh Fuji Apples – Juicy Wholesale, 40 ft FCL',
    category: 'Fresh Fruits',
    shortDescription: 'Juicy fresh Fuji apples, 150 pieces per carton, more than 1,280 cartons in one 40 ft container. Minimum order: one 40 ft FCL.',
    fullDescription: [
      P('Fuji apples are a sweet, crisp and juicy apple variety popular worldwide, sold fresh in bulk to importers, wholesalers and retailers. This listing is juicy Fuji apples packed 150 pieces per carton, with more than 1,280 cartons in one 40 ft container.'),
      P('The listing also mentions packing in plastic crates. Fresh fruit is normally shipped in refrigerated containers and should be kept cool after arrival.'),
      P(`The minimum order is one full 40 ft container (FCL). ${REGIONS}, ${TERMS}. ${INQUIRY}`),
      P(FRUIT_GUIDE),
    ].join(''),
    specifications: [
      ['Variety', 'Fuji'],
      ['Packaging', 'Plastic crate; 150 pieces per carton'],
      ['Container loading', 'More than 1,280 cartons per 40 ft FCL'],
    ],
    faq: [
      ['How many cartons of Fuji apples fit in one 40 ft container?', 'More than 1,280 cartons fit in one 40 ft FCL, packed 150 pieces per carton.'],
      where('fresh Fuji apples'),
    ],
  },

  'fresh-red-grapes-global': {
    title: 'Fresh Red Grapes 24–28 mm – Grade A Wholesale',
    category: 'Fresh Fruits',
    shortDescription: 'Fresh A grade red grapes, 24 to 28 mm, freshly harvested in season, in 6.5 kg plastic crates. 3,024 crates per 40 ft container; CIF and CNF accepted.',
    fullDescription: [
      P('Red grapes are sold fresh by berry size, packed in crates for export. This listing is A grade red grapes, 24 to 28 mm, freshly harvested in season and packed in 6.5 kg plastic crates, with 3,024 crates in one 40 ft container.'),
      P('Fresh fruit is normally shipped in refrigerated containers and should be kept cool after arrival. Confirm the variety, the harvest period and the loading plan when you send an inquiry.'),
      P(`The minimum order is one full 40 ft container (FCL), and CIF and CNF terms are accepted. ${REGIONS}. ${INQUIRY}`),
      P(FRUIT_GUIDE),
    ].join(''),
    specifications: [
      ['Size', '24 to 28 mm'],
      ['Packaging', '6.5 kg plastic crate'],
      ['Container loading', '3,024 crates per 40 ft FCL'],
    ],
    shippingInfo: [['Trade terms', 'CIF and CNF accepted']],
    faq: [
      ['How many crates of red grapes fit in a 40 ft container?', 'One 40 ft FCL holds 3,024 plastic crates of 6.5 kg.'],
      ['What size are the red grapes?', 'This listing is A grade, 24 to 28 mm, freshly harvested in season.'],
      where('fresh red grapes'),
    ],
  },

  'fresh-sweet-mandarins-from-valencia-grade-a': {
    title: 'Fresh Sweet Oranges, Grade A – Bulk Wholesale',
    category: 'Fresh Fruits',
    shortDescription: 'Grade A fresh sweet oranges in open 14 kg cartons, 40 to 113 fruits per box, supplied May to August. FOB Qingdao, CIF and CNF supported.',
    fullDescription: [
      P('Sweet oranges are a juicy citrus fruit sold fresh by the carton to importers, wholesalers and retailers. This listing is Grade A fresh sweet oranges in open 14 kg cartons, supplied from May to August, with counts from 40 to 113 fruits per box.'),
      P('The listing gives an average fruit weight of about 150 g, a sugar level (Brix) of about 9% to 14% and an acidity of about 0.9% to 1.2%. Confirm these figures with a sample before you order.'),
      P(`Cartons are loaded 84 boxes per pallet and 20 pallets per 40 ft container, FOB Qingdao, with CIF and CNF supported. ${REGIONS}. ${INQUIRY}`),
      P(FRUIT_GUIDE),
    ].join(''),
    specifications: [
      ['Size', '40 to 113 fruits per box (40, 48, 56, 64, 72, 80, 88, 100, 113)'],
      ['Packaging', 'Open carton, 14 kg'],
      ['Supply season', 'May to August'],
      ['Fruit weight', 'About 150 g'],
      ['Sugar content (Brix)', 'About 9% to 14%'],
      ['Acidity', 'About 0.9% to 1.2%'],
      ['Vitamin C', 'About 40 mg per 100 g'],
      ['Juice rate', '45%'],
      ['Edible portion', 'Up to 70%'],
      ['Container loading', '84 boxes per pallet, 20 pallets per 40 ft container'],
    ],
    shippingInfo: [['FCL 40 ft - RH, 40 days storage container', 'FOB Qingdao; CIF and CNF supported']],
    faq: [
      ['What sizes do the sweet oranges come in?', 'Sizes run from 40 to 113 fruits per box (40, 48, 56, 64, 72, 80, 88, 100 and 113), packed in open 14 kg cartons. A lower count means bigger fruit.'],
      ['When are the sweet oranges supplied?', 'The listing gives a supply window of May to August. Ask which harvest your quote is for.'],
      ['How many boxes of sweet oranges fit in a 40 ft container?', 'The listing loads 84 boxes per pallet and 20 pallets per 40 ft container.'],
      where('fresh sweet oranges'),
    ],
  },
};

// ---- checks before anything is written ---------------------------------------------------------
function validate(slug, c) {
  const problems = [];
  if (c.title.length > 60) problems.push(`title is ${c.title.length} characters`);
  if (c.shortDescription.length > 155) problems.push(`short description is ${c.shortDescription.length} characters (limit 155)`);
  if (/guarantee|best price|cheapest|lowest price/i.test(JSON.stringify(c))) problems.push('contains a claim that cannot be backed up');
  if (/<script|onerror=|javascript:/i.test(c.fullDescription)) problems.push('unsafe HTML');
  for (const [question, answer] of c.faq) {
    if (!question.trim().endsWith('?')) problems.push(`FAQ "${question}" is not a question`);
    if (/[<*`#]|\]\(/.test(`${question} ${answer}`)) problems.push(`markup in FAQ "${question}"`);
  }
  if (new Set(c.faq.map(([q]) => q.toLowerCase())).size !== c.faq.length) problems.push('repeated FAQ question');
  return problems;
}

const rows = (pairs) => (pairs || []).map(([label, value]) => ({ label, value }));
const words = (html) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

(async () => {
  let bad = 0;
  for (const [slug, c] of Object.entries(PRODUCTS)) {
    const problems = validate(slug, c);
    if (!before.find((d) => d.slug === slug)) problems.push('not in before.json');
    if (problems.length) { bad++; console.log(`PROBLEM ${slug}: ${problems.join('; ')}`); }
  }
  if (bad) { console.log('Fix the problems above first; nothing was written.'); process.exit(1); }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 20000 });
  const col = mongoose.connection.db.collection('products');

  for (const [slug, c] of Object.entries(PRODUCTS)) {
    const old = before.find((d) => d.slug === slug);
    console.log(`\n=== ${slug}\n  title:    ${JSON.stringify(old.title)}\n        ->  ${JSON.stringify(c.title)} (${c.title.length})`);
    console.log(`  category: ${JSON.stringify(old.category)} -> ${JSON.stringify(c.category)}`);
    console.log(`  short:    ${JSON.stringify(old.shortDescription)}\n        ->  ${JSON.stringify(c.shortDescription)} (${c.shortDescription.length})`);
    console.log(`  full:     ${words(old.fullDescription || '')} words -> ${words(c.fullDescription)} words | specs ${(old.specifications || []).length} -> ${c.specifications.length} | shipping rows ${(old.shippingInfo || []).length} -> ${c.shippingInfo ? c.shippingInfo.length : 'unchanged'} | FAQ ${(old.faq || []).length} -> ${c.faq.length}`);
    if (!APPLY) continue;

    const set = {
      title: c.title,
      category: c.category,
      shortDescription: c.shortDescription,
      fullDescription: c.fullDescription,
      specifications: rows(c.specifications),
      faq: c.faq.map(([question, answer]) => ({ question, answer })),
      updatedAt: new Date(),
    };
    if (c.shippingInfo) set.shippingInfo = rows(c.shippingInfo);
    const res = await col.updateOne({ _id: new mongoose.Types.ObjectId(old._id), updatedAt: new Date(old.updatedAt) }, { $set: set });
    console.log(res.matchedCount === 1 ? '  WRITTEN' : '  SKIPPED: edited since before.json was taken (updatedAt differs). Nothing changed for this product.');
  }
  console.log(APPLY ? '\nDone.' : '\nDry run only: nothing was written. Add --apply to write.');
  await mongoose.disconnect();
})().catch((e) => { console.log('ERROR:', e.message); process.exit(1); });
