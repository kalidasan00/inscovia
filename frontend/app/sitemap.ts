import { MetadataRoute } from 'next'

const BASE = 'https://www.inscovia.com'
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api'

// Rebuild the sitemap at most once an hour
export const revalidate = 3600

// Fetch JSON with a timeout, so a slow/asleep backend can never hang or break the build
async function getJSON(url: string): Promise<any | null> {
  try {
    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Training centers / institutes (limit=1000: the API returns only 20 by default)
  const centersData = await getJSON(`${API}/centers?limit=1000`)
  const centerUrls: MetadataRoute.Sitemap = (centersData?.centers || []).map((c: any) => ({
    url: `${BASE}/centers/${c.slug}`,
    ...(c.updatedAt && { lastModified: new Date(c.updatedAt) }),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  // Colleges
  const collegesData = await getJSON(`${API}/colleges?limit=1000`)
  const collegeUrls: MetadataRoute.Sitemap = (collegesData?.colleges || []).map((c: any) => ({
    url: `${BASE}/colleges/${c.slug}`,
    ...(c.updatedAt && { lastModified: new Date(c.updatedAt) }),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  // Main pages: no lastModified (a date that is always "today" teaches Google to ignore dates)
  return [
    { url: BASE, changeFrequency: 'daily', priority: 1 },
    { url: `${BASE}/centers`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/colleges`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/typing-test`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE}/practice`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE}/previous-year-papers`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE}/blog`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/about`, changeFrequency: 'monthly', priority: 0.5 },
    ...centerUrls,
    ...collegeUrls,
  ]
}