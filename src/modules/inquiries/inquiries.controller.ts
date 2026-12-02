import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RateLimit, RateLimitGuard } from '../../common/guards/rate-limit.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { CreateInquiryDto } from './dto/create-inquiry.dto.js';
import { InquiriesService } from './inquiries.service.js';

@ApiTags('Inquiries')
@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly inquiriesService: InquiriesService) {}

  @Post()
  @UseGuards(RateLimitGuard)
  @RateLimit(10, 60_000)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit contact inquiry form from website' })
  @ResponseMessage('Thank you! Your message has been received. Our team will contact you shortly.')
  create(@Body() createInquiryDto: CreateInquiryDto) {
    return this.inquiriesService.create(createInquiryDto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Retrieve client inquiries for admin dashboard' })
  @ResponseMessage('Inquiries retrieved successfully')
  findAll() {
    return this.inquiriesService.findAll();
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete inquiry by ID' })
  @ResponseMessage('Inquiry deleted successfully')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.inquiriesService.remove(id);
  }
}
