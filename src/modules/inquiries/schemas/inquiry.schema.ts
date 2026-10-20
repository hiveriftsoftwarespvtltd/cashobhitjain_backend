import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, HydratedDocument } from 'mongoose';

export type InquiryDocument = HydratedDocument<Inquiry>;

export enum InquiryStatus {
  NEW = 'NEW',
  IN_REVIEW = 'IN_REVIEW',
  CONTACTED = 'CONTACTED',
  RESOLVED = 'RESOLVED',
}

@Schema({ timestamps: true, versionKey: false })
export class Inquiry extends Document {
  @Prop({ required: true, trim: true })
  fullName!: string;

  @Prop({ required: true, trim: true, lowercase: true, index: true })
  email!: string;

  @Prop({ required: true, trim: true })
  phone!: string;

  @Prop({ required: true, trim: true })
  service!: string;

  @Prop({ trim: true, default: '' })
  message?: string;

  @Prop({
    required: true,
    enum: InquiryStatus,
    default: InquiryStatus.NEW,
    index: true,
  })
  status!: InquiryStatus;

  @Prop({ trim: true, default: '' })
  adminNotes?: string;
}

export const InquirySchema = SchemaFactory.createForClass(Inquiry);

InquirySchema.index({ createdAt: -1 });
