import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Type, ValidationPipe } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { testConfig } from '../config/test.config';
import { TypedConfigService } from '../../src/config/typed-config.service';

export class TestSetup {
  app!: INestApplication;

  dataSource!: DataSource;

  static async create(module: Type<unknown>): Promise<TestSetup> {
    const instance = new TestSetup();
    await instance.init(module);
    return instance;
  }

  private async init(module: Type<unknown>): Promise<void> {
    type ConfigKey = 'database' | 'app' | 'auth';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [module],
    })
      .overrideProvider(TypedConfigService)
      .useValue({
        get: (key: ConfigKey) => {
          switch (key) {
            case 'database':
              return testConfig.database;
            case 'app':
              return testConfig.app;
            case 'auth':
              return testConfig.auth;
            default:
              return undefined;
          }
        },
      })
      .compile();

    this.app = moduleFixture.createNestApplication();

    this.dataSource = moduleFixture.get(DataSource);

    this.app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
      }),
    );

    await this.app.init();
  }

  async cleanup(): Promise<void> {
    const entities = this.dataSource.entityMetadatas;

    if (!entities.length) return;

    const tableNames = entities
      .map((entity) => `"${entity.tableName}"`)
      .join(', ');

    await this.dataSource.query(
      `TRUNCATE ${tableNames} RESTART IDENTITY CASCADE;`,
    );
  }

  async teardown(): Promise<void> {
    await this.dataSource.destroy();
    await this.app.close();
  }
}
