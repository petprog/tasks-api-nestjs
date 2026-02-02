import request from 'supertest';
import { AppModule } from './../src/app.module';
import { TestSetup } from './utils/test.setup';
import { INestApplication } from '@nestjs/common';

describe('AppController (e2e)', () => {
  let app: INestApplication;
  let testSetup: TestSetup;

  beforeAll(async () => {
    testSetup = await TestSetup.create(AppModule);
    app = testSetup.app;
  });

  beforeEach(async () => {
    await testSetup.cleanup();
  });

  afterAll(async () => {
    await testSetup.teardown();
  });

  it('/ (GET)', async () => {
    const response = await request(app.getHttpServer()).get('/').expect(200);

    expect(response.text).toContain('Hello World');
  });
});
