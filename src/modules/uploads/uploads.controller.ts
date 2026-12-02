import {
  BadRequestException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { diskStorage } from 'multer';
import { extname, join } from 'node:path';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RateLimit, RateLimitGuard } from '../../common/guards/rate-limit.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { getImageDimensionsFromFile } from '../../common/utils/image-dimensions.util.js';

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, join(process.cwd(), 'uploads'));
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `blog-${uniqueSuffix}${ext}`);
  },
});

const imageFileFilter = (
  _req: unknown,
  file: Express.Multer.File,
  cb: (error: Error | null, acceptFile: boolean) => void,
) => {
  const ext = extname(file.originalname).toLowerCase();
  const validMime = /^image\/(jpeg|jpg|png|webp)$/i.test(file.mimetype);

  if (!validMime || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new BadRequestException(
        'Only JPG, JPEG, PNG, and WEBP image files are allowed.',
      ),
      false,
    );
  }
  cb(null, true);
};

@ApiTags('Uploads')
@Controller('uploads')
export class UploadsController {
  @Post('image')
  @UseGuards(RateLimitGuard, JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @RateLimit(30, 60_000)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Upload blog cover or inline image (Admin only)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage,
      fileFilter: imageFileFilter,
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB strict upload cap
    }),
  )
  @ResponseMessage('Image uploaded successfully')
  uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    if (!file) {
      throw new BadRequestException('No image file provided for upload');
    }

    const host = req.get('host') || 'localhost:6002';
    const isHttps =
      req.protocol === 'https' || req.get('x-forwarded-proto') === 'https';
    const protocol = isHttps ? 'https' : 'http';
    const fullUrl = `${protocol}://${host}/uploads/${file.filename}`;
    const relativeUrl = `/uploads/${file.filename}`;
    const dimensions = getImageDimensionsFromFile(file.path);

    return {
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
      width: dimensions.width,
      height: dimensions.height,
      url: fullUrl,
      relativeUrl,
    };
  }
}
