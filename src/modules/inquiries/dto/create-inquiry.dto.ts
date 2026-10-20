import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateInquiryDto {
  @ApiPropertyOptional({ example: 'Amit Verma' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'Amit Verma' })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiProperty({ example: 'amit.verma@example.com' })
  @IsEmail({}, { message: 'Please enter a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email!: string;

  @ApiProperty({ example: '+91 9988776655' })
  @IsString()
  @IsNotEmpty({ message: 'Phone number is required' })
  phone!: string;

  @ApiProperty({ example: 'Virtual CFO Services' })
  @IsString()
  @IsNotEmpty({ message: 'Service selection is required' })
  service!: string;

  @ApiPropertyOptional({ example: 'Need consultation regarding business tax planning' })
  @IsOptional()
  @IsString()
  message?: string;
}
