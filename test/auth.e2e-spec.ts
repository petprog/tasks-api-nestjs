import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { TestSetup } from './utils/test.setup';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../src/users/user.entity';
import { Role } from '../src/users/enums/role.enum';
import { PasswordService } from '../src/users/password/password.service';
import { JwtService } from '@nestjs/jwt';

describe('Authentication And Authorization System (e2e)', () => {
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

  const testUser = {
    email: 'test@test.com',
    password: 'AAaa11##!',
    name: 'Test User',
  };

  it('handles a signup request', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    expect(response.body.id).toBeDefined();
    expect(response.body.email).toBe('test@test.com');
    expect(response.body.name).toBe('Test User');
    expect(response.body).not.toHaveProperty('password');
  });

  it('fails when existing email is sent on register', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(409);
  });

  it('handles a login request', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send(testUser)
      .expect(200);

    expect(loginResponse.body.accessToken).toBeDefined();
  });

  it('fails when wrong credentials are sent on login', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        ...testUser,
        password: 'wrong-password',
      })
      .expect(401);

    expect(loginResponse.body.accessToken).toBeUndefined();
    expect(loginResponse.body.message).toBeDefined();
  });

  it('handles a profile request', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send(testUser)
      .expect(200);

    const token = loginResponse.body.accessToken;
    expect(token).toBeDefined();

    const authResponse = await request(app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(authResponse.body.id).toBeDefined();
    expect(authResponse.body.email).toBe('test@test.com');
    expect(authResponse.body.name).toBe('Test User');
    expect(authResponse.body).not.toHaveProperty('password');
  });

  it('should require auth', async () => {
    await request(app.getHttpServer()).get('/tasks').expect(401);
  });

  it('should allow public access', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send(testUser)
      .expect(200);
  });

  it('should include role in JWT token', async () => {
    const userRepository = app.get(getRepositoryToken(User));
    await userRepository.save({
      ...testUser,
      roles: [Role.ADMIN],
      password: await app.get(PasswordService).hash(testUser.password),
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send(testUser)
      .expect(200);

    const token = loginResponse.body.accessToken;
    const decoded = app.get(JwtService).verify(token);
    expect(decoded.roles).toBeDefined();
    expect(decoded.roles).toContain(Role.ADMIN);
  });

  it('should grant admin access', async () => {
    const userRepository = app.get(getRepositoryToken(User));
    await userRepository.save({
      ...testUser,
      roles: [Role.ADMIN],
      password: await app.get(PasswordService).hash(testUser.password),
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send(testUser)
      .expect(200);

    const token = loginResponse.body.accessToken;
    expect(token).toBeDefined();

    await request(app.getHttpServer())
      .get('/auth/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });

  it('should not grant admin access for user login', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send(testUser)
      .expect(200);

    const token = loginResponse.body.accessToken;
    expect(token).toBeDefined();

    await request(app.getHttpServer())
      .get('/auth/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('should user only has Role.USER on auth/register', async () => {
    const adminUser = {
      ...testUser,
      roles: [Role.ADMIN],
    };
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send(adminUser)
      .expect(201);

    expect(registerResponse.body.roles).toEqual([Role.USER]);
  });
});
