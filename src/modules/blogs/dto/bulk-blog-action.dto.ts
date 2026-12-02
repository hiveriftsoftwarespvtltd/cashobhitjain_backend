import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsEnum, IsMongoId } from 'class-validator';

export enum BulkBlogActionType {
  PUBLISH = 'publish',
  UNPUBLISH = 'unpublish',
  DELETE = 'delete',
}

export class BulkBlogActionDto {
  @ApiProperty({ type: [String], description: 'List of Blog IDs' })
  @IsArray()
  @ArrayNotEmpty()
  @IsMongoId({ each: true })
  ids!: string[];

  @ApiProperty({ enum: BulkBlogActionType })
  @IsEnum(BulkBlogActionType)
  action!: BulkBlogActionType;
}
