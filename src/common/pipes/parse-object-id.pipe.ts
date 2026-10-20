import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { isValidObjectId } from 'mongoose';

@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string, metadata: ArgumentMetadata): string {
    if (!value || !isValidObjectId(value)) {
      throw new BadRequestException(
        `Invalid parameter "${metadata.data || 'id'}": "${value}" is not a valid 24-character MongoDB ObjectId`,
      );
    }
    return value;
  }
}
