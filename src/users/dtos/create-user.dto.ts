import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { AUTH_REGEX } from '../constants/auth.regex';
import { AUTH_MESSAGES } from '../constants/auth.messages';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @MinLength(8, {
    message: AUTH_MESSAGES.PASSWORD_MIN_LENGTH,
  })
  @Matches(AUTH_REGEX.PASSWORD_UPPERCASE, {
    message: AUTH_MESSAGES.PASSWORD_UPPERCASE,
  })
  @Matches(AUTH_REGEX.PASSWORD_LOWERCASE, {
    message: AUTH_MESSAGES.PASSWORD_LOWERCASE,
  })
  @Matches(AUTH_REGEX.PASSWORD_NUMBER, {
    message: AUTH_MESSAGES.PASSWORD_NUMBER,
  })
  @Matches(AUTH_REGEX.PASSWORD_SPECIAL, {
    message: AUTH_MESSAGES.PASSWORD_SPECIAL,
  })
  password: string;
}
