import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, HydratedDocument } from 'mongoose';

export type BlogDocument = HydratedDocument<Blog>;

export enum BlogStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  SCHEDULED = 'scheduled',
}

export enum TwitterCardType {
  SUMMARY = 'summary',
  SUMMARY_LARGE_IMAGE = 'summary_large_image',
}

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

@Schema({ timestamps: true, versionKey: false })
export class Blog extends Document {
  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ required: true, trim: true, lowercase: true, unique: true })
  slug!: string;

  @Prop({ type: [String], default: [], index: true })
  previousSlugs!: string[];

  @Prop({ required: true, trim: true, default: 'Taxation' })
  category!: string;

  @Prop({ type: [String], default: [] })
  tags!: string[];

  @Prop({ required: true, trim: true })
  excerpt!: string;

  @Prop({ required: true })
  content!: string;

  @Prop({
    trim: true,
    default:
      'https://images.unsplash.com/photo-1554224155-1696413565d3?q=80&w=2070&auto=format&fit=crop',
  })
  image!: string;

  @Prop({ trim: true, default: '' })
  imageAlt!: string;

  @Prop({ trim: true, default: '' })
  imageTitle?: string;

  @Prop({ trim: true, default: '' })
  imageCaption?: string;

  @Prop({ type: Number, default: null })
  imageWidth?: number | null;

  @Prop({ type: Number, default: null })
  imageHeight?: number | null;

  @Prop({ trim: true, default: 'CA Shobhit Jain' })
  author!: string;

  @Prop({ trim: true, default: 'Chartered Accountant' })
  authorDesignation!: string;

  @Prop({
    required: true,
    enum: BlogStatus,
    default: BlogStatus.DRAFT,
  })
  status!: BlogStatus;

  @Prop({ default: false })
  isPublished!: boolean;

  @Prop({ default: false })
  isFeatured!: boolean;

  @Prop({ type: Date, default: null })
  publishedAt?: Date | null;

  @Prop({ type: Date, default: null })
  scheduledAt?: Date | null;

  @Prop({ trim: true, default: '5 min read' })
  readTime!: string;

  @Prop({ type: Number, default: 5 })
  readingTimeMinutes!: number;

  @Prop({ type: Number, default: 0 })
  wordCount!: number;

  @Prop({
    type: [
      {
        id: { type: String, required: true },
        text: { type: String, required: true },
        level: { type: Number, required: true },
      },
    ],
    default: [],
  })
  tableOfContents!: TocHeading[];

  // SEO Metadata
  @Prop({ trim: true, default: '' })
  seoTitle?: string;

  @Prop({ trim: true, default: '' })
  seoDescription?: string;

  @Prop({ trim: true, default: '' })
  focusKeyword?: string;

  @Prop({ type: [String], default: [] })
  secondaryKeywords!: string[];

  @Prop({ trim: true, default: '' })
  canonicalUrl?: string;

  @Prop({ default: true })
  robotsIndex!: boolean;

  @Prop({ default: true })
  robotsFollow!: boolean;

  @Prop({ default: false })
  noArchive!: boolean;

  // Open Graph
  @Prop({ trim: true, default: '' })
  ogTitle?: string;

  @Prop({ trim: true, default: '' })
  ogDescription?: string;

  @Prop({ trim: true, default: '' })
  ogImage?: string;

  // Twitter Card
  @Prop({
    enum: TwitterCardType,
    default: TwitterCardType.SUMMARY_LARGE_IMAGE,
  })
  twitterCardType!: TwitterCardType;

  @Prop({ trim: true, default: '' })
  twitterTitle?: string;

  @Prop({ trim: true, default: '' })
  twitterDescription?: string;

  @Prop({ trim: true, default: '' })
  twitterImage?: string;
}

export const BlogSchema = SchemaFactory.createForClass(Blog);

BlogSchema.index({ status: 1, publishedAt: -1 });
BlogSchema.index({ category: 1, status: 1 });
BlogSchema.index({ isFeatured: 1, status: 1 });
BlogSchema.index({ createdAt: -1 });
