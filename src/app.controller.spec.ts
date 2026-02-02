import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DummyService } from './dummy/dummy.service';
import { LoggerService } from './logger/logger.service';
import { TypedConfigService } from './config/typed-config.service';
import { MessageFormatterService } from './message-formatter/message-formatter.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,

        {
          provide: TypedConfigService,
          useValue: {
            get: jest.fn().mockReturnValue({
              messagePrefix: 'Hi,',
            }),
          },
        },

        {
          provide: DummyService,
          useValue: {
            work: jest.fn().mockReturnValue('Work done!'),
          },
        },

        {
          provide: LoggerService,
          useValue: {
            log: jest.fn().mockImplementation((msg: string) => msg),
          },
        },

        {
          provide: MessageFormatterService,
          useValue: {
            format: jest.fn((msg: string) => msg),
          },
        },
      ],
    }).compile();

    appController = module.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hi!, Hello World! Work done!"', () => {
      const result = appController.getHello();

      expect(result).toBe('Hi, Hello World! Work done!');
    });
  });
});
