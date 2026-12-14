import type { MetadataRoute } from 'next'

import { getClient } from '@/lib/payload'

export const revalidate = 60

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getClient()
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

  const [projects, posts] = await Promise.all([
    payload.find({ collection: 'projects', where: { published: { equals: true } }, limit: 500, depth: 0 }),
    payload.find({ collection: 'posts', where: { published: { equals: true } }, limit: 500, depth: 0 }),
  ])

  const staticRoutes = ['', '/projects', '/blog', '/about', '/recommendations', '/contact'].map(
    (path) => ({
      url: `${base}${path}`,
      lastModified: new Date(),
    }),
  )

  const projectRoutes = projects.docs.map((project) => ({
    url: `${base}/projects/${project.slug}`,
    lastModified: new Date(project.updatedAt),
  }))

  const postRoutes = posts.docs.map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
  }))

  return [...staticRoutes, ...projectRoutes, ...postRoutes]
}
