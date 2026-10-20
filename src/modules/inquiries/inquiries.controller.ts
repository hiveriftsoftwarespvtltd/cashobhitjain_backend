import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { CreateInquiryDto } from './dto/create-inquiry.dto.js';
import { InquiriesService } from './inquiries.service.js';

@ApiTags('Inquiries')
@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit contact inquiry form from website' })
  @ResponseMessage('Thank you! Your message has been received. Our team will contact you shortly.')
  create(@Body() createInquiryDto: CreateInquiryDto) {
    return this.inquiriesService.create(createInquiryDto);
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve client inquiries for admin dashboard' })
  @ResponseMessage('Inquiries retrieved successfully')
  findAll() {
    return this.inquiriesService.findAll();
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete inquiry by ID' })
  @ResponseMessage('Inquiry deleted successfully')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.inquiriesService.remove(id);
  }
}
