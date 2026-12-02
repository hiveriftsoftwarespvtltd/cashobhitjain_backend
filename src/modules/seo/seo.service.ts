import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { slugifyText } from '../../common/utils/html-sanitizer.util.js';
import { BlogsService } from '../blogs/blogs.service.js';

@Injectable()
export class SeoService {
  constructor(
    private readonly blogsService: BlogsService,
    private readonly configService: ConfigService,
  ) {}

  getSiteUrl(): string {
    return this.configService
      .get<string>('siteUrl', 'https://cashobhitjain.com')
      .replace(/\/$/, '');
  }

  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async generateSitemapXml(): Promise<string> {
    const siteUrl = this.getSiteUrl();
    const blogs = await this.blogsService.findAllIndexableForSitemap();
    const categories = await this.blogsService.getPublicCategories();

    const staticRoutes = [
      { path: '/', changefreq: 'weekly', priority: '1.0' },
      { path: '/about', changefreq: 'monthly', priority: '0.8' },
      { path: '/services', changefreq: 'monthly', priority: '0.9' },
      { path: '/services/virtual-cfo', changefreq: 'monthly', priority: '0.8' },
      { path: '/services/nri', changefreq: 'monthly', priority: '0.8' },
      { path: '/services/loans', changefreq: 'monthly', priority: '0.8' },
      { path: '/contact', changefreq: 'monthly', priority: '0.8' },
      { path: '/blog', changefreq: 'daily', priority: '0.9' },
    ];

    const seenUrls = new Set<string>();
    const urlEntries: string[] = [];

    for (const route of staticRoutes) {
      const loc = `${siteUrl}${route.path}`;
      if (seenUrls.has(loc)) continue;
      seenUrls.add(loc);
      urlEntries.push(
        `  <url>\n    <loc>${this.escapeXml(loc)}</loc>\n    <changefreq>${route.changefreq}</changefreq>\n    <priority>${route.priority}</priority>\n  </url>`,
      );
    }

    for (const cat of categories) {
      const catSlug = slugifyText(cat.category);
      if (!catSlug) continue;
      const loc = `${siteUrl}/blog/category/${catSlug}`;
      if (seenUrls.has(loc)) continue;
      seenUrls.add(loc);
      urlEntries.push(
        `  <url>\n    <loc>${this.escapeXml(loc)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`,
      );
    }

    for (const blog of blogs) {
      const loc = `${siteUrl}/blog/${blog.slug}`;
      if (seenUrls.has(loc)) continue;
      seenUrls.add(loc);
      const lastModDate =
        (blog as any).updatedAt ||
        blog.publishedAt ||
        (blog as any).createdAt ||
        new Date();
      const lastmod = new Date(lastModDate).toISOString();
      urlEntries.push(
        `  <url>\n    <loc>${this.escapeXml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
      );
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join('\n')}\n</urlset>`;
  }

  generateRobotsTxt(): string {
    const siteUrl = this.getSiteUrl();
    return [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /admin/',
      'Disallow: /blog/preview/',
      'Disallow: /api/',
      '',
      `Sitemap: ${siteUrl}/sitemap.xml`,
    ].join('\n');
  }

  /**
   * Builds crawler-ready HTML for a published blog post (or indicates 301 redirect / 404).
   * Useful when reverse-proxying bots or SSR requests through the backend.
   */
  async buildBlogCrawlerHtml(slugOrId: string): Promise<{
    statusCode: 200 | 301 | 404;
    redirectUrl?: string;
    html?: string;
  }> {
    const siteUrl = this.getSiteUrl();
    try {
      const result = await this.blogsService.findOnePublic(slugOrId);
      if (result._redirect && result.redirectToSlug) {
        return {
          statusCode: 301,
          redirectUrl: `${siteUrl}/blog/${result.redirectToSlug}`,
        };
      }

      const blog = result.blog;
      const title = blog.seoTitle || `${blog.title} | CA Shobhit Jain`;
      const description = blog.seoDescription || blog.excerpt;
      const canonical = blog.canonicalUrl || `${siteUrl}/blog/${blog.slug}`;
      const image = blog.ogImage || blog.image || `${siteUrl}/logo.jpeg`;
      const robots = [
        blog.robotsIndex !== false ? 'index' : 'noindex',
        blog.robotsFollow !== false ? 'follow' : 'nofollow',
        ...(blog.noArchive ? ['noarchive'] : []),
      ].join(', ');

      const publishedIso = blog.publishedAt
        ? new Date(blog.publishedAt).toISOString()
        : new Date((blog as any).createdAt || Date.now()).toISOString();
      const modifiedIso = new Date(
        (blog as any).updatedAt || publishedIso,
      ).toISOString();

      const blogPostingSchema = {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonical,
        },
        headline: blog.seoTitle || blog.title,
        description,
        image: [image],
        author: {
          '@type': 'Person',
          name: blog.author || 'CA Shobhit Jain',
        },
        publisher: {
          '@type': 'Organization',
          name: 'CA Shobhit Jain & Associates',
          logo: {
            '@type': 'ImageObject',
            url: `${siteUrl}/logo.jpeg`,
          },
        },
        datePublished: publishedIso,
        dateModified: modifiedIso,
      };

      const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${siteUrl}/blog` },
          {
            '@type': 'ListItem',
            position: 3,
            name: blog.category || 'Taxation',
            item: `${siteUrl}/blog/category/${slugifyText(blog.category || 'taxation')}`,
          },
          { '@type': 'ListItem', position: 4, name: blog.title, item: canonical },
        ],
      };

      const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${this.escapeHtml(title)}</title>
  <meta name="description" content="${this.escapeHtml(description)}" />
  <meta name="robots" content="${this.escapeHtml(robots)}" />
  <link rel="canonical" href="${this.escapeHtml(canonical)}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${this.escapeHtml(blog.ogTitle || title)}" />
  <meta property="og:description" content="${this.escapeHtml(blog.ogDescription || description)}" />
  <meta property="og:image" content="${this.escapeHtml(image)}" />
  <meta property="og:url" content="${this.escapeHtml(canonical)}" />
  <meta property="article:published_time" content="${publishedIso}" />
  <meta property="article:modified_time" content="${modifiedIso}" />
  <meta name="twitter:card" content="${this.escapeHtml(blog.twitterCardType || 'summary_large_image')}" />
  <meta name="twitter:title" content="${this.escapeHtml(blog.twitterTitle || title)}" />
  <meta name="twitter:description" content="${this.escapeHtml(blog.twitterDescription || description)}" />
  <meta name="twitter:image" content="${this.escapeHtml(blog.twitterImage || image)}" />
  <script type="application/ld+json">${JSON.stringify(blogPostingSchema)}</script>
  <script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>
</head>
<body>
  <main>
    <article>
      <h1>${this.escapeHtml(blog.title)}</h1>
      <p>${this.escapeHtml(blog.excerpt)}</p>
      <div>${blog.content}</div>
    </article>
  </main>
</body>
</html>`;

      return { statusCode: 200, html };
    } catch {
      return {
        statusCode: 404,
        html: `<!doctype html><html lang="en"><head><meta charset="UTF-8" /><title>404 - Blog Not Found | CA Shobhit Jain</title><meta name="robots" content="noindex, nofollow" /></head><body><h1>404 - Article Not Found</h1><p><a href="${siteUrl}/blog">Back to Blogs</a></p></body></html>`,
      };
    }
  }
}
