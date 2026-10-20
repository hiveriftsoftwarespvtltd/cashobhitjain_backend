import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error occurred';
    let errors: any[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const resObj = res as Record<string, any>;
        message = resObj.message
          ? Array.isArray(resObj.message)
            ? 'Validation failed'
            : resObj.message
          : exception.message;

        if (Array.isArray(resObj.message)) {
          errors = resObj.message.map((msg: any) => {
            if (typeof msg === 'string') {
              return { message: msg };
            }
            return msg;
          });
        } else if (resObj.errors) {
          errors = Array.isArray(resObj.errors)
            ? resObj.errors
            : [resObj.errors];
        }
      }
    } else if (
      typeof exception === 'object' &&
      exception !== null &&
      'name' in exception
    ) {
      const err = exception as any;

      // Handle MongoDB Duplicate Key (E11000)
      if (err.name === 'MongoServerError' && err.code === 11000) {
        status = HttpStatus.CONFLICT;
        const keys = Object.keys(err.keyPattern || {});
        const fieldName = keys.length > 0 ? keys[0] : 'field';
        const fieldValue = err.keyValue ? err.keyValue[fieldName] : '';
        message = `A record with this ${fieldName} already exists`;
        errors = [
          {
            field: fieldName,
            message: `${fieldName} '${fieldValue}' is already in use`,
          },
        ];
      }
      // Handle Mongoose CastError (e.g. invalid ObjectId)
      else if (err.name === 'CastError') {
        status = HttpStatus.BAD_REQUEST;
        message = `Invalid value for parameter "${err.path}"`;
        errors = [
          {
            field: err.path,
            message: `Value '${err.value}' is not valid for ${err.kind}`,
          },
        ];
      }
      // Handle Mongoose Schema Validation Error
      else if (err.name === 'ValidationError' && err.errors) {
        status = HttpStatus.UNPROCESSABLE_ENTITY;
        message = 'Database validation failed';
        errors = Object.keys(err.errors).map((key) => ({
          field: key,
          message: err.errors[key].message,
        }));
      } else {
        message =
          process.env.NODE_ENV === 'production'
            ? 'Internal server error occurred'
            : err.message || 'Unknown error occurred';
        if (process.env.NODE_ENV !== 'production' && err.stack) {
          errors = [{ message: err.message }];
        }
      }
    }

    // Log the error
    if (status >= 500) {
      this.logger.error(
        `[${status}] ${message}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(`[${status}] ${message} - Errors: ${JSON.stringify(errors)}`);
    }

    response.status(status).json({
      success: false,
      message,
      data: null,
      errors,
    });
  }
}
