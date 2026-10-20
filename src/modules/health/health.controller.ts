import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '../../common/decorators/response-message.decorator.js';
import { HealthService } from './health.service.js';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Check API and MongoDB health status' })
  @ApiResponse({
    status: 200,
    description: 'Health status and diagnostics',
  })
  @ResponseMessage('System health check completed')
  getHealth() {
    return this.healthService.check();
  }
}
