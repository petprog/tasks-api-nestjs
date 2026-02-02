import { validate } from 'class-validator';
import { CreateUserDto } from './create-user.dto';
import { AUTH_MESSAGES } from '../constants/auth.messages';

describe('CreateuserDto', () => {
  let dto = new CreateUserDto();

  beforeEach(() => {
    dto = new CreateUserDto();
    dto.email = 'test@test.com';
    dto.name = 'Taiwo';
    dto.password = '123456Aa#';
  });

  const testPassword = async (password: string, message: string) => {
    dto.password = password;
    const errors = await validate(dto);

    const passwordError = errors.find((error) => error.property === 'password');
    expect(passwordError).not.toBeUndefined();
    const messages = Object.values(passwordError?.constraints ?? {});
    expect(messages).toContain(message);
  };

  it('2+2=4', () => {
    expect(2).toBe(2);
  });

  it('should validate complete valid data', async () => {
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail on invalid email', async () => {
    dto.email = 'test.com';
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].constraints).toHaveProperty('isEmail');
  });

  it('should fail on when both name and password are empty', async () => {
    dto.name = '';
    dto.password = '';
    const errors = await validate(dto);
    expect(errors[0].constraints).toHaveProperty('isNotEmpty');
    expect(errors[1].constraints).toHaveProperty('isNotEmpty');
  });

  it('should fail without one uppercase letter', async () => {
    // lowercase + number + special + length OK
    await testPassword('aa11####', AUTH_MESSAGES.PASSWORD_UPPERCASE);
  });

  it('should fail without one lowercase letter', async () => {
    // uppercase + number + special + length OK
    await testPassword('AA11####', AUTH_MESSAGES.PASSWORD_LOWERCASE);
  });

  it('should fail without one number', async () => {
    // uppercase + lowercase + special + length OK
    await testPassword('AAaa####', AUTH_MESSAGES.PASSWORD_NUMBER);
  });

  it('should fail without one special character', async () => {
    // uppercase + lowercase + number + length OK
    await testPassword('AAaa1122', AUTH_MESSAGES.PASSWORD_SPECIAL);
  });

  it('should fail if password is not atleast 8 characters long', async () => {
    // uppercase + lowercase + number + length OK
    await testPassword('AAaa11#', AUTH_MESSAGES.PASSWORD_MIN_LENGTH);
  });
});
