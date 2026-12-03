// app/centers/[slug]/page.js - FIXED: XSS sanitization in JSON-LD + real 404 (no soft 404 on API errors)
import { notFound } from 'next/navigation';
import CenterDetailClient from './center-detail-client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";

function sanitizeForJsonLd(str) {
  if (typeof str !== "string") return str;
  return str.replace(/<\/script>/gi, "<\\/script>").replace(/<!--/g, "<\\!--");
}

function sanitizeCenter(center) {
  return {
    ...center,
    name: sanitizeForJsonLd(center.name),
    description: sanitizeForJsonLd(center.description),
    city: sanitizeForJsonLd(center.city),
    state: sanitizeForJsonLd(center.state),
  };
}

async function getCenter(slug) {
  let res;
  try {
    res = await fetch(`${API_URL}/centers/${slug}`, {
      next: { revalidate: 60 },
    });
  } catch (error) {
    // Backend unreachable → temporary error, NOT "not found"
    throw new Error(`Center API unreachable: ${error.message}`);
  }

  if (res.status === 404) return null; // center genuinely does not exist
  if (!res.ok) throw new Error(`Center API error: ${res.status}`); // 5xx etc. → temporary

  const data = await res.json();
  if (!data || !data.id) return null; // backend returned empty data
  return data;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const center = await getCenter(slug);

  if (!center) {
    return {
      title: 'Institute Not Found',
      robots: { index: false, follow: false },
    };
  }

  const category = center.primaryCategory?.replace(/_/g, ' ').toLowerCase() || 'training';
  const shortDesc = center.description?.substring(0, 110).trim() || `${center.name} in ${center.city?.trim()}`;

  return {
    title: `${center.name} - ${center.city?.trim()} | Courses & Fees`,
    description: (() => { const d = `${center.name} in ${center.city?.trim()}, ${center.state}. ${shortDesc}`; return d.length > 155 ? d.slice(0, 152).replace(/\s+\S*$/, "") + "…" : d; })(),
    openGraph: {
      title: `${center.name} - ${center.city}`,
      description: shortDesc,
      images: [
        {
          url: center.image || center.logo || '/og-image.png',
          width: 1200,
          height: 630,
          alt: center.name,
        },
      ],
      type: 'website',
      siteName: 'Inscovia',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${center.name} - ${center.city}`,
      description: shortDesc,
      images: [center.image || center.logo || '/og-image.png'],
    },
    alternates: {
      canonical: `https://www.inscovia.com/centers/${slug}`,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

function buildSchemas(center) {
  const c = sanitizeCenter(center);

  const localBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: c.name,
    description: c.description,
    url: `https://www.inscovia.com/centers/${c.slug}`,
    image: c.image || c.logo,
    logo: c.logo,
    telephone: c.phone,
    email: c.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: c.city,
      addressRegion: c.state,
      addressCountry: 'IN',
    },
    ...(c.rating > 0 && c.reviewCount > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: c.rating,
        reviewCount: c.reviewCount,
        bestRating: 5,
        worstRating: 1,
      },
    }),
    ...(c.website && { sameAs: [c.website] }),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.inscovia.com' },
      { '@type': 'ListItem', position: 2, name: 'Centers', item: 'https://www.inscovia.com/centers' },
      { '@type': 'ListItem', position: 3, name: c.city, item: `https://www.inscovia.com/centers?city=${c.city}` },
      { '@type': 'ListItem', position: 4, name: c.name, item: `https://www.inscovia.com/centers/${c.slug}` },
    ],
  };

  // ✅ FIXED: guard against school tuition courseDetails which is an object not array
  const courseSchemas = Array.isArray(center.courseDetails)
    ? center.courseDetails.slice(0, 5).map((course) => ({
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: sanitizeForJsonLd(course.name),
        provider: {
          '@type': 'Organization',
          name: c.name,
          url: `https://www.inscovia.com/centers/${c.slug}`,
        },
        ...(course.fees && {
          offers: { '@type': 'Offer', price: course.fees, priceCurrency: 'INR' },
        }),
        ...(course.duration && { duration: course.duration }),
      }))
    : [];

  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Inscovia',
    url: 'https://www.inscovia.com',
    logo: 'https://res.cloudinary.com/dwddvakdf/image/upload/v1768211226/Inscovia_-_1_2_zbkogh.png',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Support',
      email: 'support@inscovia.com',
    },
  };

  return { localBusinessSchema, breadcrumbSchema, courseSchemas, organizationSchema };
}

export default async function CenterDetailPage({ params }) {
  const { slug } = await params;
  const center = await getCenter(slug);
  if (!center) notFound(); // real 404 status for Google
  const schemas = center ? buildSchemas(center) : null;

  return (
    <>
      {schemas && (
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schemas.organizationSchema) }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schemas.localBusinessSchema) }}
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schemas.breadcrumbSchema) }}
          />
          {schemas.courseSchemas.map((schema, index) => (
            <script
              key={index}
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
            />
          ))}
        </>
      )}

      <CenterDetailClient initialCenter={center} />
    </>
  );
}