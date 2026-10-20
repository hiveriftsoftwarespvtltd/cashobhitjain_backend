import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const mockConfigService = {
      get: (key: string, defaultValue: any) => defaultValue,
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return API platform metadata', () => {
      const result = appController.getApiInfo();
      expect(result).toBeDefined();
      expect(result.name).toContain('CA Shobhit Jain');
      expect(result.version).toBe('1.0.0');
      expect(result.endpoints).toHaveProperty('health');
    });
  });
});
