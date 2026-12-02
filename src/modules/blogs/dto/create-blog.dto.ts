import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { BlogStatus, TwitterCardType } from '../schemas/blog.schema.js';

export class CreateBlogDto {
  @ApiProperty({
    example: 'Understanding GST for Small Businesses: A Complete Guide',
    description: 'Headline title of the blog post',
  })
  @IsString()
  @IsNotEmpty({ message: 'Blog title is required' })
  @MaxLength(220)
  title!: string;

  @ApiPropertyOptional({
    example: 'understanding-gst-small-businesses',
    description: 'Unique SEO-friendly URL slug (auto-generated if omitted)',
  })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiProperty({
    example: 'Taxation',
    description: 'Category name',
  })
  @IsString()
  @IsNotEmpty({ message: 'Blog category is required' })
  category!: string;

  @ApiPropertyOptional({
    example: ['GST', 'Tax', 'Small Business'],
    description: 'Array of tags',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiProperty({
    example:
      'Navigate the complexities of GST with our comprehensive guide tailored for small business owners in India.',
    description: 'Short summary/excerpt shown on blog cards and lead block',
  })
  @IsString()
  @IsNotEmpty({ message: 'Blog excerpt/summary is required' })
  @MaxLength(500)
  excerpt!: string;

  @ApiProperty({
    example: '<h2>Why GST Matters</h2><p>Details...</p>',
    description: 'Rich HTML article content (sanitized server-side)',
  })
  @IsString()
  @IsNotEmpty({ message: 'Blog content is required' })
  content!: string;

  @ApiPropertyOptional({
    example: 'https://api.cashobhitjain.com/uploads/blog-123.jpg',
    description: 'Cover image URL or /uploads relative path',
  })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({
    example: 'Chartered accountant reviewing GST compliance documents',
    description: 'Descriptive alt text for cover image (required when publishing)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  imageAlt?: string;

  @ApiPropertyOptional({ example: 'GST Compliance Guide Cover' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  imageTitle?: string;

  @ApiPropertyOptional({ example: 'Key steps for GST registration in India' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  imageCaption?: string;

  @ApiPropertyOptional({ example: 1200 })
  @IsOptional()
  @IsNumber()
  imageWidth?: number | null;

  @ApiPropertyOptional({ example: 630 })
  @IsOptional()
  @IsNumber()
  imageHeight?: number | null;

  @ApiPropertyOptional({ example: 'CA Shobhit Jain' })
  @IsOptional()
  @IsString()
  author?: string;

  @ApiPropertyOptional({ example: 'Chartered Accountant & Virtual CFO' })
  @IsOptional()
  @IsString()
  authorDesignation?: string;

  @ApiPropertyOptional({ enum: BlogStatus, default: BlogStatus.DRAFT })
  @IsOptional()
  @IsEnum(BlogStatus)
  status?: BlogStatus;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ example: '2026-12-02T10:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  publishedAt?: string | null;

  @ApiPropertyOptional({ example: '2026-12-05T10:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string | null;

  @ApiPropertyOptional({ example: '5 min read' })
  @IsOptional()
  @IsString()
  readTime?: string;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsNumber()
  readingTimeMinutes?: number;

  // SEO fields
  @ApiPropertyOptional({ example: 'GST Guide for Small Businesses | CA Shobhit Jain' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoTitle?: string;

  @ApiPropertyOptional({
    example: 'Complete GST registration, input tax credit, and return filing guide for Indian small businesses.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(320)
  seoDescription?: string;

  @ApiPropertyOptional({ example: 'GST for small businesses' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  focusKeyword?: string;

  @ApiPropertyOptional({ example: ['GST registration', 'input tax credit'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  secondaryKeywords?: string[];

  @ApiPropertyOptional({
    example: 'https://cashobhitjain.com/blog/understanding-gst-small-businesses',
  })
  @IsOptional()
  @IsString()
  @Matches(/^(|https?:\/\/[^\s]+)$/i, {
    message: 'Canonical URL must start with http:// or https://',
  })
  canonicalUrl?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  robotsIndex?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  robotsFollow?: boolean;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  noArchive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ogTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ogDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ogImage?: string;

  @ApiPropertyOptional({ enum: TwitterCardType, default: TwitterCardType.SUMMARY_LARGE_IMAGE })
  @IsOptional()
  @IsEnum(TwitterCardType)
  twitterCardType?: TwitterCardType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  twitterTitle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  twitterDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  twitterImage?: string;
}
