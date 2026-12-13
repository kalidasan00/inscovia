// app/blog/blog-client.jsx - BLOG LIST PAGE
"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Footer from '../../components/Footer';
import { Calendar, Clock, Eye } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

// Soft tints for posts that have no featured image
const COVER_TINTS = [
  'bg-indigo-100 text-indigo-900',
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

const formatCategory = (cat) =>
  cat?.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) || '';

const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

function Cover({ blog, large = false }) {
  if (blog.featuredImage) {
    return (
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-slate-100">
        <img
          src={blog.featuredImage}
          alt={blog.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
          loading={large ? 'eager' : 'lazy'}
        />
      </div>
    );
  }

  return (
    <div
      className={`flex aspect-[16/10] items-end rounded-xl p-5 ${tintFor(blog.category)}`}
      aria-hidden="true"
    >
      <span className={`font-serif font-semibold leading-tight ${large ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>
        {formatCategory(blog.category) || 'Inscovia guide'}
      </span>
    </div>
  );
}

function Meta({ blog }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
      {blog.publishedAt && (
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          {formatDate(blog.publishedAt)}
        </span>
      )}
      {blog.readingTime > 0 && (
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {blog.readingTime} min read
        </span>
      )}
      {blog.views > 0 && (
        <span className="inline-flex items-center gap-1.5">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          {blog.views}
        </span>
      )}
    </div>
  );
}

function FeaturedPost({ blog }) {
  return (
    <Link
      href={`/blog/${blog.slug}`}
      className="group grid gap-6 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-4 lg:grid-cols-2 lg:items-center lg:gap-10"
    >
      <Cover blog={blog} large />
      <div>
        <p className="mb-3 text-sm font-semibold text-indigo-700">
          {formatCategory(blog.category)}
        </p>
        <h2 className="mb-4 font-serif text-3xl font-semibold leading-tight tracking-tight text-slate-900 group-hover:text-indigo-700 sm:text-4xl">
          {blog.title}
        </h2>
        {blog.excerpt && (
          <p className="mb-5 line-clamp-3 text-base leading-relaxed text-slate-600">
            {blog.excerpt}
          </p>
        )}
        <Meta blog={blog} />
      </div>
    </Link>
  );
}

function PostCard({ blog }) {
  return (
    <Link
      href={`/blog/${blog.slug}`}
      className="group flex flex-col rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-4"
    >
      <Cover blog={blog} />
      <div className="pt-4">
        <p className="mb-2 text-sm font-semibold text-indigo-700">
          {formatCategory(blog.category)}
        </p>
        <h3 className="mb-2 line-clamp-2 font-serif text-xl font-semibold leading-snug text-slate-900 group-hover:text-indigo-700">
          {blog.title}
        </h3>
        {blog.excerpt && (
          <p className="mb-3 line-clamp-2 text-sm leading-relaxed text-slate-600">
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
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="animate-pulse motion-reduce:animate-none">
          <div className="mb-4 aspect-[16/10] rounded-xl bg-slate-200" />
          <div className="mb-3 h-4 w-1/4 rounded bg-slate-200" />
          <div className="mb-2 h-6 w-4/5 rounded bg-slate-200" />
          <div className="h-4 w-2/3 rounded bg-slate-200" />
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
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Categories only need to load once
  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadBlogs();
  }, [selectedCategory, page]);

  async function loadBlogs() {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page,
        limit: 12,
        ...(selectedCategory && { category: selectedCategory }),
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

  const showFeatured = page === 1 && selectedCategory === '' && blogs.length > 0;
  const featured = showFeatured ? blogs[0] : null;
  const gridPosts = showFeatured ? blogs.slice(1) : blogs;

  const chipBase =
    'shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2';
  const chipOn = 'bg-slate-900 text-white';
  const chipOff = 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50';

  return (
    <>
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14 lg:pb-16">
        {/* Header */}
        <header className="mb-8 max-w-2xl sm:mb-10">
          <h1 className="mb-3 font-serif text-4xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            Guides for choosing where to learn
          </h1>
          <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
            Fees, course comparisons and practical advice for picking a training center or college in India.
          </p>
        </header>

        {/* Category filter */}
        <nav
          aria-label="Article categories"
          className="-mx-4 mb-10 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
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

        {/* Content */}
        {loading ? (
          <Skeleton />
        ) : blogs.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center sm:py-20">
            {selectedCategory ? (
              <>
                <h2 className="mb-2 font-serif text-2xl font-semibold text-slate-900">
                  No articles in this category yet
                </h2>
                <p className="mx-auto mb-6 max-w-md text-slate-600">
                  Try another category, or see everything we've published.
                </p>
                <button
                  onClick={() => chooseCategory('')}
                  className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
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
                    className="rounded-full bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                  >
                    Browse centers
                  </Link>
                  <Link
                    href="/colleges"
                    className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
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
              <div className="mb-14 border-b border-slate-200 pb-14">
                <FeaturedPost blog={featured} />
              </div>
            )}

            {gridPosts.length > 0 && (
              <div className="grid grid-cols-1 gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
                {gridPosts.map((blog) => (
                  <PostCard key={blog._id} blog={blog} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-4">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                >
                  Previous
                </button>
                <span className="text-sm text-slate-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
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