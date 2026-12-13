// app/blog/page.js - ARTICLES HOMEPAGE
import BlogClient from './blog-client';

export const metadata = {
  title: 'Articles - Training & Education Guides',
  description: 'Expert guides, reviews, and tips for choosing the best training centers and coaching institutes. Stay updated with the latest in education.',
  alternates: {
    canonical: 'https://www.inscovia.com/blog',
  },
  openGraph: {
    title: 'Inscovia Articles - Training & Education Guides',
    description: 'Expert guides, reviews, and tips for choosing the best training centers.',
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Inscovia Articles' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Inscovia Articles - Training & Education Guides',
    description: 'Expert guides, reviews, and tips for choosing the best training centers.',
    images: ['/og-image.png'],
  },
};

export default function BlogPage() {
  return <BlogClient />;
}