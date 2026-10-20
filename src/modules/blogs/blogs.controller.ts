import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { BlogsService } from './blogs.service.js';
import { CreateBlogDto } from './dto/create-blog.dto.js';
import { UpdateBlogDto } from './dto/update-blog.dto.js';

@ApiTags('Blogs')
@Controller('blogs')
export class BlogsController {
  constructor(private readonly blogsService: BlogsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new blog post' })
  @ResponseMessage('Blog post created successfully')
  create(@Body() createBlogDto: CreateBlogDto) {
    return this.blogsService.create(createBlogDto);
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve blog posts with optional category & search filter' })
  @ApiQuery({ name: 'category', required: false, description: 'Filter by category name' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term across title & excerpt' })
  @ApiQuery({ name: 'publishedOnly', required: false, type: Boolean })
  @ResponseMessage('Blog posts retrieved successfully')
  findAll(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('publishedOnly') publishedOnly?: string,
  ) {
    return this.blogsService.findAll({
      category,
      search,
      publishedOnly: publishedOnly === 'true',
    });
  }

  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Get single blog post by MongoDB ObjectId or URL slug' })
  @ResponseMessage('Blog post retrieved successfully')
  findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.blogsService.findOne(idOrSlug);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an existing blog post by ID' })
  @ResponseMessage('Blog post updated successfully')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() updateBlogDto: UpdateBlogDto,
  ) {
    return this.blogsService.update(id, updateBlogDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a blog post by ID' })
  @ResponseMessage('Blog post deleted successfully')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.blogsService.remove(id);
  }
}
