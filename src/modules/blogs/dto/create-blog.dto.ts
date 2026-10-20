import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateBlogDto {
  @ApiProperty({
    example: 'Understanding GST for Small Businesses: A Complete Guide',
    description: 'Headline title of the blog post',
  })
  @IsString()
  @IsNotEmpty({ message: 'Blog title is required' })
  title!: string;

  @ApiPropertyOptional({
    example: 'understanding-gst-small-businesses',
    description: 'URL-friendly slug (auto-generated if not provided)',
  })
  @IsOptional()
  @IsString()
  slug?: string;

  @ApiPropertyOptional({
    example: 'Taxation',
    description: 'Category tag such as Taxation, NRI Services, Virtual CFO, Audit',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({
    example:
      'Navigate the complexities of GST with our comprehensive guide tailored for small business owners in India.',
    description: 'Short summary or teaser shown on preview cards',
  })
  @IsString()
  @IsNotEmpty({ message: 'Blog excerpt/summary is required' })
  excerpt!: string;

  @ApiProperty({
    example:
      'Goods and Services Tax (GST) has transformed indirect taxation in India. In this comprehensive guide...',
    description: 'Full markdown or HTML article content',
  })
  @IsString()
  @IsNotEmpty({ message: 'Blog content is required' })
  content!: string;

  @ApiPropertyOptional({
    example:
      'https://images.unsplash.com/photo-1554224155-1696413565d3?q=80&w=2070&auto=format&fit=crop',
    description: 'Featured cover image URL',
  })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({
    example: 'CA Shobhit Jain',
    description: 'Author name',
  })
  @IsOptional()
  @IsString()
  author?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether the blog is publicly visible or saved as draft',
  })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @ApiPropertyOptional({
    example: '5 min read',
    description: 'Estimated reading time',
  })
  @IsOptional()
  @IsString()
  readTime?: string;

  @ApiPropertyOptional({
    example: ['GST', 'Tax', 'Small Business'],
    description: 'Array of relevant search tags',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
