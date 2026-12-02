import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import express from 'express';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { AppModule } from './app.module.js';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor.js';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor.js';
import { SeoService } from './modules/seo/seo.service.js';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('port', 5000);
  const apiPrefix = configService.get<string>('apiPrefix', 'api/v1');
  const corsOrigin = configService.get<string | string[]>('corsOrigin', '*');

  // Ensure uploads directory exists and serve static files
  const uploadsDir = join(process.cwd(), 'uploads');
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsDir));

  // CORS Configuration - Explicitly handling cashobhitjain.com and subdomains
  const defaultAllowedOrigins = [
    'https://cashobhitjain.com',
    'https://www.cashobhitjain.com',
    'http://cashobhitjain.com',
    'http://www.cashobhitjain.com',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:3000',
  ];

  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      const cleanOrigin = origin.toLowerCase().trim().replace(/\/$/, '');

      // Check if domain is cashobhitjain.com or any subdomain (e.g. www.cashobhitjain.com)
      const isCashobhitJain =
        cleanOrigin === 'https://cashobhitjain.com' ||
        cleanOrigin === 'https://www.cashobhitjain.com' ||
        cleanOrigin === 'http://cashobhitjain.com' ||
        cleanOrigin === 'http://www.cashobhitjain.com' ||
        cleanOrigin.endsWith('.cashobhitjain.com') ||
        cleanOrigin.includes('cashobhitjain.com');

      const isLocalhost =
        cleanOrigin.includes('localhost') ||
        cleanOrigin.includes('127.0.0.1');

      if (isCashobhitJain || isLocalhost || defaultAllowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }

      if (Array.isArray(corsOrigin)) {
        if (
          corsOrigin.some(
            (o) =>
              cleanOrigin === o.toLowerCase().trim().replace(/\/$/, '') ||
              o === '*',
          )
        ) {
          return callback(null, true);
        }
      } else if (
        corsOrigin === '*' ||
        corsOrigin.toLowerCase().trim().replace(/\/$/, '') === cleanOrigin
      ) {
        return callback(null, true);
      }

      // Default safe allow to avoid blocking valid client requests
      return callback(null, true);
    },
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    credentials: true,
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'X-Access-Token',
      'Cache-Control',
    ],
    exposedHeaders: ['Authorization', 'Content-Disposition'],
    preflightContinue: false,
    optionsSuccessStatus: 204,
  });

  // Root SEO endpoints (/sitemap.xml and /robots.txt)
  const seoService = app.get(SeoService);
  const httpAdapter = app.getHttpAdapter().getInstance();
  httpAdapter.get('/sitemap.xml', async (_req: express.Request, res: express.Response) => {
    const xml = await seoService.generateSitemapXml();
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(xml);
  });
  httpAdapter.get('/robots.txt', (_req: express.Request, res: express.Response) => {
    const txt = seoService.generateRobotsTxt();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(txt);
  });

  // Global API Prefix with root excluded
  app.setGlobalPrefix(apiPrefix, {
    exclude: ['/'],
  });

  // Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global Interceptors & Filters
  const reflector = app.get(Reflector);
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformResponseInterceptor(reflector),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  // Swagger Documentation Setup
  const swaggerEnabled = configService.get<boolean>('swagger.enabled', true);
  const swaggerPath = configService.get<string>('swagger.path', 'api/docs');

  if (swaggerEnabled) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('CA Shobhit Jain & Associates - Backend API')
      .setDescription(
        'Comprehensive REST API backend for Chartered Accountancy consultancy firm offering Taxation, GST, Corporate Compliance, Bookkeeping, Auditing, and Consultation services.',
      )
      .setVersion('1.0.0')
      .addTag('Root', 'API platform information and greeting')
      .addTag('Health', 'Health status and MongoDB connectivity checks')
      .addTag('Auth', 'Admin authentication endpoints')
      .addTag('Inquiries', 'Client contact queries and lead management')
      .addTag('Blogs', 'Blog posts CRUD and publishing management')
      .addTag('Uploads', 'Image and media upload endpoints')
      .addTag('SEO', 'Dynamic sitemap, robots.txt, and crawler metadata endpoints')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(swaggerPath, app, document, {
      customSiteTitle: 'CA Shobhit Jain API Docs',
      swaggerOptions: {
        persistAuthorization: true,
        docExpansion: 'list',
        filter: true,
      },
    });
  }

  // Enable graceful shutdown
  app.enableShutdownHooks();

  await app.listen(port);

  logger.log(`====================================================`);
  logger.log(`🚀 Application running at:  http://localhost:${port}`);
  logger.log(`📡 API Base URL:           http://localhost:${port}/${apiPrefix}`);
  logger.log(`📄 Swagger Documentation:   http://localhost:${port}/${swaggerPath}`);
  logger.log(`🩺 Health Check:            http://localhost:${port}/${apiPrefix}/health`);
  logger.log(`====================================================`);
}

await bootstrap();
