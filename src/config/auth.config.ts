import { registerAs } from '@nestjs/config';
import { StringValue } from 'ms';

export interface AuthConfig {
  jwt: {
    secret: string;
    expiresIn: number | StringValue;
  };

  password: {
    saltRounds: number;
  };
}

export const authConfig = registerAs(
  'auth',
  (): AuthConfig => ({
    jwt: {
      secret: process.env.JWT_SECRET as string,
      expiresIn: process.env.JWT_EXPIRES_IN as StringValue,
    },
    password: {
      saltRounds: Number(process.env.BCRYPT_SALT_ROUNDS),
    },
  }),
);
