import { Controller, Get, Header, Param, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { SeoService } from './seo.service.js';

@ApiTags('SEO')
@Controller('seo')
export class SeoController {
  constructor(private readonly seoService: SeoService) {}

  @Get('sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=3600')
  @ApiOperation({ summary: 'Generate dynamic XML sitemap for search engines' })
  async getSitemap(@Res() res: Response) {
    const xml = await this.seoService.generateSitemapXml();
    return res.status(200).send(xml);
  }

  @Get('robots.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'public, max-age=3600')
  @ApiOperation({ summary: 'Serve dynamic robots.txt pointing to production sitemap' })
  getRobots(@Res() res: Response) {
    const txt = this.seoService.generateRobotsTxt();
    return res.status(200).send(txt);
  }

  @Get('render/blog/:slug')
  @ApiOperation({
    summary: 'Render initial HTML metadata, JSON-LD, 301 redirect, or 404 status for crawlers',
  })
  async renderBlogForCrawler(
    @Param('slug') slug: string,
    @Res() res: Response,
  ) {
    const outcome = await this.seoService.buildBlogCrawlerHtml(slug);
    if (outcome.statusCode === 301 && outcome.redirectUrl) {
      return res.redirect(301, outcome.redirectUrl);
    }
    return res
      .status(outcome.statusCode)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(outcome.html);
  }
}
