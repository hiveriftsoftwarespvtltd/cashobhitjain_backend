import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { RESPONSE_MESSAGE_METADATA } from '../constants/index.js';
import { ApiResponseDto, PaginationMetaDto } from '../dto/api-response.dto.js';

@Injectable()
export class TransformResponseInterceptor<T>
  implements NestInterceptor<T, ApiResponseDto<T>>
{
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponseDto<T>> {
    const handlerMessage =
      this.reflector.getAllAndOverride<string>(RESPONSE_MESSAGE_METADATA, [
        context.getHandler(),
        context.getClass(),
      ]) || 'Operation completed successfully';

    return next.handle().pipe(
      map((payload: any) => {
        // If payload is already wrapped in standard format, return as-is
        if (
          payload !== null &&
          typeof payload === 'object' &&
          'success' in payload &&
          'data' in payload
        ) {
          return payload;
        }

        // If payload returned paginated result with items and meta
        if (
          payload !== null &&
          typeof payload === 'object' &&
          Array.isArray(payload.items) &&
          'meta' in payload
        ) {
          return {
            success: true,
            message: payload.message || handlerMessage,
            data: payload.items,
            meta: payload.meta as PaginationMetaDto,
          };
        }

        // If payload returned structured data & meta
        if (
          payload !== null &&
          typeof payload === 'object' &&
          'data' in payload &&
          'meta' in payload
        ) {
          return {
            success: true,
            message: payload.message || handlerMessage,
            data: payload.data,
            meta: payload.meta as PaginationMetaDto,
          };
        }

        return {
          success: true,
          message: handlerMessage,
          data: payload ?? null,
          meta: null,
        };
      }),
    );
  }
}
