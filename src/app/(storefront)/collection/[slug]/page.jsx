// src/app/collection/[slug]/page.jsx
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCollectionBySlug, getProductsByCollection } from '@/lib/products';
import { articlesForCollection, safeGuides } from '@/lib/blog';
import GuidesRow from '@/components/blog/GuidesRow';
import RevealText from '@/components/ui/RevealText';
import RevealCard from '@/components/ui/RevealCard';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import { collectionBreadcrumbs } from '@/lib/breadcrumbs';
import { optimizedImage } from '@/lib/imageUrl';
import { collectionAnswer } from '@/lib/answerBlocks';
import { pageMetadata, metaDescription, collectionLd, breadcrumbLd, SITE_NAME } from '@/lib/seo';
import JsonLd from '@/components/seo/JsonLd';

// Refreshes each collection's cached page at most once a minute, same
// pattern as the About/home pages — without it, admin edits to a collection
// wouldn't show up until the next deploy.
export const revalidate = 60;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);

  if (!collection) {
    return { title: 'Collection Not Found' };
  }

  return pageMetadata({
    title: collection.title,
    description: metaDescription(
      collection.description,
      `Wholesale ${collection.title} from ${SITE_NAME}. Browse the range and send an inquiry for prices, minimum orders and lead times.`
    ),
    path: `/collection/${collection.slug}`,
    image: collection.image,
  });
}

export default async function CollectionPage({ params }) {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);

  if (!collection) {
    notFound();
  }

  const products = await getProductsByCollection(slug);
  const guides = safeGuides((articles) => articlesForCollection(articles, slug));

  return (
    <main className="bg-slate-50 min-h-screen py-10 font-sans">
      <JsonLd nodes={[collectionLd(collection, products), breadcrumbLd(collectionBreadcrumbs(collection))]} />
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <Breadcrumbs items={collectionBreadcrumbs(collection)} className="mb-4" />

        {/* Collection Banner */}
        <div className="bg-white rounded-2xl p-6 md:p-10 border border-gray-200 mb-8 shadow-sm">
          <span className="text-brand-cyan text-xs font-extrabold uppercase tracking-widest">Collection</span>
          <RevealText
            as="h1"
            trigger="load"
            className="text-3xl md:text-4xl font-black text-gray-900 uppercase mt-1 mb-3 block"
          >
            {collection.title}
          </RevealText>
          <p className="text-gray-600 text-sm max-w-2xl">{collection.description}</p>
          <p className="text-gray-700 text-sm max-w-2xl mt-3">{collectionAnswer(collection, products.length)}</p>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product, i) => (
            <RevealCard key={product.id} index={i}>
              <Link
                href={`/product/${product.slug}`}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col justify-between h-full"
              >
                <div>
                  <div className="aspect-square bg-gray-100 overflow-hidden">
                    <img
                      src={optimizedImage(product.images[0], 600)}
                      loading="lazy"
                      decoding="async"
                      alt={product.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-5">
                    <span className="text-[10px] font-extrabold text-brand-amber uppercase tracking-wider">
                      {product.sku}
                    </span>
                    <h3 className="text-lg font-extrabold text-gray-900 uppercase mt-1 mb-2">
                      {product.title}
                    </h3>
                    <p className="text-xs text-gray-500 line-clamp-2">
                      {product.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <span className="inline-block w-full text-center bg-slate-100 hover:bg-brand-cta hover:text-white text-gray-800 text-xs font-bold py-2.5 rounded-lg transition-colors uppercase tracking-wider">
                    View Details & Inquire
                  </span>
                </div>
              </Link>
            </RevealCard>
          ))}
        </div>

        {products.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 text-gray-500 text-sm">
            No products found in this collection.
          </div>
        )}

        {/* Buying guides that cover this collection: links in from the category page, and
            a reading path for buyers who want the specs before they inquire. */}
        <GuidesRow articles={guides} heading={`Buying guides for ${collection.title}`} id="collection-guides" />
      </div>
    </main>
  );
}