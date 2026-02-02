import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UsersService } from '../users.service';
import { CreateUserDto } from '../dtos/create-user.dto';
import { LoginResponse } from '../responses/login.response';
import { LoginDto } from '../dtos/login.dto';
import { User } from '../user.entity';
import { AuthGuard } from '../guards/auth.guard';

describe('AuthController (unit)', () => {
  let controller: AuthController;
  let authService: Partial<AuthService>;

  beforeEach(async () => {
    authService = {
      register: jest.fn().mockResolvedValue({ id: '1', name: 'Test User' }),
      login: jest.fn().mockResolvedValue('mocked-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: UsersService, useValue: {} },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should register a user', async () => {
    const dto: CreateUserDto = {
      name: 'Test',
      email: 'test@test.com',
      password: '123456',
    };
    const result = await controller.register(dto);
    expect(result).toEqual({ id: '1', name: 'Test User' });
    expect(authService.register).toHaveBeenCalledWith(dto);
  });

  it('should login and return a JWT token', async () => {
    const dto: LoginDto = { email: 'test@test.com', password: '123456' };
    const result: LoginResponse = await controller.login(dto);
    expect(result.accessToken).toBe('mocked-jwt-token');
    expect(authService.login).toHaveBeenCalledWith(dto);
  });

  it('should return profile', async () => {
    const user: User = { id: '1', name: 'Test User' } as User;
    const result = await controller.profile(user);
    expect(result).toEqual(user);
  });
});
