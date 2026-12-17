import BlogCard from '@/components/blog/BlogCard';

// A heading and a row of guide cards: "Buying guides for <collection>" on a collection
// page and "Buying guides" on a product page. `articles` comes from lib/blog.js. Renders
// nothing when there are no guides, so a page without any simply has no such block.
export default function GuidesRow({ articles, heading, id, className = 'mt-14' }) {
  if (!articles?.length) return null;

  return (
    <section className={className} aria-labelledby={id}>
      <h2 id={id} className="font-fraunces text-xl md:text-2xl font-black text-gray-900 mb-5">
        {heading}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {articles.map((article) => (
          <BlogCard key={article.slug} article={article} />
        ))}
      </div>
    </section>
  );
}
