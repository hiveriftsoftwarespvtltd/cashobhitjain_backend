import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateInquiryDto } from './dto/create-inquiry.dto.js';
import { Inquiry, InquiryDocument } from './schemas/inquiry.schema.js';

@Injectable()
export class InquiriesService {
  constructor(
    @InjectModel(Inquiry.name)
    private readonly inquiryModel: Model<InquiryDocument>,
  ) {}

  async create(createInquiryDto: CreateInquiryDto): Promise<InquiryDocument> {
    const fullName =
      createInquiryDto.fullName || createInquiryDto.name || 'Anonymous Client';

    const created = new this.inquiryModel({
      fullName,
      email: createInquiryDto.email.toLowerCase().trim(),
      phone: createInquiryDto.phone.trim(),
      service: createInquiryDto.service.trim(),
      message: createInquiryDto.message || '',
    });

    return created.save();
  }

  async findAll(): Promise<InquiryDocument[]> {
    return this.inquiryModel.find().sort({ createdAt: -1 }).limit(100).exec();
  }

  async remove(id: string): Promise<{ deleted: boolean; id: string }> {
    const result = await this.inquiryModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`Inquiry with id "${id}" not found`);
    }
    return { deleted: true, id };
  }
}
