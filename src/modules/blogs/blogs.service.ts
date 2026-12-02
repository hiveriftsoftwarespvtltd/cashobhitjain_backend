import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import {
  calculateReadingStats,
  injectHeadingIds,
  sanitizeRichTextHtml,
  slugifyText,
} from '../../common/utils/html-sanitizer.util.js';
import { BulkBlogActionType } from './dto/bulk-blog-action.dto.js';
import { CreateBlogDto } from './dto/create-blog.dto.js';
import { UpdateBlogDto } from './dto/update-blog.dto.js';
import {
  Blog,
  BlogDocument,
  BlogStatus,
  TwitterCardType,
} from './schemas/blog.schema.js';

export interface AdminBlogListResult {
  items: BlogDocument[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    stats: {
      total: number;
      published: number;
      draft: number;
      scheduled: number;
      featured: number;
    };
  };
}

@Injectable()
export class BlogsService {
  constructor(
    @InjectModel(Blog.name)
    private readonly blogModel: Model<BlogDocument>,
    private readonly configService: ConfigService,
  ) {}

  private getSiteUrl(): string {
    return this.configService
      .get<string>('siteUrl', 'https://cashobhitjain.com')
      .replace(/\/$/, '');
  }

  private getPublishedFilter(): Record<string, any> {
    return {
      $or: [
        { status: BlogStatus.PUBLISHED },
        { status: { $exists: false }, isPublished: true },
      ],
    };
  }

  /**
   * Automatically promotes scheduled blogs whose scheduledAt timestamp has passed.
   */
  async publishDueScheduledBlogs(): Promise<void> {
    const now = new Date();
    await this.blogModel
      .updateMany(
        {
          status: BlogStatus.SCHEDULED,
          scheduledAt: { $ne: null, $lte: now },
        },
        {
          $set: {
            status: BlogStatus.PUBLISHED,
            isPublished: true,
            publishedAt: now,
            robotsIndex: true,
          },
        },
      )
      .exec()
      .catch(() => null);
  }

  private async resolveUniqueSlug(
    requestedSlug: string | undefined,
    title: string,
    excludeId?: string,
  ): Promise<string> {
    const isManual = Boolean(requestedSlug && requestedSlug.trim());
    const base = slugifyText(isManual ? requestedSlug! : title) || 'blog-post';

    const existingConflict = async (candidate: string) => {
      const query: Record<string, any> = { slug: candidate };
      if (excludeId) {
        query._id = { $ne: excludeId };
      }
      return this.blogModel.exists(query);
    };

    if (isManual) {
      if (await existingConflict(base)) {
        throw new ConflictException(
          `The URL slug "${base}" is already used by another blog post. Please choose a unique slug.`,
        );
      }
      return base;
    }

    let candidate = base;
    let counter = 2;
    while (await existingConflict(candidate)) {
      candidate = `${base}-${counter++}`;
    }
    return candidate;
  }

  private resolvePublishingState(
    status?: BlogStatus,
    isPublished?: boolean,
    publishedAt?: string | Date | null,
    scheduledAt?: string | Date | null,
  ): {
    status: BlogStatus;
    isPublished: boolean;
    publishedAt: Date | null;
    scheduledAt: Date | null;
  } {
    let resolvedStatus = status;
    if (!resolvedStatus) {
      resolvedStatus =
        isPublished === true ? BlogStatus.PUBLISHED : BlogStatus.DRAFT;
    }

    if (resolvedStatus === BlogStatus.SCHEDULED) {
      const targetSchedule = scheduledAt ? new Date(scheduledAt) : null;
      if (!targetSchedule || Number.isNaN(targetSchedule.getTime())) {
        throw new BadRequestException(
          'A valid scheduled publish date and time is required when status is Scheduled.',
        );
      }
      if (targetSchedule.getTime() <= Date.now()) {
        return {
          status: BlogStatus.PUBLISHED,
          isPublished: true,
          publishedAt: targetSchedule,
          scheduledAt: targetSchedule,
        };
      }
      return {
        status: BlogStatus.SCHEDULED,
        isPublished: false,
        publishedAt: null,
        scheduledAt: targetSchedule,
      };
    }

    if (resolvedStatus === BlogStatus.PUBLISHED) {
      const pubDate = publishedAt ? new Date(publishedAt) : new Date();
      return {
        status: BlogStatus.PUBLISHED,
        isPublished: true,
        publishedAt: Number.isNaN(pubDate.getTime()) ? new Date() : pubDate,
        scheduledAt: null,
      };
    }

    return {
      status: BlogStatus.DRAFT,
      isPublished: false,
      publishedAt: publishedAt ? new Date(publishedAt) : null,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    };
  }

  async create(createBlogDto: CreateBlogDto): Promise<BlogDocument> {
    const slug = await this.resolveUniqueSlug(
      createBlogDto.slug,
      createBlogDto.title,
    );

    const publishing = this.resolvePublishingState(
      createBlogDto.status,
      createBlogDto.isPublished,
      createBlogDto.publishedAt,
      createBlogDto.scheduledAt,
    );

    const imageAlt = (createBlogDto.imageAlt || '').trim();
    if (publishing.status === BlogStatus.PUBLISHED && !imageAlt) {
      throw new BadRequestException(
        'Cover image alt text is required before publishing a blog post.',
      );
    }

    const sanitizedContent = sanitizeRichTextHtml(createBlogDto.content);
    const { html: contentWithIds, tableOfContents } =
      injectHeadingIds(sanitizedContent);
    const readingStats = calculateReadingStats(contentWithIds);
    const siteUrl = this.getSiteUrl();

    const canonicalUrl =
      createBlogDto.canonicalUrl?.trim() || `${siteUrl}/blog/${slug}`;

    const isDraftOrScheduled = publishing.status !== BlogStatus.PUBLISHED;

    const rawDto: Record<string, any> = Object.assign({}, createBlogDto);
    const created = new this.blogModel({
      ...rawDto,
      title: createBlogDto.title.trim(),
      slug,
      previousSlugs: [],
      category: createBlogDto.category?.trim() || 'Taxation',
      tags: (createBlogDto.tags || []).map((t) => t.trim()).filter(Boolean),
      excerpt: createBlogDto.excerpt.trim(),
      content: contentWithIds,
      tableOfContents,
      wordCount: readingStats.wordCount,
      readingTimeMinutes:
        createBlogDto.readingTimeMinutes || readingStats.readingTimeMinutes,
      readTime: createBlogDto.readTime?.trim() || readingStats.readTime,
      image:
        createBlogDto.image?.trim() ||
        'https://images.unsplash.com/photo-1554224155-1696413565d3?q=80&w=2070&auto=format&fit=crop',
      imageAlt,
      imageTitle: createBlogDto.imageTitle?.trim() || '',
      imageCaption: createBlogDto.imageCaption?.trim() || '',
      imageWidth: createBlogDto.imageWidth ?? null,
      imageHeight: createBlogDto.imageHeight ?? null,
      author: createBlogDto.author?.trim() || 'CA Shobhit Jain',
      authorDesignation:
        createBlogDto.authorDesignation?.trim() || 'Chartered Accountant',
      status: publishing.status,
      isPublished: publishing.isPublished,
      isFeatured: Boolean(createBlogDto.isFeatured),
      publishedAt: publishing.publishedAt,
      scheduledAt: publishing.scheduledAt,
      seoTitle: createBlogDto.seoTitle?.trim() || '',
      seoDescription: createBlogDto.seoDescription?.trim() || '',
      focusKeyword: createBlogDto.focusKeyword?.trim() || '',
      secondaryKeywords: (createBlogDto.secondaryKeywords || [])
        .map((k) => k.trim())
        .filter(Boolean),
      canonicalUrl,
      robotsIndex: isDraftOrScheduled
        ? false
        : createBlogDto.robotsIndex !== false,
      robotsFollow: createBlogDto.robotsFollow !== false,
      noArchive: Boolean(createBlogDto.noArchive),
      ogTitle: createBlogDto.ogTitle?.trim() || '',
      ogDescription: createBlogDto.ogDescription?.trim() || '',
      ogImage: createBlogDto.ogImage?.trim() || '',
      twitterCardType:
        createBlogDto.twitterCardType || TwitterCardType.SUMMARY_LARGE_IMAGE,
      twitterTitle: createBlogDto.twitterTitle?.trim() || '',
      twitterDescription: createBlogDto.twitterDescription?.trim() || '',
      twitterImage: createBlogDto.twitterImage?.trim() || '',
    });

    return created.save();
  }

  async findAllPublic(query?: {
    category?: string;
    search?: string;
    featured?: boolean;
    tag?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    items: BlogDocument[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    await this.publishDueScheduledBlogs();

    const conditions: Record<string, any>[] = [this.getPublishedFilter()];

    if (query?.category && query.category !== 'ALL') {
      conditions.push({ category: query.category });
    }

    if (query?.featured) {
      conditions.push({ isFeatured: true });
    }

    if (query?.tag && query.tag.trim()) {
      conditions.push({ tags: query.tag.trim() });
    }

    if (query?.search && query.search.trim()) {
      const searchRegex = new RegExp(
        query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i',
      );
      conditions.push({
        $or: [
          { title: searchRegex },
          { excerpt: searchRegex },
          { category: searchRegex },
          { tags: searchRegex },
        ],
      });
    }

    const filter =
      conditions.length === 1 ? conditions[0] : { $and: conditions };

    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(query?.limit) || 12));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.blogModel
        .find(filter)
        .sort({ isFeatured: -1, publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.blogModel.countDocuments(filter).exec(),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async findFeaturedPublic(limit = 3): Promise<BlogDocument[]> {
    await this.publishDueScheduledBlogs();
    return this.blogModel
      .find({
        $and: [this.getPublishedFilter(), { isFeatured: true }],
      })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(limit)
      .exec();
  }

  async getPublicCategories(): Promise<{ category: string; count: number }[]> {
    await this.publishDueScheduledBlogs();
    const results = await this.blogModel
      .aggregate([
        { $match: this.getPublishedFilter() },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ])
      .exec();

    return results.map((r) => ({
      category: r._id || 'Taxation',
      count: r.count,
    }));
  }

  async findAllAdmin(query?: {
    category?: string;
    status?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    sortBy?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminBlogListResult> {
    await this.publishDueScheduledBlogs();

    const conditions: Record<string, any>[] = [];

    if (query?.category && query.category !== 'ALL') {
      conditions.push({ category: query.category });
    }

    if (query?.status && query.status !== 'ALL') {
      if (query.status === BlogStatus.PUBLISHED) {
        conditions.push(this.getPublishedFilter());
      } else if (query.status === 'featured') {
        conditions.push({ isFeatured: true });
      } else {
        conditions.push({ status: query.status });
      }
    }

    if (query?.dateFrom || query?.dateTo) {
      const dateFilter: Record<string, Date> = {};
      if (query.dateFrom) dateFilter.$gte = new Date(query.dateFrom);
      if (query.dateTo) {
        const end = new Date(query.dateTo);
        end.setHours(23, 59, 59, 999);
        dateFilter.$lte = end;
      }
      conditions.push({
        $or: [
          { publishedAt: dateFilter },
          { publishedAt: null, createdAt: dateFilter },
        ],
      });
    }

    if (query?.search && query.search.trim()) {
      const searchRegex = new RegExp(
        query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i',
      );
      conditions.push({
        $or: [
          { title: searchRegex },
          { slug: searchRegex },
          { excerpt: searchRegex },
          { category: searchRegex },
          { author: searchRegex },
          { focusKeyword: searchRegex },
        ],
      });
    }

    const filter =
      conditions.length === 0
        ? {}
        : conditions.length === 1
          ? conditions[0]
          : { $and: conditions };

    let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
    if (query?.sortBy === 'oldest') sortOption = { createdAt: 1 };
    if (query?.sortBy === 'title_asc') sortOption = { title: 1 };
    if (query?.sortBy === 'title_desc') sortOption = { title: -1 };
    if (query?.sortBy === 'published_desc')
      sortOption = { publishedAt: -1, createdAt: -1 };

    const page = Math.max(1, Number(query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
    const skip = (page - 1) * limit;

    const [items, total, allCount, pubCount, draftCount, schedCount, featCount] =
      await Promise.all([
        this.blogModel
          .find(filter)
          .sort(sortOption)
          .skip(skip)
          .limit(limit)
          .exec(),
        this.blogModel.countDocuments(filter).exec(),
        this.blogModel.countDocuments().exec(),
        this.blogModel.countDocuments(this.getPublishedFilter()).exec(),
        this.blogModel
          .countDocuments({
            $or: [
              { status: BlogStatus.DRAFT },
              { status: { $exists: false }, isPublished: false },
            ],
          })
          .exec(),
        this.blogModel
          .countDocuments({ status: BlogStatus.SCHEDULED })
          .exec(),
        this.blogModel.countDocuments({ isFeatured: true }).exec(),
      ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        stats: {
          total: allCount,
          published: pubCount,
          draft: draftCount,
          scheduled: schedCount,
          featured: featCount,
        },
      },
    };
  }

  /**
   * Public detail fetch: strictly enforces published status, handles 301 redirect history,
   * and returns related / adjacent published articles.
   */
  async findOnePublic(idOrSlug: string): Promise<{
    _redirect?: boolean;
    redirectToSlug?: string;
    blog: BlogDocument;
    relatedBlogs: BlogDocument[];
    previousBlog: { title: string; slug: string } | null;
    nextBlog: { title: string; slug: string } | null;
  }> {
    await this.publishDueScheduledBlogs();

    const publishedFilter = this.getPublishedFilter();
    let blog: BlogDocument | null = null;

    if (isValidObjectId(idOrSlug)) {
      blog = await this.blogModel
        .findOne({ $and: [{ _id: idOrSlug }, publishedFilter] })
        .exec();
    }

    if (!blog) {
      blog = await this.blogModel
        .findOne({ $and: [{ slug: idOrSlug.toLowerCase() }, publishedFilter] })
        .exec();
    }

    // Check previousSlugs for automatic 301 redirect
    if (!blog) {
      const redirected = await this.blogModel
        .findOne({
          $and: [{ previousSlugs: idOrSlug.toLowerCase() }, publishedFilter],
        })
        .exec();

      if (redirected) {
        return {
          _redirect: true,
          redirectToSlug: redirected.slug,
          blog: redirected,
          relatedBlogs: [],
          previousBlog: null,
          nextBlog: null,
        };
      }

      throw new NotFoundException(`Blog post "${idOrSlug}" not found`);
    }

    // Related + prev/next published blogs
    const currentDate = blog.publishedAt || (blog as any).createdAt || new Date();
    const [sameCategoryRelated, prevDoc, nextDoc] = await Promise.all([
      this.blogModel
        .find({
          $and: [
            publishedFilter,
            { _id: { $ne: blog._id } },
            { category: blog.category },
          ],
        })
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(3)
        .select('title slug category excerpt image imageAlt author readTime publishedAt createdAt')
        .exec(),
      this.blogModel
        .findOne({
          $and: [
            publishedFilter,
            { _id: { $ne: blog._id } },
            {
              $or: [
                { publishedAt: { $lt: currentDate } },
                { publishedAt: null, createdAt: { $lt: currentDate } },
              ],
            },
          ],
        })
        .sort({ publishedAt: -1, createdAt: -1 })
        .select('title slug')
        .exec(),
      this.blogModel
        .findOne({
          $and: [
            publishedFilter,
            { _id: { $ne: blog._id } },
            {
              $or: [
                { publishedAt: { $gt: currentDate } },
                { publishedAt: null, createdAt: { $gt: currentDate } },
              ],
            },
          ],
        })
        .sort({ publishedAt: 1, createdAt: 1 })
        .select('title slug')
        .exec(),
    ]);

    // Top up relatedBlogs to 3 using latest other published articles if needed
    let relatedBlogs = sameCategoryRelated;
    if (relatedBlogs.length < 3) {
      const excludedIds = [blog._id, ...relatedBlogs.map((b) => b._id)];
      const fallbackRelated = await this.blogModel
        .find({
          $and: [publishedFilter, { _id: { $nin: excludedIds } }],
        })
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(3 - relatedBlogs.length)
        .select('title slug category excerpt image imageAlt author readTime publishedAt createdAt')
        .exec();
      relatedBlogs = [...relatedBlogs, ...fallbackRelated];
    }

    return {
      _redirect: false,
      blog,
      relatedBlogs,
      previousBlog: prevDoc ? { title: prevDoc.title, slug: prevDoc.slug } : null,
      nextBlog: nextDoc ? { title: nextDoc.title, slug: nextDoc.slug } : null,
    };
  }

  /**
   * Admin preview/edit fetch: allows viewing drafts and scheduled articles when authenticated.
   */
  async findOneAdmin(idOrSlug: string): Promise<BlogDocument> {
    let blog: BlogDocument | null = null;

    if (isValidObjectId(idOrSlug)) {
      blog = await this.blogModel.findById(idOrSlug).exec();
    }
    if (!blog) {
      blog = await this.blogModel
        .findOne({ slug: idOrSlug.toLowerCase() })
        .exec();
    }
    if (!blog) {
      throw new NotFoundException(`Blog post "${idOrSlug}" not found`);
    }
    return blog;
  }

  async update(
    id: string,
    updateBlogDto: UpdateBlogDto,
  ): Promise<BlogDocument> {
    const existing = await this.blogModel.findById(id).exec();
    if (!existing) {
      throw new NotFoundException(`Blog with id "${id}" not found`);
    }

    const siteUrl = this.getSiteUrl();
    const updatePayload: Record<string, any> = Object.assign({}, updateBlogDto);

    // Handle slug change & automatic 301 redirect preservation
    let nextSlug = existing.slug;
    if (
      updateBlogDto.slug !== undefined &&
      updateBlogDto.slug.trim() !== '' &&
      slugifyText(updateBlogDto.slug) !== existing.slug
    ) {
      nextSlug = await this.resolveUniqueSlug(
        updateBlogDto.slug,
        updateBlogDto.title || existing.title,
        id,
      );
      updatePayload.slug = nextSlug;

      const wasEverPublished =
        existing.status === BlogStatus.PUBLISHED ||
        existing.isPublished ||
        Boolean(existing.publishedAt);

      const previousSlugs = new Set<string>(existing.previousSlugs || []);
      if (wasEverPublished && existing.slug !== nextSlug) {
        previousSlugs.add(existing.slug);
      }
      // Prevent redirect loops by removing the new slug from previousSlugs
      previousSlugs.delete(nextSlug);
      updatePayload.previousSlugs = Array.from(previousSlugs);

      // Keep canonicalUrl aligned if it was using the old default slug URL
      const oldDefaultCanonical = `${siteUrl}/blog/${existing.slug}`;
      if (
        !updateBlogDto.canonicalUrl &&
        (!existing.canonicalUrl || existing.canonicalUrl === oldDefaultCanonical)
      ) {
        updatePayload.canonicalUrl = `${siteUrl}/blog/${nextSlug}`;
      }
    }

    // Resolve publishing status
    const targetStatusInput =
      updateBlogDto.status ||
      (updateBlogDto.isPublished !== undefined
        ? updateBlogDto.isPublished
          ? BlogStatus.PUBLISHED
          : BlogStatus.DRAFT
        : existing.status ||
          (existing.isPublished ? BlogStatus.PUBLISHED : BlogStatus.DRAFT));

    const publishing = this.resolvePublishingState(
      targetStatusInput,
      updateBlogDto.isPublished,
      updateBlogDto.publishedAt !== undefined
        ? updateBlogDto.publishedAt
        : existing.publishedAt,
      updateBlogDto.scheduledAt !== undefined
        ? updateBlogDto.scheduledAt
        : existing.scheduledAt,
    );

    const finalImageAlt =
      updateBlogDto.imageAlt !== undefined
        ? updateBlogDto.imageAlt.trim()
        : (existing.imageAlt || '').trim();

    if (publishing.status === BlogStatus.PUBLISHED && !finalImageAlt) {
      throw new BadRequestException(
        'Cover image alt text is required before publishing a blog post.',
      );
    }

    updatePayload.status = publishing.status;
    updatePayload.isPublished = publishing.isPublished;
    updatePayload.publishedAt = publishing.publishedAt;
    updatePayload.scheduledAt = publishing.scheduledAt;

    if (publishing.status !== BlogStatus.PUBLISHED) {
      updatePayload.robotsIndex = false;
    } else if (updateBlogDto.robotsIndex !== undefined) {
      updatePayload.robotsIndex = updateBlogDto.robotsIndex;
    } else if (existing.status !== BlogStatus.PUBLISHED) {
      // Newly published post defaults to index: true unless explicitly disabled
      updatePayload.robotsIndex = true;
    }

    // Sanitize content and recalculate TOC / reading stats when content is updated
    if (updateBlogDto.content !== undefined) {
      const sanitizedContent = sanitizeRichTextHtml(updateBlogDto.content);
      const { html: contentWithIds, tableOfContents } =
        injectHeadingIds(sanitizedContent);
      const readingStats = calculateReadingStats(contentWithIds);
      updatePayload.content = contentWithIds;
      updatePayload.tableOfContents = tableOfContents;
      updatePayload.wordCount = readingStats.wordCount;
      updatePayload.readingTimeMinutes =
        updateBlogDto.readingTimeMinutes || readingStats.readingTimeMinutes;
      if (!updateBlogDto.readTime) {
        updatePayload.readTime = readingStats.readTime;
      }
    }

    if (updateBlogDto.tags) {
      updatePayload.tags = updateBlogDto.tags
        .map((t) => t.trim())
        .filter(Boolean);
    }

    if (updateBlogDto.secondaryKeywords) {
      updatePayload.secondaryKeywords = updateBlogDto.secondaryKeywords
        .map((k) => k.trim())
        .filter(Boolean);
    }

    if (updateBlogDto.canonicalUrl !== undefined && !updateBlogDto.canonicalUrl.trim()) {
      updatePayload.canonicalUrl = `${siteUrl}/blog/${nextSlug}`;
    }

    const updated = await this.blogModel
      .findByIdAndUpdate(id, { $set: updatePayload }, { new: true })
      .exec();

    if (!updated) {
      throw new NotFoundException(`Blog with id "${id}" not found`);
    }

    return updated;
  }

  async publish(id: string): Promise<BlogDocument> {
    const existing = await this.blogModel.findById(id).exec();
    if (!existing) {
      throw new NotFoundException(`Blog with id "${id}" not found`);
    }

    if (!(existing.imageAlt || '').trim()) {
      throw new BadRequestException(
        'Cannot publish without cover image alt text. Please edit the blog and add descriptive alt text first.',
      );
    }

    const updated = await this.blogModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            status: BlogStatus.PUBLISHED,
            isPublished: true,
            publishedAt: existing.publishedAt || new Date(),
            scheduledAt: null,
            robotsIndex: true,
          },
        },
        { new: true },
      )
      .exec();

    return updated!;
  }

  async unpublish(id: string): Promise<BlogDocument> {
    const updated = await this.blogModel
      .findByIdAndUpdate(
        id,
        {
          $set: {
            status: BlogStatus.DRAFT,
            isPublished: false,
            robotsIndex: false,
          },
        },
        { new: true },
      )
      .exec();

    if (!updated) {
      throw new NotFoundException(`Blog with id "${id}" not found`);
    }
    return updated;
  }

  async bulkAction(
    ids: string[],
    action: BulkBlogActionType,
  ): Promise<{ affectedCount: number; action: BulkBlogActionType }> {
    if (action === BulkBlogActionType.DELETE) {
      const res = await this.blogModel
        .deleteMany({ _id: { $in: ids } })
        .exec();
      return { affectedCount: res.deletedCount || 0, action };
    }

    if (action === BulkBlogActionType.UNPUBLISH) {
      const res = await this.blogModel
        .updateMany(
          { _id: { $in: ids } },
          {
            $set: {
              status: BlogStatus.DRAFT,
              isPublished: false,
              robotsIndex: false,
            },
          },
        )
        .exec();
      return { affectedCount: res.modifiedCount || 0, action };
    }

    // Bulk publish only blogs that have imageAlt (or report published count)
    const eligibleBlogs = await this.blogModel
      .find({ _id: { $in: ids }, imageAlt: { $nin: ['', null] } })
      .select('_id publishedAt')
      .exec();

    if (eligibleBlogs.length === 0) {
      throw new BadRequestException(
        'Selected blogs must have cover image alt text before publishing.',
      );
    }

    let modified = 0;
    for (const b of eligibleBlogs) {
      await this.blogModel
        .updateOne(
          { _id: b._id },
          {
            $set: {
              status: BlogStatus.PUBLISHED,
              isPublished: true,
              publishedAt: b.publishedAt || new Date(),
              scheduledAt: null,
              robotsIndex: true,
            },
          },
        )
        .exec();
      modified++;
    }

    return { affectedCount: modified, action };
  }

  async remove(id: string): Promise<{ deleted: boolean; id: string }> {
    const result = await this.blogModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`Blog with id "${id}" not found`);
    }
    return { deleted: true, id };
  }

  async findAllIndexableForSitemap(): Promise<BlogDocument[]> {
    await this.publishDueScheduledBlogs();
    return this.blogModel
      .find({
        $and: [
          this.getPublishedFilter(),
          { robotsIndex: { $ne: false } },
        ],
      })
      .sort({ publishedAt: -1, updatedAt: -1 })
      .select('slug category publishedAt updatedAt createdAt canonicalUrl')
      .exec();
  }

  async seedDefaultsIfEmpty(): Promise<void> {
    const count = await this.blogModel.countDocuments().exec();
    if (count > 0) return;

    const siteUrl = this.getSiteUrl();

    const initialBlogs: CreateBlogDto[] = [
      {
        title: 'Understanding GST for Small Businesses: A Complete Guide',
        slug: 'understanding-gst-small-businesses',
        category: 'Taxation',
        tags: ['GST', 'Small Business', 'Tax Compliance'],
        excerpt:
          'Navigate the complexities of GST with our comprehensive guide tailored for small business owners in India.',
        content: `<h2>Why is GST Compliance Important for Small Businesses?</h2>
<p>Understanding the Goods and Services Tax (GST) is crucial for small businesses operating in India. GST is a destination-based indirect tax that replaced VAT, Service Tax, and Excise Duty. Proper GST compliance builds credibility with enterprise customers and unlocks Input Tax Credit (ITC) to reduce overall tax outflow.</p>
<h3>Key Benefits of Timely GST Filing</h3>
<p>Accurate return filing (GSTR-1 and GSTR-3B) ensures uninterrupted Input Tax Credit flow, prevents late fees or interest penalties, and keeps your business audit-ready.</p>
<h2>Step-by-Step GST Registration Process</h2>
<ul>
<li>Evaluate turnover thresholds and mandatory registration criteria for interstate supply.</li>
<li>Prepare PAN, Aadhaar, business constitution proof, and registered office address documents.</li>
<li>Submit the online application through the official GST portal and complete Aadhaar authentication.</li>
<li>Receive your 15-digit Goods and Services Tax Identification Number (GSTIN).</li>
</ul>`,
        image:
          'https://images.unsplash.com/photo-1554224155-1696413565d3?q=80&w=2070&auto=format&fit=crop',
        imageAlt:
          'Financial documents, calculator, and GST tax compliance worksheets for small business owners',
        author: 'CA Shobhit Jain',
        authorDesignation: 'Chartered Accountant & Tax Advisor',
        status: BlogStatus.PUBLISHED,
        isPublished: true,
        isFeatured: true,
        seoTitle: 'GST Guide for Small Businesses in India | CA Shobhit Jain',
        seoDescription:
          'Learn GST registration, Input Tax Credit (ITC), and return filing compliance for Indian small businesses with expert Chartered Accountant insights.',
        focusKeyword: 'GST for small businesses',
        secondaryKeywords: ['GST registration India', 'Input Tax Credit', 'GST compliance'],
        canonicalUrl: `${siteUrl}/blog/understanding-gst-small-businesses`,
        robotsIndex: true,
        robotsFollow: true,
      },
      {
        title: 'Tax Saving Strategies for NRIs: Maximize Your Returns',
        slug: 'tax-saving-strategies-nris',
        category: 'NRI Services',
        tags: ['NRI', 'Tax Saving', 'DTAA', 'Form 15CA'],
        excerpt:
          'Learn about the best tax-saving investment options available for Non-Resident Indians to optimize their financial portfolio.',
        content: `<h2>Managing Indian Tax Liabilities as an NRI</h2>
<p>Non-Resident Indians (NRIs) earning rental income, capital gains, or interest in India must align their investments with Income Tax Act provisions and RBI FEMA guidelines.</p>
<h3>Top Tax-Saving Instruments for NRIs</h3>
<p>NRIs can optimize taxable income through eligible Section 80C deductions, NRE fixed deposit tax exemptions, and structured capital gains planning under Section 54.</p>
<h2>Leveraging the Double Taxation Avoidance Agreement (DTAA)</h2>
<p>India has signed DTAA treaties with major global jurisdictions. Submitting a valid Tax Residency Certificate (TRC) and Form 10F helps prevent double taxation and lowers TDS rates on Indian income.</p>`,
        image:
          'https://i.pinimg.com/736x/30/d7/25/30d7252986030f7782b45c2e435dcd2f.jpg',
        imageAlt:
          'Global financial planning and NRI tax saving strategy consultation desk',
        author: 'CA Shobhit Jain',
        authorDesignation: 'Chartered Accountant & NRI Tax Specialist',
        status: BlogStatus.PUBLISHED,
        isPublished: true,
        isFeatured: false,
        seoTitle: 'Tax Saving Strategies for NRIs in India | CA Shobhit Jain',
        seoDescription:
          'Discover lawful tax saving options for NRIs in India including DTAA relief, NRE interest exemptions, and capital gains repatriation guidance.',
        focusKeyword: 'NRI tax saving strategies',
        secondaryKeywords: ['DTAA India', 'NRI taxation', 'Form 15CA 15CB'],
        canonicalUrl: `${siteUrl}/blog/tax-saving-strategies-nris`,
        robotsIndex: true,
        robotsFollow: true,
      },
      {
        title: 'Why Your Startup Needs a Virtual CFO in 2024',
        slug: 'why-startup-needs-virtual-cfo',
        category: 'Business Growth',
        tags: ['Virtual CFO', 'Startups', 'Cash Flow'],
        excerpt:
          'Discover how a Virtual CFO can provide high-level financial strategy and guidance without the cost of a full-time executive.',
        content: `<h2>Strategic Financial Leadership Without Full-Time Overhead</h2>
<p>Growing startups face complex challenges across cash burn management, unit economics, statutory compliance, and investor due diligence. A Virtual CFO delivers senior financial governance on a flexible engagement model.</p>
<h3>Core Responsibilities of a Virtual CFO</h3>
<ul>
<li>12-month rolling cash-flow forecasting and runway tracking.</li>
<li>MIS reporting, KPI dashboards, and board presentation readiness.</li>
<li>Fundraising financial modeling, valuation support, and compliance hygiene.</li>
</ul>
<h2>When Should Founders Engage a Virtual CFO?</h2>
<p>Engaging a Virtual CFO before your seed or Series A round prevents costly cap-table, GST, or ROC compliance gaps during investor diligence.</p>`,
        image:
          'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop',
        imageAlt:
          'Startup financial dashboard showing cash flow metrics and Virtual CFO analytics',
        author: 'CA Shobhit Jain',
        authorDesignation: 'Chartered Accountant & Virtual CFO',
        status: BlogStatus.PUBLISHED,
        isPublished: true,
        isFeatured: false,
        seoTitle: 'Why Startups Need a Virtual CFO | CA Shobhit Jain',
        seoDescription:
          'Explore how Virtual CFO services help Indian startups manage cash flow, investor reporting, and regulatory compliance without full-time CFO costs.',
        focusKeyword: 'Virtual CFO for startups',
        secondaryKeywords: ['Virtual CFO India', 'startup financial modeling', 'MIS reporting'],
        canonicalUrl: `${siteUrl}/blog/why-startup-needs-virtual-cfo`,
        robotsIndex: true,
        robotsFollow: true,
      },
    ];

    for (const b of initialBlogs) {
      await this.create(b);
    }
  }
}
