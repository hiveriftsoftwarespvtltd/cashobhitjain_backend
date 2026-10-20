import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppService {
  constructor(private readonly configService: ConfigService) {}

  getApiInfo() {
    const apiPrefix = this.configService.get<string>('apiPrefix', 'api/v1');
    const swaggerPath = this.configService.get<string>('swagger.path', 'api/docs');

    return {
      name: 'CA Shobhit Jain & Associates Backend',
      description: 'Backend API Service ready for custom endpoints',
      version: '1.0.0',
      apiPrefix: `/${apiPrefix}`,
      documentation: `/${swaggerPath}`,
      endpoints: {
        health: `/${apiPrefix}/health`,
      },
    };
  }
}
