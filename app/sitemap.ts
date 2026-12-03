import { MetadataRoute } from 'next'
import { articles } from '@/lib/blog-articles'
import { cities } from '@/lib/cities'
import { products } from '@/data/products'
import { getCatalog } from '@/lib/catalog'
import { getPacks } from '@/lib/packs'
import { femmeCircles, femmeData } from '@/lib/femme'
import { isBuiltin } from '@/lib/femme-stones'

// Rebuilt once a day so new packs show up without a redeploy
export const revalidate = 86400

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = 'https://www.elarain.store'
    const now = new Date()

    const main = [
        { url: `${baseUrl}`,                            lastModified: now, changeFrequency: 'daily'   as const, priority: 1.0 },
        { url: `${baseUrl}/femme`,                      lastModified: now, changeFrequency: 'daily'   as const, priority: 0.9 },
        { url: `${baseUrl}/femme/montres`,              lastModified: now, changeFrequency: 'weekly'  as const, priority: 0.9 },
        { url: `${baseUrl}/femme/bijoux`,               lastModified: now, changeFrequency: 'weekly'  as const, priority: 0.9 },
        { url: `${baseUrl}/blog`,                       lastModified: now, changeFrequency: 'weekly'  as const, priority: 0.8 },
        { url: `${baseUrl}/faq`,                        lastModified: now, changeFrequency: 'monthly' as const, priority: 0.7 },
        { url: `${baseUrl}/conditions-utilisation`,     lastModified: now, changeFrequency: 'yearly'  as const, priority: 0.2 },
        { url: `${baseUrl}/politique-confidentialite`,  lastModified: now, changeFrequency: 'yearly'  as const, priority: 0.2 },
        { url: `${baseUrl}/politique-expedition`,       lastModified: now, changeFrequency: 'yearly'  as const, priority: 0.2 },
        { url: `${baseUrl}/politique-remboursement`,    lastModified: now, changeFrequency: 'yearly'  as const, priority: 0.2 },
    ]

    const blogPages = articles.map(a => ({
        url: `${baseUrl}/blog/${a.slug}`,
        lastModified: new Date(a.updatedAt),
        changeFrequency: 'monthly' as const,
        priority: 0.7,
    }))

    const cityPages = cities.map(c => ({
        url: `${baseUrl}/livraison/${c.slug}`,
        lastModified: now,
        changeFrequency: 'monthly' as const,
        priority: 0.8,
    }))

    const all = [...(await getCatalog()), ...(await getPacks()), ...products]
    const productPages = all
        .filter((p, i) => p.name && p.inStock !== false && all.findIndex(q => q.id === p.id) === i) // hidden (Masqué) left out
        .map(p => ({
            url: `${baseUrl}/products/${p.id}`,
            lastModified: now,
            changeFrequency: 'weekly' as const,
            priority: 0.8,
        }))

    // extra Femme stones added in the dashboard (only the ones with products: empty ones are hidden on the shop)
    const stonePages = femmeCircles(await femmeData())
        .filter(c => !isBuiltin(c.key))
        .map(c => ({ url: `${baseUrl}${c.href}`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.8 }))

    return [...main, ...stonePages, ...productPages, ...blogPages, ...cityPages]
}
