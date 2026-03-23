import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CATEGORIES } from '@/lib/categories';
import { PRODUCTS_BY_CATEGORY } from '@/lib/mockData';
import CollectionPageClient from './CollectionPageClient';

interface Props { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return CATEGORIES.map(c => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = CATEGORIES.find(c => c.slug === slug);
  if (!category) return { title: 'Collection Not Found — Rare Ease' };

  const title = `${category.name} — Rare Ease`;
  const desc  = category.description ?? `Shop ${category.name} from Rare Ease — premium streetwear made in India.`;

  return {
    title,
    description: desc,
    openGraph: { title, description: desc, type: 'website', images: [{ url: '/og-image.jpg', width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title, description: desc },
  };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const category = CATEGORIES.find(c => c.slug === slug);
  if (!category) notFound();
  const products = (PRODUCTS_BY_CATEGORY[category.id] ?? []).filter((p) => p.is_active);
  return <CollectionPageClient category={category} products={products} />;
}
