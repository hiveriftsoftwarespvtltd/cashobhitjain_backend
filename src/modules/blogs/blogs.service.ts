import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CreateBlogDto } from './dto/create-blog.dto.js';
import { UpdateBlogDto } from './dto/update-blog.dto.js';
import { Blog, BlogDocument } from './schemas/blog.schema.js';

@Injectable()
export class BlogsService {
  constructor(
    @InjectModel(Blog.name)
    private readonly blogModel: Model<BlogDocument>,
  ) {}

  private generateSlug(title: string): string {
    const baseSlug = title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `${baseSlug}-${randomSuffix}`;
  }

  async create(createBlogDto: CreateBlogDto): Promise<BlogDocument> {
    const slug =
      createBlogDto.slug && createBlogDto.slug.trim()
        ? createBlogDto.slug.toLowerCase().trim().replace(/[\s_]+/g, '-')
        : this.generateSlug(createBlogDto.title);

    const created = new this.blogModel({
      ...createBlogDto,
      slug,
      category: createBlogDto.category || 'Taxation',
      author: createBlogDto.author || 'CA Shobhit Jain',
      readTime: createBlogDto.readTime || '5 min read',
      isPublished:
        createBlogDto.isPublished !== undefined
          ? createBlogDto.isPublished
          : true,
      tags: createBlogDto.tags || [],
    });

    return created.save();
  }

  async findAll(query?: {
    category?: string;
    search?: string;
    publishedOnly?: boolean;
  }): Promise<BlogDocument[]> {
    const filter: Record<string, any> = {};

    if (query?.publishedOnly) {
      filter.isPublished = true;
    }

    if (query?.category && query.category !== 'ALL') {
      filter.category = query.category;
    }

    if (query?.search && query.search.trim()) {
      const searchRegex = new RegExp(query.search.trim(), 'i');
      filter.$or = [
        { title: searchRegex },
        { excerpt: searchRegex },
        { category: searchRegex },
      ];
    }

    return this.blogModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  async findOne(idOrSlug: string): Promise<BlogDocument> {
    let blog: BlogDocument | null = null;

    if (isValidObjectId(idOrSlug)) {
      blog = await this.blogModel.findById(idOrSlug).exec();
    }

    if (!blog) {
      blog = await this.blogModel.findOne({ slug: idOrSlug }).exec();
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

    if (updateBlogDto.title && !updateBlogDto.slug) {
      // Keep existing slug unless explicitly changed
    }

    const updated = await this.blogModel
      .findByIdAndUpdate(id, { $set: updateBlogDto }, { new: true })
      .exec();

    if (!updated) {
      throw new NotFoundException(`Blog with id "${id}" not found`);
    }

    return updated;
  }

  async remove(id: string): Promise<{ deleted: boolean; id: string }> {
    const result = await this.blogModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`Blog with id "${id}" not found`);
    }
    return { deleted: true, id };
  }

  async seedDefaultsIfEmpty(): Promise<void> {
    const count = await this.blogModel.countDocuments().exec();
    if (count > 0) return;

    const initialBlogs: CreateBlogDto[] = [
      {
        title: 'Understanding GST for Small Businesses: A Complete Guide',
        slug: 'understanding-gst-small-businesses',
        category: 'Taxation',
        excerpt:
          'Navigate the complexities of GST with our comprehensive guide tailored for small business owners in India.',
        content: `Understanding the Goods and Services Tax (GST) is crucial for small businesses operating in India. GST is a destination-based tax that replaced various indirect taxes like VAT, Service Tax, and Excise Duty.

Why is GST Compliance Important?
GST compliance is not just a legal requirement but also a way to build credibility with your customers and suppliers. It allows you to claim input tax credit (ITC), which can significantly reduce your tax liability. Accurate GST filing ensures transparency and avoids penalties and legal issues.

Key Steps for GST Registration:
1. Determine if your business meets the turnover threshold for mandatory registration.
2. Gather necessary documents like PAN, Aadhaar, and business registration proof.
3. Register online through the GST portal.
4. Receive your Goods and Services Tax Identification Number (GSTIN).`,
        image:
          'https://images.unsplash.com/photo-1554224155-1696413565d3?q=80&w=2070&auto=format&fit=crop',
        author: 'CA Shobhit Jain',
        isPublished: true,
        readTime: '6 min read',
        tags: ['GST', 'Small Business', 'Tax Compliance'],
      },
      {
        title: 'Tax Saving Strategies for NRIs: Maximize Your Returns',
        slug: 'tax-saving-strategies-nris',
        category: 'NRI Services',
        excerpt:
          'Learn about the best tax-saving investment options available for Non-Resident Indians to optimize their financial portfolio.',
        content: `Non-Resident Indians (NRIs) often struggle with managing their finances and tax liabilities in India. This article explores effective tax-saving strategies tailored for NRIs, helping them maximize their returns while staying compliant with Indian tax laws.

Top Tax-Saving Investment Options:
NRIs can invest in several tax-saving instruments in India to reduce their taxable income. Some popular options include public provident funds (PPF), equity-linked saving schemes (ELSS), and unit-linked insurance plans (ULIPs). Each of these options has unique features and benefits, so it's essential to choose the one that aligns with your financial goals.

Double Taxation Avoidance Agreement (DTAA):
Understanding the DTAA is crucial for NRIs to avoid paying tax on the same income in both India and their country of residence. India has signed DTAA with several countries, providing relief from double taxation through tax credits or exemptions.`,
        image:
          'https://i.pinimg.com/736x/30/d7/25/30d7252986030f7782b45c2e435dcd2f.jpg',
        author: 'CA Shobhit Jain',
        isPublished: true,
        readTime: '5 min read',
        tags: ['NRI', 'Tax Saving', 'DTAA'],
      },
      {
        title: 'Why Your Startup Needs a Virtual CFO in 2024',
        slug: 'why-startup-needs-virtual-cfo',
        category: 'Business Growth',
        excerpt:
          'Discover how a Virtual CFO can provide high-level financial strategy and guidance without the cost of a full-time executive.',
        content: `Startups face unique financial challenges, from managing cash flow to securing funding. A Virtual CFO (Chief Financial Officer) offers the expertise of a seasoned financial executive on a part-time or project basis, making it an ideal solution for startups looking for strategic financial guidance without the overhead of a full-time hire.

Benefits of Hiring a Virtual CFO:
A Virtual CFO provides several benefits, including strategic financial planning, cash flow management, financial modeling, and fundraising support. They act as a strategic partner, helping you make informed decisions and achieve your business goals.

Cost-Effective Financial Expertise:
For many startups, hiring a full-time CFO is not financially feasible. A Virtual CFO offers a cost-effective alternative, giving you access to high-level financial expertise at a fraction of the cost. This allows you to focus on your core business while ensuring your finances are in good hands.`,
        image:
          'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop',
        author: 'CA Shobhit Jain',
        isPublished: true,
        readTime: '4 min read',
        tags: ['Virtual CFO', 'Startups', 'Financial Strategy'],
      },
    ];

    for (const b of initialBlogs) {
      await this.create(b);
    }
  }
}
