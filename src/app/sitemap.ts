import { MetadataRoute } from 'next';
import { MOCK_PRODUCTS } from '@/lib/mockData';
import { CATEGORIES } from '@/lib/categories';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://rareease.com';
  const now  = new Date();

  const productUrls: MetadataRoute.Sitemap = MOCK_PRODUCTS
    .filter(p => p.is_active)
    .map(p => ({
      url: `${base}/products/${p.slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  const collectionUrls: MetadataRoute.Sitemap = CATEGORIES.map(c => ({
    url: `${base}/collections/${c.slug}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [
    { url: base, lastModified: now, changeFrequency: 'daily', priority: 1 },
    ...collectionUrls,
    ...productUrls,
  ];
}
