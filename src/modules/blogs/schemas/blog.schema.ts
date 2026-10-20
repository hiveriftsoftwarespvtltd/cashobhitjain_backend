import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, HydratedDocument } from 'mongoose';

export type BlogDocument = HydratedDocument<Blog>;

@Schema({ timestamps: true, versionKey: false })
export class Blog extends Document {
  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ required: true, trim: true, lowercase: true, index: true })
  slug!: string;

  @Prop({ required: true, trim: true, default: 'Taxation' })
  category!: string;

  @Prop({ required: true, trim: true })
  excerpt!: string;

  @Prop({ required: true, trim: true })
  content!: string;

  @Prop({
    trim: true,
    default:
      'https://images.unsplash.com/photo-1554224155-1696413565d3?q=80&w=2070&auto=format&fit=crop',
  })
  image!: string;

  @Prop({ trim: true, default: 'CA Shobhit Jain' })
  author!: string;

  @Prop({ default: true })
  isPublished!: boolean;

  @Prop({ trim: true, default: '5 min read' })
  readTime!: string;

  @Prop({ type: [String], default: [] })
  tags!: string[];
}

export const BlogSchema = SchemaFactory.createForClass(Blog);

BlogSchema.index({ createdAt: -1 });
BlogSchema.index({ category: 1 });
