import { Test, TestingModule } from '@nestjs/testing';
import { PasswordService } from './password.service';
import * as bcrypt from 'bcrypt';
import { TypedConfigService } from '../../config/typed-config.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

const mockConfigService = {
  get: jest.fn().mockReturnValue({
    password: {
      saltRounds: 12,
    },
  }),
};

describe('PasswordService', () => {
  let service: PasswordService;
  let configService: TypedConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PasswordService,
        {
          provide: TypedConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get(PasswordService);
    configService = module.get(TypedConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should hash password using configured salt rounds', async () => {
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');

    await service.hash('password123');

    expect(configService.get).toHaveBeenCalledWith('auth');
    expect(bcrypt.hash).toHaveBeenCalledWith('password123', 12);
  });

  it('should correctly verify password', async () => {
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await service.verify('password123', 'hashed');

    expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed');
    expect(result).toBe(true);
  });

  it('should return false when password does not match', async () => {
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const result = await service.verify('wrong', 'hash');

    expect(result).toBe(false);
  });

  it('should throw if hashing fails', async () => {
    (bcrypt.hash as jest.Mock).mockRejectedValue(new Error('hash error'));

    await expect(service.hash('password123')).rejects.toThrow('hash error');
  });

  it('should throw if comparison fails', async () => {
    (bcrypt.compare as jest.Mock).mockRejectedValue(new Error('compare error'));

    await expect(service.verify('password123', 'hash')).rejects.toThrow(
      'compare error',
    );
  });
});
