// app/blog/[slug]/blog-detail-client.jsx - BLOG ARTICLE PAGE
"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Footer from '../../../components/Footer';
import { Calendar, Clock, Eye, Heart, Share2, ArrowLeft, Check } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2';

// EXAM_COACHING -> "Exam Coaching"
const formatCategory = (cat) =>
  cat ? cat.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) : '';

const formatDate = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

// Thin bar at the top that fills as the reader scrolls
function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = null;
    const update = () => {
      frame = null;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    const onScroll = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent" aria-hidden="true">
      <div
        className="h-full origin-left bg-primary"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

function ArticleSkeleton() {
  return (
    <main className="mx-auto max-w-[680px] px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <div className="animate-pulse motion-reduce:animate-none">
        <div className="mb-6 h-3 w-32 rounded bg-slate-200" />
        <div className="mb-3 h-9 w-full rounded bg-slate-200" />
        <div className="mb-8 h-9 w-2/3 rounded bg-slate-200" />
        <div className="mb-10 aspect-[16/9] w-full rounded-2xl bg-slate-200" />
        <div className="space-y-3">
          <div className="h-4 rounded bg-slate-200" />
          <div className="h-4 rounded bg-slate-200" />
          <div className="h-4 w-5/6 rounded bg-slate-200" />
        </div>
      </div>
    </main>
  );
}

export default function BlogDetailClient({ slug, initialBlog = null, initialRelated = [] }) {
  const [blog, setBlog] = useState(initialBlog);
  const [relatedPosts, setRelatedPosts] = useState(initialRelated);
  const [loading, setLoading] = useState(!initialBlog);
  const [liked, setLiked] = useState(false);
  const [copied, setCopied] = useState(false);

  // Fetch in the browser too: refreshes the data and counts the view
  useEffect(() => {
    let cancelled = false;

    async function loadBlog() {
      try {
        const res = await fetch(`${API_URL}/blog/${slug}`);
        const data = await res.json();
        if (!cancelled && data.success) {
          setBlog(data.blog);
          setRelatedPosts(data.relatedPosts || []);
        }
      } catch (error) {
        console.error('Load blog error:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadBlog();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Remember a like in this browser so it can't be repeated
  useEffect(() => {
    if (!blog?._id) return;
    try {
      setLiked(localStorage.getItem(`blog-liked-${blog._id}`) === '1');
    } catch {}
  }, [blog?._id]);

  const handleLike = async () => {
    if (!blog || liked) return;
    setLiked(true);

    try {
      const res = await fetch(`${API_URL}/blog/${blog._id}/like`, { method: 'POST' });
      const data = await res.json();

      if (data.success) {
        setBlog((prev) => ({ ...prev, likes: data.likes }));
        try {
          localStorage.setItem(`blog-liked-${blog._id}`, '1');
        } catch {}
      } else {
        setLiked(false);
      }
    } catch (error) {
      console.error('Like error:', error);
      setLiked(false);
    }
  };

  const handleShare = async () => {
    if (!blog) return;
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title: blog.title, text: blog.excerpt || '', url });
      } catch {
        // Share sheet closed
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  if (loading && !blog) {
    return (
      <>
        <ArticleSkeleton />
        <Footer />
      </>
    );
  }

  if (!blog) {
    return (
      <>
        <main className="mx-auto max-w-[680px] px-4 py-20 text-center sm:px-6">
          <h1 className="mb-3 font-serif text-3xl font-semibold text-slate-900">
            This article isn't available
          </h1>
          <p className="mb-8 text-slate-600">
            It may have been moved or unpublished. You can find all our guides on the articles page.
          </p>
          <Link
            href="/blog"
            className={`inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 ${focusRing}`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All articles
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const actionBase = `inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${focusRing}`;

  return (
    <>
      <ReadingProgress />

      <main className="pb-20 pt-6 sm:pt-10">
        <article>
          {/* Header */}
          <header className="mx-auto max-w-[680px] px-4 sm:px-6">
            <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-500">
              <ol className="flex items-center gap-2">
                <li>
                  <Link href="/" className={`rounded hover:text-primary ${focusRing}`}>Home</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href="/blog" className={`rounded hover:text-primary ${focusRing}`}>Articles</Link>
                </li>
              </ol>
            </nav>

            {blog.category && (
              <p className="mb-3 text-sm font-semibold text-primary">
                {formatCategory(blog.category)}
              </p>
            )}

            <h1 className="mb-4 font-serif text-[2rem] font-semibold leading-[1.15] tracking-tight text-slate-900 sm:text-[2.75rem] sm:leading-[1.1]">
              {blog.title}
            </h1>

            {blog.excerpt && (
              <p className="mb-8 text-lg leading-relaxed text-slate-600 sm:text-xl">
                {blog.excerpt}
              </p>
            )}

            {/* Byline + actions */}
            <div className="mb-8 flex flex-col gap-4 border-y border-slate-200 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white"
                  aria-hidden="true"
                >
                  {(blog.authorName || 'I')[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{blog.authorName || 'Inscovia Team'}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 sm:text-sm">
                    {blog.publishedAt && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <time dateTime={blog.publishedAt}>{formatDate(blog.publishedAt)}</time>
                      </span>
                    )}
                    {blog.readingTime > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {blog.readingTime} min read
                      </span>
                    )}
                    {blog.views > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        {blog.views} views
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleLike}
                  disabled={liked}
                  aria-pressed={liked}
                  className={`${actionBase} ${
                    liked
                      ? 'border-red-200 bg-red-50 text-red-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} aria-hidden="true" />
                  {liked ? 'Liked' : 'Like'}
                  {blog.likes > 0 && <span className="text-slate-500">{blog.likes}</span>}
                </button>
                <button
                  onClick={handleShare}
                  className={`${actionBase} border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  {copied ? 'Link copied' : 'Share'}
                </button>
                <span className="sr-only" aria-live="polite">
                  {copied ? 'Link copied to clipboard' : ''}
                </span>
              </div>
            </div>
          </header>

          {/* Featured image: wider than the text column, edge to edge on phones */}
          {blog.featuredImage && (
            <figure className="mx-auto mb-10 max-w-5xl sm:mb-12 sm:px-6">
              <img
                src={blog.featuredImage}
                alt={blog.title}
                className="aspect-[16/9] w-full bg-slate-100 object-cover sm:rounded-2xl"
                loading="eager"
              />
            </figure>
          )}

          {/* Body */}
          <div
            className="prose prose-lg prose-slate mx-auto max-w-[680px] px-4 sm:px-6
              prose-headings:scroll-mt-24 prose-headings:font-serif prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-slate-900
              prose-h2:mt-12 prose-h2:text-[1.6rem] sm:prose-h2:text-[1.85rem]
              prose-h3:mt-8 prose-h3:text-[1.3rem]
              prose-p:leading-[1.75] prose-p:text-slate-700
              prose-li:text-slate-700 prose-li:marker:text-slate-400
              prose-a:font-medium prose-a:text-primary prose-a:underline prose-a:decoration-primary/30 prose-a:underline-offset-4 hover:prose-a:decoration-primary
              prose-strong:text-slate-900
              prose-blockquote:border-l-primary prose-blockquote:font-normal prose-blockquote:not-italic prose-blockquote:text-slate-700
              prose-img:rounded-xl
              prose-hr:border-slate-200
              prose-th:text-left prose-th:text-slate-900
              [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:text-base"
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />

          {/* Tags */}
          {blog.tags && blog.tags.length > 0 && (
            <div className="mx-auto mt-12 max-w-[680px] px-4 sm:px-6">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Topics</h2>
              <ul className="flex flex-wrap gap-2">
                {blog.tags.map((tag) => (
                  <li key={tag}>
                    <Link
                      href={`/blog?tag=${encodeURIComponent(tag)}`}
                      className={`inline-block rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-slate-300 hover:bg-slate-50 ${focusRing}`}
                    >
                      {tag}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Related Centers (shown only if the API sends them) */}
          {blog.relatedCenters && blog.relatedCenters.length > 0 && (
            <section className="mx-auto mt-12 max-w-[680px] px-4 sm:px-6">
              <h2 className="mb-4 font-serif text-xl font-semibold text-slate-900">
                Training centers mentioned
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {blog.relatedCenters.map((center) => (
                  <Link
                    key={center._id || center.id || center.slug}
                    href={`/centers/${center.slug}`}
                    className={`flex gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:bg-slate-50 ${focusRing}`}
                  >
                    {center.image && (
                      <img
                        src={center.image}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-lg object-cover"
                        loading="lazy"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{center.name}</p>
                      <p className="text-sm text-slate-600">
                        {[center.city, center.state].filter(Boolean).join(', ')}
                      </p>
                      {center.rating > 0 && (
                        <p className="mt-0.5 text-sm text-slate-700">
                          <span className="text-amber-500" aria-hidden="true">★</span> {center.rating.toFixed(1)}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Related posts */}
        {relatedPosts.length > 0 && (
          <section className="mx-auto mt-16 max-w-5xl border-t border-slate-200 px-4 pt-10 sm:px-6 sm:pt-12">
            <h2 className="mb-6 font-serif text-2xl font-semibold text-slate-900">Keep reading</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-8">
              {relatedPosts.map((post) => (
                <Link
                  key={post._id}
                  href={`/blog/${post.slug}`}
                  className={`group flex gap-4 rounded-xl sm:flex-col sm:gap-0 ${focusRing}`}
                >
                  <div className="aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:aspect-[16/10] sm:w-full sm:rounded-xl">
                    {post.featuredImage && (
                      <img
                        src={post.featuredImage}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                        loading="lazy"
                      />
                    )}
                  </div>
                  <div className="min-w-0 sm:pt-3">
                    <h3 className="mb-1 line-clamp-3 font-serif text-base font-semibold leading-snug text-slate-900 group-hover:text-primary sm:text-lg">
                      {post.title}
                    </h3>
                    <p className="text-xs text-slate-500 sm:text-sm">
                      {formatDate(post.publishedAt)}
                      {post.readingTime > 0 && `, ${post.readingTime} min read`}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Back to list */}
        <div className="mx-auto mt-14 max-w-[680px] px-4 sm:px-6">
          <Link
            href="/blog"
            className={`inline-flex items-center gap-2 rounded font-medium text-primary hover:text-blue-900 ${focusRing}`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All articles
          </Link>
        </div>
      </main>

      <Footer />
    </>
  );
}