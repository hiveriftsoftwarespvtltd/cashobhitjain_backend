import { ApiProperty } from '@nestjs/swagger';

export class PaginationMetaDto {
  @ApiProperty({ example: 42, description: 'Total number of items matching query' })
  total!: number;

  @ApiProperty({ example: 1, description: 'Current page number' })
  page!: number;

  @ApiProperty({ example: 10, description: 'Number of items per page' })
  limit!: number;

  @ApiProperty({ example: 5, description: 'Total number of pages' })
  totalPages!: number;

  @ApiProperty({ example: true, description: 'Whether a next page is available' })
  hasNextPage!: boolean;

  @ApiProperty({ example: false, description: 'Whether a previous page is available' })
  hasPrevPage!: boolean;
}

export class ApiResponseDto<T = any> {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ example: 'Operation completed successfully' })
  message!: string;

  @ApiProperty()
  data!: T;

  @ApiProperty({ type: () => PaginationMetaDto, nullable: true, required: false })
  meta!: PaginationMetaDto | null;
}

export class ApiErrorItemDto {
  @ApiProperty({ example: 'email', required: false })
  field?: string;

  @ApiProperty({ example: 'email must be a valid email address' })
  message!: string;
}

export class ApiErrorResponseDto {
  @ApiProperty({ example: false })
  success: boolean = false;

  @ApiProperty({ example: 'Validation failed or resource not found' })
  message!: string;

  @ApiProperty({ example: null, nullable: true })
  data: null = null;

  @ApiProperty({ type: [ApiErrorItemDto], example: [{ field: 'email', message: 'email must be an email' }] })
  errors!: Array<ApiErrorItemDto | string>;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMetaDto;
}
