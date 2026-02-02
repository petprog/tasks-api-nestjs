import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users.service';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: Partial<UsersService>;
  let jwtService: Partial<JwtService>;

  beforeEach(async () => {
    // Create mock implementations
    usersService = {
      createUser: jest.fn().mockResolvedValue({ id: '1', name: 'Test User' }),
      login: jest.fn().mockResolvedValue({ id: '1', name: 'Test User' }),
    };

    jwtService = {
      sign: jest.fn().mockReturnValue('mocked-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should register a user', async () => {
    const result = await service.register({
      name: 'Test',
      email: 'test@test.com',
      password: '123456',
    });
    expect(result).toEqual({ id: '1', name: 'Test User' });
    expect(usersService.createUser).toHaveBeenCalled();
  });

  it('should login and return a JWT token', async () => {
    const token = await service.login({
      email: 'test@test.com',
      password: '123456',
    });
    expect(token).toBe('mocked-jwt-token');
    expect(usersService.login).toHaveBeenCalled();
    expect(jwtService.sign).toHaveBeenCalled();
  });
});
