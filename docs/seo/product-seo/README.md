# Product SEO, AEO and GEO: the 12 best-selling products (8 November 2026)

The copy of the products most orders come from was rewritten: title, category label, short description (the meta description), full description, specification table, shipping row and a FAQ for each. Price, tags, images, slug and status were not touched.

Rule followed: every fact comes from the product's own listing or from what the site already says about the company. General sentences (what IQF means, "keep frozen at -18 °C or colder") are common knowledge, not claims about a listing. Nothing was invented.

## What changed, product by product

| Product (slug) | Old title | New title | Category label |
|---|---|---|---|
| frozen-chicken-leg-quarter | Frozen Chicken Leg Quarter | Frozen Chicken Leg Quarter – Halal IQF Wholesale | Frozen Poultry |
| frozen-chicken-drum-stick | Frozen chicken Drum stick | Frozen Chicken Drumsticks – Grade A Wholesale | Frozen Poultry |
| frozen-chicken-breast-boneless | Frozen Chicken Breast - Boneless | Frozen Boneless Skinless Chicken Breast – Wholesale | Frozen Poultry |
| frozen-chicken-whole-grill | Frozen Chicken Whole Grill | Frozen Whole Chicken (Grill), 1200 g – Wholesale | Frozen Poultry |
| frozen-mozzarella-cheese-sherded | Frozen Mozzarella Cheese Sherded | Frozen Shredded Mozzarella Cheese – Wholesale | Frozen Cheese |
| fozen-mozzarella-cheese-block | Fozen Mozzarella Cheese Block | Frozen Mozzarella Cheese Block – Wholesale | Frozen Cheese |
| frozen-mangoes | Frozen Mangoes | Frozen Mango Pulp & IQF Mangoes – Wholesale | Frozen Fruit |
| frozen-strawberry | Frozen Strawberry | Frozen Strawberries 18–24 mm – Grade A Wholesale | Frozen Fruit |
| pomegranate | Pomegranate | Fresh Pomegranate, Grade A – Bulk Wholesale | Fresh Fruits |
| apples-fuji-juicey | Apples Fuji Juicey | Fresh Fuji Apples – Juicy Wholesale, 40 ft FCL | Fresh Fruits |
| fresh-red-grapes-global | Fresh Red Grapes Global | Fresh Red Grapes 24–28 mm – Grade A Wholesale | Fresh Fruits |
| fresh-sweet-mandarins-from-valencia-grade-a | Fresh Orange Sweet Navel , Grade A, | Fresh Sweet Oranges, Grade A – Bulk Wholesale | Fresh Fruits |

Each product also got a short description of 117 to 149 characters (it is the meta description), a description of 120 to 160 words in four short paragraphs (what the product is, storage, supply and terms, a link to the matching buying guide), a specification table from the listing's own facts, and 2 to 4 questions and answers (for example "Is the frozen chicken leg quarter halal certified?", "How many crates of red grapes fit in a 40 ft container?" and "Where can I buy frozen chicken leg quarters wholesale?").

## Code changes that came with it (apply to every product)

- **Buying guides block** on every product page: the guides that name the product first, then the guides for its collections (`articlesForProduct` in `src/lib/blog.js`). Collection pages use the same component (`GuidesRow`).
- **FAQ per product:** a new `faq` field on the product (model, product page and the Admin product form, "Questions & Answers (FAQ)" section). Questions are shown under the inquiry form and published as FAQ data, together with the ones built from MOQ, lead time, packaging and shipping.
- **FAQ questions use the short product name** ("minimum order for Frozen Chicken Leg Quarter", not the whole SEO title).
- **Articles are read once per server instance in production** instead of on every request (`getAllArticles`), and a read problem can never take a product or collection page down (`safeGuides`).
- `next.config.mjs` ships `content/blog` with `/product/*` and `/collection/*`; `blogTracing.test.mjs` guards it.

## Please confirm (these are gaps or conflicts in the original listings)

1. **Units are missing** in MOQ and lead time for the sweet oranges (MOQ "1000", lead time "14") and in MOQ for the chicken drumsticks, breast and whole chicken ("500-1000"). Answers show them as typed. Tell me the units (cartons? days?) and they can be fixed.
2. **Sweet oranges:** the old data named three different fruits (title "Navel", short description "Mandarins from Valencia", full description "Valencia orange"). The title now says only "Sweet Oranges", as agreed. The URL still contains "mandarins" (changing it needs a redirect).
3. **Orange loading figures disagreed** (84 boxes x 20 pallets = 1,680 against "1875 boxes per 40-foot container"). Only the pallet figure is published. If 1,875 is the figure for loose loading, say so and it will be added back.
4. **Red grape size:** the description said 24 to 26 mm, the category label and short description said 24, 26 and 28 mm. 24 to 28 mm is published.
5. **Brand names were left out** of the mozzarella copy (the listings named "Brazzale" on one and "Barilla ... 1784" on the other, which do not agree). Tell me if you are authorised to name a brand.
6. **Statements already in the listings and kept as they were:** "OEM packaging accepted" and "own brand accepted" (breast, whole chicken), "barcode" and "packaging on demand". Nothing new was added about private label.
7. **Missing facts that would make these pages stronger:** origin, variety, size or weight, packing weight, shelf life, certificates and container loads for most products. Send what you know and they are added to the specification table and the FAQ.
8. **Two slugs contain typos** (`fozen-mozzarella-cheese-block`, `frozen-mozzarella-cheese-sherded`). Fixing them needs a permanent redirect from the old address, the blog links updated and a deploy in the right order.

## Undo

`before.json` holds the 12 products exactly as they were. To put them back:

```
node docs/seo/product-seo/restore-product-seo.cjs            (dry run)
node docs/seo/product-seo/restore-product-seo.cjs --apply
```

To re-apply the copy (it skips a product that was edited in Admin after `before.json` was taken, so a newer edit is never overwritten):

```
node docs/seo/product-seo/apply-product-seo.cjs              (dry run)
node docs/seo/product-seo/apply-product-seo.cjs --apply
```

Both scripts read `MONGODB_URI` from `.env.local`.

## After the code is deployed

Ask Google to recrawl these pages (Search Console, URL Inspection, Request indexing; about 10 URLs a day): the 12 product pages under `https://elafftradingco.com/product/<slug>` listed above, then the collection pages `frozen-foods` and `fresh-fruits`.
