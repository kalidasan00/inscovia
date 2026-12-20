// app/blog/blog-client.jsx - BLOG LIST PAGE
"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Footer from '../../components/Footer';
import { Calendar, Clock, Eye, X } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

// Soft tints for posts that have no featured image
const COVER_TINTS = [
  'bg-blue-100 text-blue-900',
  'bg-emerald-100 text-emerald-900',
  'bg-amber-100 text-amber-900',
  'bg-sky-100 text-sky-900',
  'bg-rose-100 text-rose-900',
];

function tintFor(text = '') {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return COVER_TINTS[hash % COVER_TINTS.length];
}

// EXAM_COACHING -> "Exam Coaching"
const formatCategory = (cat) =>
  cat ? cat.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) : '';

const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4';
const focusRingSm =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

function Cover({ blog, featured = false }) {
  const ratio = featured ? 'aspect-[16/9] lg:aspect-[16/10]' : 'aspect-[4/3] md:aspect-[16/10]';

  if (blog.featuredImage) {
    return (
      <div className={`relative ${ratio} overflow-hidden rounded-lg bg-slate-100 md:rounded-xl`}>
        <img
          src={blog.featuredImage}
          alt=""
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
          loading={featured ? 'eager' : 'lazy'}
        />
      </div>
    );
  }

  return (
    <div
      className={`flex ${ratio} items-end rounded-lg p-3 md:rounded-xl md:p-5 ${tintFor(blog.category)}`}
      aria-hidden="true"
    >
      <span
        className={`font-serif font-semibold leading-tight ${
          featured ? 'text-2xl sm:text-4xl' : 'text-sm md:text-2xl'
        }`}
      >
        {formatCategory(blog.category) || 'Inscovia guide'}
      </span>
    </div>
  );
}

function Meta({ blog }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 sm:text-sm">
      {blog.publishedAt && (
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <time dateTime={blog.publishedAt}>{formatDate(blog.publishedAt)}</time>
        </span>
      )}
      {blog.readingTime > 0 && (
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {blog.readingTime} min read
        </span>
      )}
      {blog.views > 0 && (
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          {blog.views} views
        </span>
      )}
    </div>
  );
}

function FeaturedPost({ blog }) {
  return (
    <Link
      href={`/blog/${blog.slug}`}
      className={`group grid gap-5 rounded-2xl sm:gap-6 lg:grid-cols-12 lg:items-center lg:gap-12 ${focusRing}`}
    >
      <div className="lg:col-span-7">
        <Cover blog={blog} featured />
      </div>
      <div className="lg:col-span-5">
        <p className="mb-3 text-sm font-semibold text-primary">
          Latest in {formatCategory(blog.category)}
        </p>
        <h2 className="mb-4 font-serif text-[1.75rem] font-semibold leading-[1.15] tracking-tight text-slate-900 group-hover:text-primary sm:text-4xl lg:text-[2.5rem]">
          {blog.title}
        </h2>
        {blog.excerpt && (
          <p className="mb-5 line-clamp-3 text-base leading-relaxed text-slate-600 sm:text-lg">
            {blog.excerpt}
          </p>
        )}
        <Meta blog={blog} />
      </div>
    </Link>
  );
}

// Compact row on phones, card from tablet up
function PostCard({ blog }) {
  return (
    <Link
      href={`/blog/${blog.slug}`}
      className={`group flex gap-4 rounded-xl md:flex-col md:gap-0 ${focusRing}`}
    >
      <div className="w-28 shrink-0 sm:w-40 md:w-full">
        <Cover blog={blog} />
      </div>
      <div className="min-w-0 flex-1 md:pt-4">
        <p className="mb-1 text-xs font-semibold text-primary md:mb-2 md:text-sm">
          {formatCategory(blog.category)}
        </p>
        <h3 className="mb-2 line-clamp-3 font-serif text-base font-semibold leading-snug text-slate-900 group-hover:text-primary sm:text-lg md:line-clamp-2 md:text-xl">
          {blog.title}
        </h3>
        {blog.excerpt && (
          <p className="mb-3 hidden text-sm leading-relaxed text-slate-600 md:line-clamp-2">
            {blog.excerpt}
          </p>
        )}
        <Meta blog={blog} />
      </div>
    </Link>
  );
}

function Skeleton() {
  return (
    <div className="grid grid-cols-1 gap-y-6 md:grid-cols-2 md:gap-x-6 md:gap-y-12 lg:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="flex animate-pulse gap-4 motion-reduce:animate-none md:flex-col md:gap-0">
          <div className="aspect-[4/3] w-28 shrink-0 rounded-lg bg-slate-200 sm:w-40 md:aspect-[16/10] md:w-full md:rounded-xl" />
          <div className="flex-1 md:pt-4">
            <div className="mb-3 h-3 w-1/4 rounded bg-slate-200" />
            <div className="mb-2 h-5 w-4/5 rounded bg-slate-200" />
            <div className="h-3 w-2/3 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function BlogClient() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [tag, setTag] = useState(null); // null = not read from URL yet
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Read ?tag= from the URL once (tag links on articles point here)
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('tag') || '';
    setTag(fromUrl);
    loadCategories();
  }, []);

  useEffect(() => {
    if (tag === null) return;
    loadBlogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, page, tag]);

  async function loadBlogs() {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page,
        limit: 12,
        ...(selectedCategory && { category: selectedCategory }),
        ...(tag && { tag }),
      });

      const res = await fetch(`${API_URL}/blog?${params}`);
      const data = await res.json();

      setBlogs(data.blogs || []);
      setTotalPages(data.pagination?.pages || 1);
    } catch (error) {
      console.error('Load blogs error:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadCategories() {
    try {
      const res = await fetch(`${API_URL}/blog/categories`);
      const data = await res.json();
      setCategories(data.categories || []);
    } catch (error) {
      console.error('Load categories error:', error);
    }
  }

  function chooseCategory(name) {
    setSelectedCategory(name);
    setPage(1);
  }

  function clearTag() {
    setTag('');
    setPage(1);
    window.history.replaceState(null, '', '/blog');
  }

  function goToPage(next) {
    setPage(next);
    window.scrollTo({ top: 0 });
  }

  const filtered = selectedCategory !== '' || Boolean(tag);
  const showFeatured = page === 1 && !filtered && blogs.length > 0;
  const featured = showFeatured ? blogs[0] : null;
  const gridPosts = showFeatured ? blogs.slice(1) : blogs;

  const chipBase = `shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${focusRingSm}`;
  const chipOn = 'bg-slate-900 text-white';
  const chipOff = 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50';

  return (
    <>
      <main className="page-container pb-20 pt-8 sm:pt-12 lg:pb-24">
        {/* Header */}
        <header className="mb-6 max-w-3xl sm:mb-8">
          <h1 className="mb-3 font-serif text-[2rem] font-semibold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
            Guides for choosing where to learn
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Fees, course comparisons and practical advice for picking a training center or college in India.
          </p>
        </header>

        {/* Category filter: scrolls sideways on phones, wraps on larger screens */}
        <nav
          aria-label="Article categories"
          className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:mb-10 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <button
            onClick={() => chooseCategory('')}
            aria-pressed={selectedCategory === ''}
            className={`${chipBase} ${selectedCategory === '' ? chipOn : chipOff}`}
          >
            All articles
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => chooseCategory(cat.name)}
              aria-pressed={selectedCategory === cat.name}
              className={`${chipBase} ${selectedCategory === cat.name ? chipOn : chipOff}`}
            >
              {formatCategory(cat.name)}
              <span className={selectedCategory === cat.name ? 'ml-1.5 text-slate-300' : 'ml-1.5 text-slate-400'}>
                {cat.count}
              </span>
            </button>
          ))}
        </nav>

        {/* Active tag */}
        {tag && (
          <div className="mb-8 flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span>
              Showing articles tagged <strong className="font-semibold text-slate-900">{tag}</strong>
            </span>
            <button
              onClick={clearTag}
              className={`inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 ${focusRingSm}`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear tag
            </button>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <Skeleton />
        ) : blogs.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center sm:py-20">
            {filtered ? (
              <>
                <h2 className="mb-2 font-serif text-2xl font-semibold text-slate-900">
                  No articles here yet
                </h2>
                <p className="mx-auto mb-6 max-w-md text-slate-600">
                  Try another category, or see everything we've published.
                </p>
                <button
                  onClick={() => {
                    chooseCategory('');
                    if (tag) clearTag();
                  }}
                  className={`rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 ${focusRingSm}`}
                >
                  Show all articles
                </button>
              </>
            ) : (
              <>
                <h2 className="mb-2 font-serif text-2xl font-semibold text-slate-900">
                  Our first guides are on the way
                </h2>
                <p className="mx-auto mb-6 max-w-md text-slate-600">
                  While we write them, you can compare training centers and colleges and send free enquiries.
                </p>
                <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    href="/centers"
                    className={`rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 ${focusRingSm}`}
                  >
                    Browse centers
                  </Link>
                  <Link
                    href="/colleges"
                    className={`rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 ${focusRingSm}`}
                  >
                    Browse colleges
                  </Link>
                </div>
              </>
            )}
          </section>
        ) : (
          <>
            {featured && (
              <div className="mb-10 border-b border-slate-200 pb-10 sm:mb-14 sm:pb-14">
                <FeaturedPost blog={featured} />
              </div>
            )}

            {gridPosts.length > 0 && (
              <div className="grid grid-cols-1 gap-y-6 md:grid-cols-2 md:gap-x-6 md:gap-y-12 lg:grid-cols-3 lg:gap-x-8 2xl:grid-cols-4">
                {gridPosts.map((blog) => (
                  <PostCard key={blog._id} blog={blog} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-4">
                <button
                  onClick={() => goToPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className={`rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 ${focusRingSm}`}
                >
                  Previous
                </button>
                <span className="text-sm text-slate-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => goToPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className={`rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 ${focusRingSm}`}
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </main>

      <Footer />
    </>
  );
}