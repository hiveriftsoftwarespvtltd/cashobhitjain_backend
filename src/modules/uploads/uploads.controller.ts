import {
  BadRequestException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { diskStorage } from 'multer';
import { extname, join } from 'node:path';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';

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
  if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|webp|svg\+xml|avif)$/i)) {
    return cb(
      new BadRequestException(
        'Only image files (JPG, PNG, GIF, WEBP, SVG, AVIF) are allowed!',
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
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Upload blog cover image or media asset' })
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
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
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

    return {
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
      url: fullUrl,
      relativeUrl,
    };
  }
}
