import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';

import { PasswordService } from './password/password.service';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('UsersService (unit)', () => {
  let service: UsersService;
  let userRepository: Partial<Repository<User>>;
  let passwordService: Partial<PasswordService>;

  beforeEach(async () => {
    userRepository = {
      findOneBy: jest.fn(),
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest
        .fn()
        .mockImplementation((user) => Promise.resolve({ id: '1', ...user })),
    };

    // Mock passwor service
    passwordService = {
      hash: jest.fn().mockResolvedValue('hashed-password'),
      verify: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: PasswordService, useValue: passwordService },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a user', async () => {
    (userRepository.findOneBy as jest.Mock).mockResolvedValueOnce(null); // no existing user

    const dto = { name: 'Test', email: 'test@test.com', password: '123456' };
    const result = await service.createUser(dto as any);

    expect(userRepository.findOneBy).toHaveBeenCalledWith({ email: dto.email });
    expect(passwordService.hash).toHaveBeenCalledWith(dto.password);
    expect(userRepository.save).toHaveBeenCalled();
    expect(result).toEqual({ id: '1', ...dto, password: 'hashed-password' });
  });

  it('should throw conflict if email exists', async () => {
    (userRepository.findOneBy as jest.Mock).mockResolvedValueOnce({
      id: '1',
      email: 'test@test.com',
    } as User);

    const dto = { name: 'Test', email: 'test@test.com', password: '123456' };

    await expect(service.createUser(dto as any)).rejects.toThrow(
      'Email already in use',
    );
  });

  it('should login a user', async () => {
    const mockUser = {
      id: '1',
      email: 'test@test.com',
      password: 'hashed-password',
    } as User;
    (userRepository.findOneBy as jest.Mock).mockResolvedValueOnce(mockUser);
    (passwordService.verify as jest.Mock).mockResolvedValueOnce(true);

    const dto = { email: 'test@test.com', password: '123456' };
    const result = await service.login(dto as any);

    expect(userRepository.findOneBy).toHaveBeenCalledWith({ email: dto.email });
    expect(passwordService.verify).toHaveBeenCalledWith(
      dto.password,
      mockUser.password,
    );
    expect(result).toEqual(mockUser);
  });

  it('should throw UnauthorizedException if login fails', async () => {
    (userRepository.findOneBy as jest.Mock).mockResolvedValueOnce(null);
    const dto = { email: 'test@test.com', password: 'wrong' };
    await expect(service.login(dto as any)).rejects.toThrow(
      'Invalid email or password',
    );
  });
});
