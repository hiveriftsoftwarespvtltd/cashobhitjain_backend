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
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import {
  RateLimit,
  RateLimitGuard,
} from '../../common/guards/rate-limit.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { BlogsService } from './blogs.service.js';
import { BulkBlogActionDto } from './dto/bulk-blog-action.dto.js';
import { CreateBlogDto } from './dto/create-blog.dto.js';
import { UpdateBlogDto } from './dto/update-blog.dto.js';

@ApiTags('Blogs')
@Controller('blogs')
export class BlogsController {
  constructor(private readonly blogsService: BlogsService) {}

  // =========================================================
  // ADMIN PROTECTED ROUTES (Require valid Admin JWT)
  // =========================================================

  @Get('admin/list')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Admin: List all blogs (drafts, scheduled, published) with pagination & stats',
  })
  @ResponseMessage('Admin blog list retrieved successfully')
  findAllAdmin(
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('sortBy') sortBy?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.blogsService.findAllAdmin({
      category,
      status,
      search,
      dateFrom,
      dateTo,
      sortBy,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 10,
    });
  }

  @Get('admin/preview/:idOrSlug')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Admin: Fetch any blog (including draft/scheduled) for editing or preview',
  })
  @ResponseMessage('Blog preview loaded successfully')
  findOneAdmin(@Param('idOrSlug') idOrSlug: string) {
    return this.blogsService.findOneAdmin(idOrSlug);
  }

  @Post()
  @UseGuards(RateLimitGuard, JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @RateLimit(30, 60_000)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Admin: Create a new blog post (draft, scheduled, or published)' })
  @ResponseMessage('Blog post created successfully')
  create(@Body() createBlogDto: CreateBlogDto) {
    return this.blogsService.create(createBlogDto);
  }

  @Post('admin/bulk-action')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin: Bulk publish, unpublish, or delete selected blogs' })
  @ResponseMessage('Bulk action completed successfully')
  bulkAction(@Body() bulkDto: BulkBlogActionDto) {
    return this.blogsService.bulkAction(bulkDto.ids, bulkDto.action);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Update an existing blog post by ID' })
  @ResponseMessage('Blog post updated successfully')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() updateBlogDto: UpdateBlogDto,
  ) {
    return this.blogsService.update(id, updateBlogDto);
  }

  @Patch(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Publish a blog post immediately' })
  @ResponseMessage('Blog post published successfully')
  publish(@Param('id', ParseObjectIdPipe) id: string) {
    return this.blogsService.publish(id);
  }

  @Patch(':id/unpublish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Unpublish a blog post (move to draft)' })
  @ResponseMessage('Blog post moved to draft')
  unpublish(@Param('id', ParseObjectIdPipe) id: string) {
    return this.blogsService.unpublish(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Admin: Delete a blog post by ID' })
  @ResponseMessage('Blog post deleted successfully')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.blogsService.remove(id);
  }

  // =========================================================
  // PUBLIC ENDPOINTS (Strictly Published Content Only)
  // =========================================================

  @Get('featured')
  @UseGuards(RateLimitGuard)
  @RateLimit(120, 60_000)
  @ApiOperation({ summary: 'Public: Get featured published blogs' })
  @ResponseMessage('Featured blog posts retrieved successfully')
  findFeatured(@Query('limit') limit?: string) {
    return this.blogsService.findFeaturedPublic(limit ? Number(limit) : 3);
  }

  @Get('categories')
  @UseGuards(RateLimitGuard)
  @RateLimit(120, 60_000)
  @ApiOperation({ summary: 'Public: Get categories with published blog counts' })
  @ResponseMessage('Blog categories retrieved successfully')
  getCategories() {
    return this.blogsService.getPublicCategories();
  }

  @Get()
  @UseGuards(RateLimitGuard)
  @RateLimit(120, 60_000)
  @ApiOperation({
    summary: 'Public: Retrieve published blog posts with optional category, search, featured & pagination',
  })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'featured', required: false, type: Boolean })
  @ApiQuery({ name: 'tag', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ResponseMessage('Published blog posts retrieved successfully')
  findAllPublic(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('featured') featured?: string,
    @Query('tag') tag?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.blogsService.findAllPublic({
      category,
      search,
      featured: featured === 'true',
      tag,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
  }

  @Get(':idOrSlug')
  @UseGuards(RateLimitGuard)
  @RateLimit(120, 60_000)
  @ApiOperation({
    summary: 'Public: Get a published blog post by slug or ID (supports automatic slug redirect detection)',
  })
  @ResponseMessage('Blog post retrieved successfully')
  findOnePublic(@Param('idOrSlug') idOrSlug: string) {
    return this.blogsService.findOnePublic(idOrSlug);
  }
}
