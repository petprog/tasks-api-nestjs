import { INestApplication } from '@nestjs/common';
import { TestSetup } from './utils/test.setup';
import { AppModule } from '../src/app.module';
import request from 'supertest';

describe('Tasks (e2e)', () => {
  let app: INestApplication;
  let testSetup: TestSetup;
  let authToken: string;
  let taskId: string;

  const testUser = {
    email: 'test@test.com',
    password: 'AAaa11##!',
    name: 'Test User',
  };

  const task = {
    title: 'Test Task',
    description: 'Test Desc',
    status: 'OPEN',
    labels: [{ name: 'test' }],
  };

  beforeAll(async () => {
    testSetup = await TestSetup.create(AppModule);
    app = testSetup.app;
  });

  beforeEach(async () => {
    await testSetup.cleanup();

    await request(app.getHttpServer()).post('/auth/register').send(testUser);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send(testUser);

    authToken = loginResponse.body.accessToken;

    const taskResponse = await request(app.getHttpServer())
      .post('/tasks')
      .set('Authorization', `Bearer ${authToken}`)
      .send(task);

    taskId = taskResponse.body.id;
  });

  afterAll(async () => {
    await testSetup.teardown();
  });

  it('should not allow access to other user tasks', async () => {
    const otherUser = {
      email: 'other@test.com',
      password: 'AAaa11##!',
      name: 'Other User',
    };

    await request(app.getHttpServer())
      .post('/auth/register')
      .send(otherUser)
      .expect(201);

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send(otherUser)
      .expect(200);

    const otherToken = loginRes.body.accessToken;

    await request(app.getHttpServer())
      .get(`/tasks/${taskId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);
  });

  it('should list user tasks only', async () => {
    const response = await request(app.getHttpServer())
      .get('/tasks')
      .set('Authorization', `Bearer ${authToken}`)
      .expect(200);
    console.log(response.body.metadata);
    expect(response.body.metadata.total).toBe(1);

    const otherUser = {
      email: 'other@test.com',
      password: 'AAaa11##!',
      name: 'Other User',
    };

    await request(app.getHttpServer())
      .post('/auth/register')
      .send(otherUser)
      .expect(201);

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send(otherUser)
      .expect(200);

    const otherToken = loginRes.body.accessToken;

    const otherResponse = await request(app.getHttpServer())
      .get('/tasks')
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(200);
    console.log(otherResponse.body.metadata);
    expect(otherResponse.body.metadata.total).toBe(0);
  });
});
