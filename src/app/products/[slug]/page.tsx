import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MOCK_PRODUCTS } from '@/lib/mockData';
import ProductPageClient from './ProductPageClient';

interface Props { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return MOCK_PRODUCTS.map(p => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = MOCK_PRODUCTS.find(p => p.slug === slug);
  if (!product) return { title: 'Product Not Found — Rare Ease' };

  const title  = `${product.name} — Rare Ease`;
  const desc   = product.description ?? product.tagline ?? `Buy ${product.name} from Rare Ease — premium streetwear made in India.`;
  const price  = `₹${product.price.toLocaleString('en-IN')}`;

  return {
    title,
    description: desc,
    openGraph: {
      title,
      description: `${desc} | ${price}`,
      type: 'website',
      images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: product.name }],
    },
    twitter: { card: 'summary_large_image', title, description: desc },
    other: {
      'product:price:amount':   String(product.price),
      'product:price:currency': 'INR',
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = MOCK_PRODUCTS.find(p => p.slug === slug);
  if (!product) notFound();
  return <ProductPageClient product={product} />;
}
