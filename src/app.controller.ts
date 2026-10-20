import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';
import { ResponseMessage } from './common/decorators/response-message.decorator.js';

@ApiTags('Root')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Get API platform overview and metadata' })
  @ApiResponse({ status: 200, description: 'API platform information' })
  @ResponseMessage('CA Shobhit Jain API is online and operational')
  getApiInfo() {
    return this.appService.getApiInfo();
  }
}
